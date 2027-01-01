// VozHQ · Formatos: PDF, CBZ, CBR, EPUB, FB2, DOCX, TXT/MD/HTML e imagens.
const base = new URL('../', import.meta.url).href
export const IMG = /\.(jpe?g|png|webp|gif|bmp|avif)$/i
export const ACEITOS = /\.(pdf|cbz|cbr|cb7|cbt|zip|rar|7z|tar|gz|tgz|bz2|xz|epub|fb2|docx|txt|md|html?|jpe?g|png|webp)$/i
export const ext = n => (n.toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || ''
const natural = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' }).compare
import { acharColunas } from './colunas.js'
import { abrirZip } from './zip.js'
import { lerBiblia, paginarBiblia, sumarioBiblia } from './biblia.js'
let pdfjs
async function comPdf() { if (!pdfjs) { pdfjs = await import('../vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = base + 'vendor/pdf.worker.min.mjs' } return pdfjs }

export async function abrirRar(buf) {
  const { createExtractorFromData } = await import('../vendor/unrar/index.esm.js')
  const wasmBinary = await (await fetch(base + 'vendor/unrar/js/unrar.wasm')).arrayBuffer()
  const nomes = [...(await createExtractorFromData({ data: buf, wasmBinary })).getFileList().fileHeaders].filter(f => !f.flags.directory).map(f => f.name)
  return { nomes, async ler(n) { const ex = await createExtractorFromData({ data: buf, wasmBinary }); const [f] = [...ex.extract({ files: [n] }).files]; if (!f?.extraction) throw Error('Página protegida ou corrompida'); return new Blob([f.extraction]) } }
}
const assinatura = async f => { const b = new Uint8Array(await f.slice(0, 8).arrayBuffer()); return b[0] === 0x50 && b[1] === 0x4b ? 'zip' : b[0] === 0x52 && b[1] === 0x61 && b[2] === 0x72 ? 'rar' : b[0] === 0x25 && b[1] === 0x50 ? 'pdf' : '' }

// ───── PDFs com os acentos embaralhados: a página aparece certa, mas o texto de dentro usa outra tabela de letras ("atenÁ„o" = atenção) ─────
const tabela = nome => { const d = new TextDecoder(nome); return Array.from({ length: 256 }, (_, i) => d.decode(new Uint8Array([i]))) }
let trocas
const tabelas = () => trocas ||= (() => {
  const mac = tabela('macintosh'), win = tabela('windows-1252'), de = (a, b) => { const m = new Map(a.map((c, i) => [c, b[i]]).slice(128)); return s => s.replace(/[^\x00-\x7f]/g, c => m.get(c) ?? c) }, volta = new Map(win.map((c, i) => [c, i]))
  const utf = s => s.replace(/[^\x00-\x7f]+/g, t => { const b = [...t].map(c => volta.get(c)); if (b.includes(undefined)) return t; try { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b)) } catch { return t } })
  return [de(mac, win), de(win, mac), utf]
})()
const BOA = /^(?:\p{Lu}?[a-záàâãéêíóôõúçüñ]+|[A-ZÁÀÂÃÉÊÍÓÔÕÚÇÜÑ]+)$/u
/** Conta palavras com acento que parecem português menos as que não parecem. */
const nota = s => { let n = 0; for (const w of s.match(/[^\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e“”‘’–—…•]*[^\x00-\x7f\s“”‘’–—…•][^\s\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e“”‘’–—…•]*/g) || []) if (/[A-Za-z]/.test(w)) n += BOA.test(w) ? 1 : -1; return n }
/** Devolve a função que desembaralha o texto, ou nada se ele já está certo. */
export function qualTroca(s) { if (!/[^\x00-\x7f]/.test(s)) return; const base = nota(s); if (base >= 0 && !/\p{Ll}[ÁÍÌÈÛÙ„·˙ı‚‡]\p{Ll}|\p{Ll}Ã[\x80-\xbf]/u.test(s)) return; let m, mn = Math.max(base, 0); for (const f of tabelas()) { const n = nota(f(s)); if (n > mn) { mn = n; m = f } } return m }
/** Texto sem conserto possível (símbolos no lugar das letras): melhor ler a página pela imagem. */
export const ilegivel = s => { const ws = s.match(/\S{3,}/g) || []; return ws.length > 20 && ws.filter(w => /[\ue000-\uf8ff\ufffd\x00-\x08\x0e-\x1f]|\p{L}[^\p{L}\p{M}\d\s.,;:!?'’"“”()\/\-–—…\[\]ºª@&]+\p{L}/u.test(w)).length > ws.length * .15 }

/** Abre um arquivo e devolve { tipo:'imagem'|'texto', total, pintar(n,canvas), textoPdf?(n), paginas? } */
export async function abrir(file) {
  const e = ext(file.name), real = await assinatura(file)
  if (e === 'pdf' || real === 'pdf') {
    const lib = await comPdf(), tarefa = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, cMapUrl: base + 'vendor/cmaps/', cMapPacked: true, standardFontDataUrl: base + 'vendor/standard_fonts/', wasmUrl: base + 'vendor/pdfwasm/' }), pdf = await tarefa.promise, trocadas = new Map()
    return {
      tipo: 'imagem', total: pdf.numPages, interno: (await pdf.getMetadata().catch(() => null))?.info?.Title || '', fechar: () => tarefa.destroy(),
      async pintar(n, c, alvo = 1500) { const p = await pdf.getPage(n), u = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: Math.min(alvo / u.width, 2400 / u.height, 6) }); c.width = Math.round(v.width); c.height = Math.round(v.height); await p.render({ canvasContext: c.getContext('2d', { willReadFrequently: true }), canvas: c, viewport: v }).promise; p.cleanup() },
      async texto(n) {
        const p = await pdf.getPage(n), v = p.getViewport({ scale: 1 }), t = await p.getTextContent(), out = [], porFonte = new Map()
        for (const i of t.items) if (i.str) porFonte.set(i.fontName, (porFonte.get(i.fontName) || '') + (i.hasEOL ? i.str + '\n' : i.str + ' '))
        for (const [f, s] of porFonte) { const c = qualTroca(s); if (c) trocadas.set(f, c) } // cada fonte do PDF tem a sua tabela de letras
        for (const i of t.items) { const c = trocadas.get(i.fontName); if (c && i.str) i.str = c(i.str) }
        for (const i of t.items) { if (!i.str?.trim()) continue; const m = lib.Util.transform(v.transform, i.transform), h = Math.hypot(m[2], m[3]) || i.height; out.push({ s: i.str, x0: m[4] / v.width, x1: (m[4] + i.width) / v.width, y0: (m[5] - h * .82) / v.height, y1: (m[5] + h * .22) / v.height, h: h / v.height }) }
        return out
      },
    }
  }
  const montar = (nomes, ler) => {
    const im = nomes.filter(n => IMG.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n)).sort(natural)
    if (!im.length) throw Error('Nenhuma imagem dentro deste arquivo.')
    return { tipo: 'imagem', total: im.length, pintar: async (n, c, alvo) => pintarImagem(await ler(im[n - 1]), c, alvo), fechar() {} }
  }
  if ((e === 'cbr' || e === 'rar') && real !== 'zip' || real === 'rar') { const r = await abrirRar(await file.arrayBuffer()); return montar(r.nomes, r.ler) }
  if (['cbz', 'zip', 'cbr', 'rar'].includes(e)) { const z = await abrirZip(file), por = new Map(z.map(f => [f.nome, f])), m = montar([...por.keys()], n => por.get(n).ler()), ci = z.find(f => /(^|\/)ComicInfo\.xml$/i.test(f.nome)); if (ci) { const x = await (await ci.ler()).text(), y = x.match(/<Year>\s*(\d{4})/)?.[1], me = x.match(/<Month>\s*(\d{1,2})/)?.[1]; if (y > 1800) m.data = me >= 1 && me <= 12 ? y + '-' + me.padStart(2, '0') : y; const tg = k => x.match(new RegExp('<' + k + '>([^<]+)'))?.[1]?.trim(), sr = tg('Series'); if (sr) m.interno = sr.replace(/&amp;/g, '&') + (tg('Number') ? ' ' + tg('Number') : '') + (tg('Year') ? ' (' + (tg('Month') ? tg('Month').padStart(2, '0') + '-' : '') + tg('Year') + ')' : '') } return m }
  if (IMG.test(file.name)) return { tipo: 'imagem', total: 1, pintar: (n, c, a) => pintarImagem(file, c, a), fechar() {} }
  if (e === 'epub') { const b = await lerBiblia(file).catch(x => { console.warn('bíblia', x); return null }); if (b?.blocos.length) { const paginas = paginarBiblia(b.blocos); return { tipo: 'texto', biblia: true, total: paginas.length, paginas, linhas: paginas, capa: b.capa, sumario: sumarioBiblia(b.livros, paginas), verbetes: b.verbetes, imagem: b.imagem, fechar() {} } } }
  const texto = e === 'epub' ? await epub(file) : e === 'docx' ? await docx(file) : e === 'fb2' ? fb2(await ler(file)) : /^html?$/.test(e) ? html(await ler(file)) : ['txt', 'md'].includes(e) ? simples(await ler(file)) : null
  if (!texto) throw Error('Formato ainda não suportado.')
  const { capa, blocos } = texto, linhas = paginar(blocos), paginas = paginar(juntarLinhas(blocos)) // linhas: como o arquivo veio
  if (!paginas.length) throw Error('Nenhum texto legível neste arquivo (pode ter DRM).')
  return { tipo: 'texto', total: paginas.length, paginas, linhas, capa, fechar() {} }
}
async function ler(f) { const b = await f.arrayBuffer(); try { return new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { return new TextDecoder('windows-1252').decode(b) } }
export async function pintarImagem(blob, c, alvo = 1500) {
  const b = await createImageBitmap(blob), k = Math.min(alvo / b.width, 2400 / b.height, 2)
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k)
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close()
}
const limpo = s => s.replace(/\s+/g, ' ').trim()
function simples(t) {
  t = t.replace(/\r/g, ''); const ps = /\n\s*\n/.test(t) ? t.split(/\n\s*\n/).map(p => p.replace(/\n(?=[—–-]\s)/g, '\u0001').replace(/\n/g, ' ')).flatMap(p => p.split('\u0001')) : t.split('\n')
  return { blocos: ps.map(p => p.includes('\v') ? p.split('\v').map(limpo).filter(Boolean).join('\n') : limpo(p)).filter(Boolean).map(p => /^#{1,4} /.test(p) || /^(?:cap[íi]tulo|parte|pr[óo]logo|ep[íi]logo)\b.{0,60}$/i.test(p) ? { t: 'h', s: p.replace(/^#+ /, '') } : { t: 'p', s: p.replace(/[*_`]{1,3}(\S)/g, '$1').replace(/(\S)[*_`]{1,3}/g, '$1') }) }
}
function doDom(raiz) { const b = []; for (const n of raiz.querySelectorAll('h1,h2,h3,h4,p,li,blockquote>div,div')) { if (n.tagName.toLowerCase() === 'div' && n.querySelector('p,div,h1,h2,h3,li')) continue; const h = /^h/i.test(n.tagName), li = n.tagName.toLowerCase() === 'li'; for (const br of n.querySelectorAll('br')) br.replaceWith('\u0001'); for (const x of h ? [n.textContent.replace(/\u0001/g, ' ')] : n.textContent.split('\u0001')) { const s = limpo(x); if (s) b.push({ t: h ? 'h' : 'p', s, ...li && { li } }) } } return b }
function html(t) { const d = new DOMParser().parseFromString(t, 'text/html'); d.querySelectorAll('script,style,nav').forEach(n => n.remove()); return { blocos: doDom(d.body) } }
function fb2(t) { const d = new DOMParser().parseFromString(t, 'text/xml'); return { blocos: [...d.querySelectorAll('body title p, body p, body subtitle')].map(n => ({ t: n.closest('title') || n.tagName === 'subtitle' ? 'h' : 'p', s: limpo(n.textContent) })).filter(b => b.s) } }
async function docx(f) {
  const z = await JSZip.loadAsync(f), d = new DOMParser().parseFromString(await z.file('word/document.xml').async('string'), 'text/xml'), b = []
  for (const p of d.getElementsByTagName('w:p')) { const s = limpo([...p.getElementsByTagName('w:t')].map(t => t.textContent).join('')), st = p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') || ''; if (s) b.push({ t: /head|t[íi]tulo|title/i.test(st) ? 'h' : 'p', s }) }
  return { blocos: b }
}
// ───── a frase manda, não a linha ─────
const FECHOU = /[.!?…:;]["”»’')\]]*\s*$/, SIGLA = /(?:^|[\s(])(?:srt?a?|dra?|d|prof[ªa]?|st[oa]?|s|av|exm[oa]|n|art|cap|p[áa]g|vol)\.\s*$/i
const TRACO = /^\s*[—–-]\s/, MINUSCULA = /^\s*(?:[—–-]\s*)?["“«'‘(]?\p{Ll}/u, ITEM = /^\s*(?:[•·▪◦*]|\(?(?:\d{1,3}|[a-z]|[ivxl]{1,5})[).]\s|[IVXL]{1,5}\s*[–—-]\s)/
/** A frase ficou aberta no fim deste texto? */
const aberta = s => !FECHOU.test(s) || SIGLA.test(s)
/** Cola duas linhas da mesma frase, desfazendo a palavra partida no fim da linha. */
export function colar(a, b) {
  a = a.trimEnd(); b = b.trim()
  if (!/\p{L}-$/u.test(a)) return a + ' ' + b
  if (/\p{Lu}{2}-$/u.test(a) && /^\p{Lu}{2}/u.test(b) || /(?:^|[^\p{L}])(?:super|ex|vice|p[óo]s|pr[ée]|rec[ée]m|bem|mal|guarda|homem|mulher)-$/iu.test(a) || /(?:^|[^\p{L}])pau-$/iu.test(a) && /^(?:ferro|brasil|mandado|d['’]?[áa]gua)/i.test(b)) return a + b
  const v = a.match(/([\p{L}]+)-$/u)?.[1] || ''
  if (/^(?:l[oa]s?|n[oa]s|se|me|te|lhes?|vos)(?!\p{L})/u.test(b) && (/[áéêíôú]$/u.test(v) || !/^l[oa]/.test(b) && (/(?:ou|ava|avam|ia|iam|eu|iu|aram|eram|iram|ei|ando|endo|indo)$/.test(v) || v.length > 4 && /[aei]r$/.test(v)))) return a + b // virou-se, sentar-se, enviá-lo
  return /^\p{Ll}/u.test(b) ? a.slice(0, -1) + b : a + b
}
// ───── sumário: “Introdução........ 3” vira “Introdução. Página 3.”, um item de cada vez ─────
const PONTOS = '\\s*(?:[.…·•_]\\s?){4,}\\s*', NUM = '(\\d{1,4}|[ivxl]{1,6})', ITEM_SUM = new RegExp('^(.*?\\p{L}.*?)' + PONTOS + NUM + '\\s*$', 'u'), ITENS_SUM = new RegExp('(\\S.*?)' + PONTOS + NUM + '(?!\\p{L}|\\d)', 'gu')
const itemSumario = (t, n) => t.trim().replace(/[\s.…·_,:;-]+$/, '') + (/[!?]\s*$/.test(t) ? ' ' : '. ') + 'Página ' + n + '.'
/** A fala guardada por uma versão antiga ainda traz o sumário colado? */
const TEM_PONTOS = /(?:[.…·•_]\s?){4}/, itensSum = s => TEM_PONTOS.test(s) ? [...s.matchAll(ITENS_SUM)] : [] // sem quatro pontinhos seguidos não há item: poupa a busca lenta num livro inteiro
export const sumarioColado = s => itensSum(s).length > 2
const crescente = l => l.filter((n, k) => !k || n >= l[k - 1]).length >= l.length * .8
/** Marca as linhas do sumário de uma página e junta o número que veio solto na margem direita. */
function acharSumario(linhas) {
  const so = l => /^\s*\d{1,4}\s*$/.test(l.s), pares = []
  for (const n of linhas) if (so(n) && n.y0 < .93) { const l = linhas.filter(l => l !== n && !so(l) && /\p{L}/u.test(l.s) && Math.abs(l.y1 - n.y1) < n.h * .5 && l.x1 < n.x0 + n.h * .2).sort((a, b) => b.x1 - a.x1)[0]; if (l) pares.push([l, n]) }
  const dir = Math.max(0, ...pares.map(p => p[1].x1)), bons = pares.filter(p => Math.abs(p[1].x1 - dir) < p[1].h * .8), ch = linhas.filter(l => ITEM_SUM.test(l.s)), chama = linhas.some(l => /^\s*(?:sum[áa]rio|[íi]ndice|conte[úu]do)\s*$/i.test(l.s))
  if (bons.length >= (chama || ch.length > 2 ? 2 : 5) && crescente(bons.map(p => +p[1].s))) { const fora = new Set(); for (const [l, n] of bons) { if (ITEM_SUM.test(l.s)) continue; l.s = l.s.replace(/[\s.…·_]+$/, '') + ' ........ ' + n.s.trim(); l.x1 = Math.max(l.x1, n.x1); fora.add(n) } linhas = linhas.filter(l => !fora.has(l)) }
  const itens = linhas.filter(l => ITEM_SUM.test(l.s)); if (itens.length < (chama ? 2 : 3)) return linhas
  for (const l of itens) { const m = l.s.match(ITEM_SUM); l.item = true; l.s = itemSumario(m[1], m[2]) }
  return linhas
}
/** Arquivos que gravam cada linha como se fosse um parágrafo: junta de novo o que é da mesma frase. */
export function juntarLinhas(blocos) {
  const nsum = blocos.reduce((s, b) => s + itensSum(b.s).length, 0)
  if (nsum > 2) blocos = blocos.flatMap(b => { const ms = itensSum(b.s); if (!ms.length) return [b]; const fim = ms.at(-1).index + ms.at(-1)[0].length, r = b.s.slice(fim).trim(); return [...ms.map((m, k) => ({ ...b, novo: b.novo && !k, li: true, s: itemSumario(m[1], m[2]) })), ...(r ? [{ ...b, novo: false, s: r }] : [])] })
  const ps = blocos.filter(b => b.t === 'p' && !b.li); let quebras = 0; for (let i = 1; i < blocos.length; i++) { const a = blocos[i - 1], b = blocos[i]; if (a.t === 'p' && b.t === 'p' && !a.li && !b.li && a.s.length > 24 && aberta(a.s) && MINUSCULA.test(b.s) && !ITEM.test(b.s)) quebras++ }
  const tam = ps.map(b => b.s.length).sort((a, b) => a - b), L = tam[Math.floor(tam.length * .9)] || 0, partido = L < 170 && quebras >= 2 && quebras > ps.length * .1, out = []
  for (let k = 0; k < blocos.length; k++) {
    const b = blocos[k], a = out.at(-1)
    if (partido && a && /^\d{1,4}$/.test(b.s) && aberta(a.s) && blocos[k + 1] && MINUSCULA.test(blocos[k + 1].s)) continue // número de página no meio da frase
    let junta = false
    if (a && a.t === 'p' && b.t === 'p' && !a.li && !b.li && !ITEM.test(b.s)) {
      const ab = aberta(a.s), mi = MINUSCULA.test(b.s)
      if (!partido) junta = ab && mi && a.s.split(' ').length > 4
      else if (mi) junta = ab ? a.fim >= L * .35 : !TRACO.test(b.s)
      else if (TRACO.test(b.s)) junta = false
      else junta = ab ? a.fim >= L * .6 || /(?:^|\s)(?:d[aeo]s?|n[ao]s?|[aeo]s?|com|para|por|que|em|um|uma|seus?|suas?|ao|à)$|,$/i.test(a.s) || SIGLA.test(a.s) : a.fim >= L * .85 && !b.novo
    }
    if (junta) { a.s = colar(a.s, b.s); a.fim = b.s.length } else out.push({ ...b, fim: b.s.length })
  }
  for (const b of out) { delete b.fim; delete b.li }
  return out
}
/** Fim da frase que começou antes: quantas letras do parágrafo pertencem à página anterior. */
function restoDaFrase(s) { const r = /[.!?…]+["”»’')\]]*(?=\s|$)/g; let m; while (m = r.exec(s)) { const f = m.index + m[0].length; if (f > 420) return 0; if (!SIGLA.test(s.slice(0, f)) && !/^\s*\p{Ll}/u.test(s.slice(f))) return f } return s.length <= 420 ? s.length : 0 }
const corpo = ps => ps.filter(p => !(p.s.length < 90 && (p.y1 < .1 || p.y0 > .92)))
/** A frase que passa de uma página do PDF para a outra: devolve { de, para, n } ou nada. */
function emenda(a, b) {
  const x = corpo(a).at(-1), y = corpo(b)[0]; if (!x || !y || x.grande || y.grande || x.s.length < 25 || !aberta(x.s) || ITEM.test(y.s) || Math.abs(x.h - y.h) > x.h * .15) return
  if (!MINUSCULA.test(y.s) && !(/(?:^|\s)(?:d[aeo]s?|n[ao]s?|[ao]s?|e|com|para|por|que|em|uma?|seus?|suas?|ao|à)$|,$/i.test(x.s) || SIGLA.test(x.s))) return
  const n = restoDaFrase(y.s); return n ? { de: x, para: y, n } : undefined
}
/** Parágrafos da página p com a última frase completa e sem o pedaço que já foi lido na página anterior. */
export function completarPagina(ant, ps, seg) {
  const fim = seg && emenda(ps, seg), ini = ant && emenda(ant, ps)
  if (fim) { const antes = fim.de.s.length; fim.de.s = colar(fim.de.s, fim.para.s.slice(0, fim.n)); fim.de.linhas.at(-1)[4] += fim.de.s.length - antes }
  if (ini) { const p = ini.para; p.s = p.s.slice(ini.n).trimStart(); let r = ini.n; while (r > 0 && p.linhas.length) { const l = p.linhas[0]; if (l[4] <= r) { r -= l[4] + 1; if (p.linhas.length === 1) break; p.linhas.shift() } else { l[4] -= r; r = 0 } } if (!p.s) ps = ps.filter(x => x !== p) }
  return ps
}

async function epub(f) {
  const z = await JSZip.loadAsync(f), xml = async n => new DOMParser().parseFromString(await z.file(n).async('string'), 'text/xml')
  const opfN = (await xml('META-INF/container.xml')).querySelector('rootfile').getAttribute('full-path'), opf = await xml(opfN)
  const rel = h => decodeURIComponent(new URL(h, 'http://x/' + opfN).pathname.slice(1)), itens = new Map([...opf.querySelectorAll('manifest > item')].map(i => [i.id, i])), blocos = []
  let capa = null
  const c = [...itens.values()].find(i => /cover-image/.test(i.getAttribute('properties') || '')) || itens.get(opf.querySelector('meta[name=cover]')?.getAttribute('content'))
  if (c) try { capa = await z.file(rel(c.getAttribute('href'))).async('blob') } catch {}
  for (const r of opf.querySelectorAll('spine > itemref')) { const h = itens.get(r.getAttribute('idref'))?.getAttribute('href'); const a = h && z.file(rel(h)); if (!a) continue; const d = new DOMParser().parseFromString(await a.async('string'), 'text/html'); const b = doDom(d.body); if (b.length) { b[0].novo = true; blocos.push(...b) } }
  return { capa, blocos }
}
function paginar(blocos, max = 1150) {
  const pg = []; let at = [], n = 0; const virar = () => { if (at.length) pg.push(at); at = []; n = 0 }
  for (const b of blocos) {
    let s = b.s; if (n > 60 && (b.t === 'h' && n > max * .45 || b.novo)) virar()
    while (n + s.length > max && s.length > 260) { const cabe = Math.max(180, max - n), c = Math.max(s.lastIndexOf('. ', cabe), s.lastIndexOf('! ', cabe), s.lastIndexOf('? ', cabe)); if (c < 80) break; at.push({ t: b.t, s: s.slice(0, c + 1) }); s = s.slice(c + 2); virar() }
    if (n && n + s.length > max * 1.15) virar()
    at.push({ t: b.t, s }); n += s.length + 40
  }
  virar(); return pg
}

// ───── prosa: narrador × personagens ─────
const VERBOS = 'disse|dizia|gritou|berrou|sussurrou|respondeu|perguntou|pensou|murmurou|exclamou|retrucou|avisou|pediu|implorou|repetiu|falou|bradou|ordenou|chorou|comemorou|ameaçou|indagou|explicou|completou|continuou|concordou|insistiu|rosnou|resmungou|riu|sorriu|suspirou|começou|acrescentou|protestou|comentou|admitiu|confessou|quis saber|interrompeu'
const TOM = { sussurrou: 'Sussurro', murmurou: 'Sussurro', gritou: 'Grito', berrou: 'Grito', bradou: 'Grito', pensou: 'Pensamento', implorou: 'Medo', chorou: 'Tristeza', suspirou: 'Cansaço', comemorou: 'Alegria', riu: 'Alegria', sorriu: 'Alegria', ameaçou: 'Ameaça', rosnou: 'Raiva', protestou: 'Raiva', ordenou: 'Determinação', exclamou: 'Entusiasmo' }
const NOME = "(?:(?:o|a) )?((?:\\p{Lu}[\\p{L}'’-]+)(?: (?:d[aeo]s? )?\\p{Lu}[\\p{L}'’-]+){0,2}|(?:velh[oa]|menin[oa]|homem|mulher|rei|rainha|capitão|garot[oa]|mãe|pai|médic[oa]|soldado|rapaz|moça))"
const TAG = new RegExp(`(?:^|[\\s,])(${VERBOS})(?:[ -](?:se|lhe))?\\s+${NOME}|${NOME}\\s+(${VERBOS})(?!\\p{L})`, 'u')
/** Separa um parágrafo em narração e falas; reconhece “— Oi — disse Ana.” e “"Oi", disse Ana.” */
export function prosa(blocos, memo = { ult: [] }) {
  const out = [], ult = memo.ult
  blocos.forEach((b, bloco) => {
    const emitir = (texto, ini, quem, extra = {}) => { const l = texto.search(/\S/); if (l < 0 || !/[\p{L}\d]/u.test(texto)) return; out.push({ quem, texto: texto.trim(), bloco, ini: ini + l, fim: ini + texto.trimEnd().length, ...extra }) }
    if (b.t === 'h') return emitir(b.s, 0, 'Narrador', { tipo: 'titulo' })
    const teatro = b.s.match(/^(\p{Lu}[\p{L} .'-]{1,24}):\s+(?=\S)/u)
    if (teatro && !/^(?:nota|obs|capítulo|parte|importante|atenção|exemplo|resumo|autor|data|local)/i.test(teatro[1])) return emitir(b.s.slice(teatro[0].length), teatro[0].length, titulo(teatro[1]))
    const pedacos = []
    if (/^\s*[—–-]\s*\p{L}?/u.test(b.s) && /^\s*[—–-]/.test(b.s)) { let i = 0, fala = true; const r = /\s[—–]\s?|^\s*[—–-]\s*/g; let m, ini = 0; while (m = r.exec(b.s)) { if (m.index > ini) { pedacos.push({ s: b.s.slice(ini, m.index), ini, fala }); fala = !fala } ini = m.index + m[0].length; i++ } pedacos.push({ s: b.s.slice(ini), ini, fala }) }
    else if (/[“"«][^”"»]{2,}[”"»]/.test(b.s)) { const r = /[“"«]([^”"»]{2,})[”"»]/g; let m, ini = 0; while (m = r.exec(b.s)) { if (m.index > ini) pedacos.push({ s: b.s.slice(ini, m.index), ini, fala: false }); const f = /[.!?…,]$/.test(m[1]) || m[1].split(' ').length > 3; pedacos.push({ s: m[1], ini: m.index + 1, fala: f }); ini = m.index + m[0].length } if (ini < b.s.length) pedacos.push({ s: b.s.slice(ini), ini, fala: false }) }
    else return emitir(b.s, 0, 'Narrador')
    if (!pedacos.some(p => p.fala)) return emitir(b.s, 0, 'Narrador') // aspas só de destaque: a frase segue inteira
    for (let i = pedacos.length - 1; i > 0; i--) if (!pedacos[i].fala && !pedacos[i - 1].fala) { const a = pedacos[i - 1], z = pedacos[i]; a.s = b.s.slice(a.ini, z.ini + z.s.length); pedacos.splice(i, 1) }
    let quem = '', tom = ''
    for (const p of pedacos) if (!p.fala) { const m = p.s.match(TAG); if (m) { quem = titulo(m[2] || m[3]); tom = TOM[m[1] || m[4]] || ''; break } const v = p.s.match(new RegExp(`^\\s*(${VERBOS})(?!\\p{L})`, 'u')); if (v) tom = TOM[v[1]] || '' }
    if (!quem) quem = ult.length > 1 ? ult.at(-2) : ult.length ? 'Voz 2' : 'Voz 1' // diálogo sem marcação: alterna
    if (ult.at(-1) !== quem) { ult.push(quem); if (ult.length > 4) ult.shift() }
    for (const p of pedacos) emitir(p.s, p.ini, p.fala ? quem : 'Narrador', p.fala && tom ? { emocao: tom, forca: .75, emocaoFixa: true } : {})
  })
  return out
}
const titulo = s => s.trim().replace(/\p{L}+/gu, (w, i) => /^d[aeo]s?$/i.test(w) && i ? w.toLowerCase() : w[0].toUpperCase() + (w === w.toUpperCase() ? w.slice(1).toLowerCase() : w.slice(1)))

/** Itens de texto do PDF → parágrafos com caixas, em ordem de leitura (entende colunas). */
export function paragrafosPdf(itens) {
  itens = itens.filter(i => i.x1 > i.x0); if (!itens.length) return []
  let linhas = []
  if (itens[0].faixa !== undefined) { for (const i of itens) { const l = linhas.at(-1); if (l && l.col === i.col && l.faixa === i.faixa && Math.abs(l.y1 - i.y1) < i.h * .45 && i.x0 >= l.x1 - i.h) { l.s += ' ' + i.s; l.x1 = i.x1; l.y1 = Math.max(l.y1, i.y1) } else linhas.push({ ...i }) } }
  else {
    for (const i of [...itens].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) { const l = linhas.findLast(l => Math.abs(l.y1 - i.y1) < i.h * .45 && i.x0 >= l.x1 - i.h * .4 && i.x0 - l.x1 < i.h * 1.6); if (l) { if (i.x0 - l.x1 > i.h * .28) (l.vaos ||= []).push([l.x1, i.x0]); l.s += (i.x0 - l.x1 > i.h * .16 && !/\s$/.test(l.s) && !/^\s/.test(i.s) ? ' ' : '') + i.s; l.x1 = Math.max(l.x1, i.x1); l.y0 = Math.min(l.y0, i.y0) } else linhas.push({ ...i }) }
    const c = acharColunas(linhas, 1)
    if (c && linhas.every(l => c.linhas.some(n => n.s === l.s && n.x0 === l.x0 && n.x1 === l.x1))) linhas = c.linhas // só reordena: aqui o texto não pode ser partido
    else { const cruza = linhas.filter(l => l.x0 < .46 && l.x1 > .54).length, esq = linhas.filter(l => l.x1 < .53).length, dir = linhas.filter(l => l.x0 > .47).length; if (cruza < linhas.length * .2 && esq > 5 && dir > 5) linhas.sort((a, b) => (a.x0 > .47) - (b.x0 > .47) || a.y0 - b.y0) }
  }
  linhas = acharSumario(linhas)
  for (const l of linhas) if (l.lista && !l.item) l.s = l.s.replace(/^(.*?)[\s.…·,_-]*[\s.…·_](\d{1,3})\s*$/, (_, t, n) => t ? t + (/[!?]$/.test(t) ? ' ' : '. ') + 'Página ' + n + '.' : _)
  const ps = [], hs = linhas.map(l => l.h).sort((a, b) => a - b), hm = hs[hs.length >> 1]
  // página de espaço duplo: a distância normal entre as linhas é grande e não separa parágrafos
  const larg = linhas.map(l => l.x1 - l.x0).sort((a, b) => a - b)[Math.floor(linhas.length * .9)], vs = []
  const segue = (a, b) => a.x1 - a.x0 > larg * .6 && aberta(a.s) && MINUSCULA.test(b.s) && !ITEM.test(b.s) // linha cheia, frase aberta: a de baixo continua
  for (let k = 1; k < linhas.length; k++) { const a = linhas[k - 1], b = linhas[k], v = b.y0 - a.y1; if (v < b.h * 2.6 && v > -b.h && Math.abs(a.h - b.h) < b.h * .22 && !b.lista && a.col === b.col && segue(a, b)) vs.push(v / b.h) }
  vs.sort((a, b) => a - b); const vao = vs.length > 2 ? Math.max(.95, vs[vs.length >> 1] * 1.35) : .95
  for (const l of linhas) {
    if (/^\s*(?:\d{1,4}|p[áa]g(?:ina)?\.? ?\d+)\s*$/i.test(l.s) && (l.y0 > .9 || l.y1 < .08)) continue
    const p = ps.at(-1), virou = p && l.col !== undefined && (l.col !== p.col || l.faixa !== p.faixa), novo = !p || (l.item || p.ult?.item) && !(l.item && !p.ult.item && !p.grande && aberta(p.s) && l.y0 - p.y1 < l.h * .95 && MINUSCULA.test(l.s)) || (virou ? p.larga || l.larga || p.grande || /[.!?…:"”]\s*$/.test(p.s) : l.y0 - p.y1 > l.h * (l.faixa === undefined ? vao : Math.max(.7, vao > .95 ? vao : 0)) && !(!l.lista && l.y0 - p.y1 < l.h * 2.6 && p.ult && segue(p.ult, l) && l.x0 < p.x1) || l.y0 < p.y0 - .01 || Math.abs(l.h - p.h) > l.h * (l.faixa === undefined ? .22 : .6) || l.x0 - p.x0 > l.h * .9 && /[.!?…:"”]\s*$/.test(p.s) || /^\s*[—–]/.test(l.s) && !(aberta(p.s) && MINUSCULA.test(l.s)) || /^\s*-\s/.test(l.s) && !(aberta(p.s) && MINUSCULA.test(l.s)) || l.x0 > p.x1)
    if (novo) ps.push({ s: l.s.trim(), x0: l.x0, x1: l.x1, y0: l.y0, y1: l.y1, h: l.h, col: l.col, faixa: l.faixa, larga: l.larga, grande: l.lista || l.item || l.h > hm * (l.faixa === undefined ? 1.35 : 1.7) || !!l.larga && l.s.length < 60, linhas: [[l.x0, l.y0, l.x1, l.y1, l.s.trim().length]] })
    else { p.s = colar(p.s, l.s); if (virou) { p.col = l.col; p.faixa = l.faixa; p.x0 = l.x0; p.x1 = l.x1; p.y0 = l.y0 } p.x0 = Math.min(p.x0, l.x0); p.x1 = Math.max(p.x1, l.x1); p.y1 = l.y1; p.linhas.push([l.x0, l.y0, l.x1, l.y1, l.s.trim().length]) }
    ps.at(-1).ult = l
  }
  return ps
}

// ───── estante ─────
/** Título, série e ano a partir do nome e das pastas. */
/** Nome usado hoje no Brasil para traduções antigas. */
export const nomeBr = s => s?.replace(/(?:O )?Espantoso Homem[- ]Aranha/gi, 'O Espetacular Homem-Aranha')
export function info(caminho) {
  const ps = caminho.split(/[\\/]/).filter(Boolean), nome = ps.pop().replace(/\.[^.]+$/, ''), arr = s => s.replace(/@\w+/g, '').replace(/[_]+/g, ' ').replace(/\s+I\s*$/, '').replace(/\s*-\s*$/, '').replace(/\s{2,}/g, ' ').trim()
  const generico = /^(?:cap[íi]tulo|cap|ed(?:i[çc][ãa]o)?|parte|vol(?:ume)?|n[ºo°]?|#)?[\s._-]*\d+\b/i.test(nome), pastas = ps.map(arr).filter(Boolean)
  const serie = pastas.at(-1) || arr(nome).replace(/[\s#-]*(?:vol(?:ume)?\.?|n[ºo°]|ed\.?)?\s*\d+.*$/i, '').trim() || arr(nome)
  const slug = s => /^[a-z0-9]+(?:-[a-z0-9]+){2,}-?$/i.test(s) ? s.replace(/-+/g, ' ').replace(/ vol$/i, '').trim() : s
  const ano = ([...pastas].reverse().concat(nome).map(s => s.match(/(?:^|\D)(19[3-9]\d|20[0-4]\d)(?!\d)/)?.[1]).find(Boolean)) || ''
  let t = arr(nome); if (/^[a-z0-9]+(?:-[a-z0-9]+){2,}-?$/i.test(t)) t = t.replace(/-+/g, ' ').trim(); t = t[0]?.toUpperCase() + t.slice(1)
  const br = o => ({ ...o, titulo: nomeBr(o.titulo), serie: nomeBr(o.serie) }); return br({ titulo: generico && pastas.length ? t + ' · ' + serie.replace(/^\(\d{4}\)\s*/, '') : t, serie: slug(serie.replace(/^\(\d{4}\)\s*/, '')), pasta: pastas.join(' / '), ano, ordem: [ps.join('/'), nome].join('/') })
}
export { natural }

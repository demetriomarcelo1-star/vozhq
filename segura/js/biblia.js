// VozHQ · Modo Bíblia: abre o EPUB bíblico por livro, capítulo e versículo, e diz cada gênero no seu andamento.
// O número do versículo e os sinais críticos aparecem na página, mas nunca chegam à voz.
import { abrirZip } from './zip.js'
const limpo = s => s.replace(/\s+/g, ' ').trim()
const respiro = () => new Promise(r => setTimeout(r))

/** Abre só o índice do pacote. Devolve nada se o EPUB não for uma Bíblia (dc:type), e o leitor comum assume. */
export async function lerBiblia(f) {
  const z = new Map((await abrirZip(f)).map(x => [x.nome, x])), xml = async n => new DOMParser().parseFromString(await (await z.get(n).ler()).text(), 'text/xml')
  const opfN = (await xml('META-INF/container.xml')).querySelector('rootfile').getAttribute('full-path'), opf = await xml(opfN)
  if (!/^b[íi]blia$/i.test(limpo(opf.getElementsByTagName('dc:type')[0]?.textContent || ''))) return
  const rel = (h, de = opfN) => decodeURIComponent(new URL(h, 'http://x/' + de).pathname.slice(1)), itens = new Map([...opf.querySelectorAll('manifest > item')].map(i => [i.id, i])), blocos = [], livros = [], verbetes = []
  const cp = [...itens.values()].find(i => /cover-image/.test(i.getAttribute('properties') || '')); let k = 0, abertura = null
  for (const r of opf.querySelectorAll('spine > itemref')) {
    const it = itens.get(r.getAttribute('idref')), n = it && rel(it.getAttribute('href')); if (!n || !z.has(n) || /(^| )nav( |$)/.test(it.getAttribute('properties') || '')) continue
    const d = new DOMParser().parseFromString(await (await z.get(n).ler()).text(), 'text/html'); if (++k % 6 === 0) await respiro() // a tela não congela enquanto o livro abre
    for (const s of d.body.children) {
      if (s.tagName !== 'SECTION') continue
      const bs = []
      if (s.classList.contains('cap')) {
        const g = s.dataset.g, livro = livros.at(-1); let cap
        for (const x of s.children) {
          if (/^H\d$/.test(x.tagName)) { const h = { t: 'h', s: limpo(x.textContent), g }; bs.push(h); if (x.tagName === 'H2') cap = h }
          else if (x.tagName === 'FIGURE') bs.push({ t: 'img', s: '', img: rel(x.querySelector('img').getAttribute('src'), n), leg: limpo(x.textContent) })
          else { const nv = x.querySelector('.n'), v = nv?.textContent.trim(); nv?.remove(); const t = limpo(x.textContent); if (t) bs.push({ t: 'p', s: t, g: x.className === 'nota' ? 'nota' : g, ...v && { v } }) }
        }
        if (livro && cap) { const nc = cap.s.match(/(?:cap[íi]tulo|Salmo) (\d+)$/)?.[1] || cap.s; livro.caps.push({ n: nc, b: bs[0], nome: cap.s }) }
      } else if (s.classList.contains('dic')) {
        for (const x of s.children) {
          const t = limpo(x.textContent); if (!t) continue
          if (x.classList.contains('onde')) { bs.push({ t: 'p', s: t, g: 'onde' }); if (verbetes.length && !s.classList.contains('abre')) verbetes.at(-1).onde = t; continue }
          bs.push(/^H\d$/.test(x.tagName) ? { t: 'h', s: t } : { t: 'p', s: t, g: 'intro' })
          if (x.className === 'verbete') { const nome = limpo(x.querySelector('b').textContent); verbetes.push({ nome, texto: t.slice(nome.length + 2), re: x.dataset.re ? x.dataset.re.split('|||').map(p => new RegExp('(?<!\\p{L})(?:' + p.slice(2) + ')(?!\\p{L})', p[0] === 's' ? 'u' : 'iu')) : [] }) }
        }
        if (bs.length) { let d = livros.find(l => l.dic); if (!d) livros.push(d = { nome: 'Dicionário', extra: true, dic: true, b: bs[0], caps: [] }); d.caps.push({ n: bs[0].s, b: bs[0], nome: bs[0].s, largo: true }) }
      } else {
        const livro = s.classList.contains('livro')
        for (const x of s.querySelectorAll('h1,h2,p,li,tr')) { const t = x.tagName === 'TR' ? [...x.children].map(c => limpo(c.textContent)).join(': ') : limpo(x.textContent); if (t) bs.push({ t: /^H\d$/.test(x.tagName) ? 'h' : 'p', s: t, g: x.className === 'alt' ? 'alt' : 'intro' }) }
        if (bs.length && livro) livros.push({ nome: bs[0].s, b: bs[0], caps: [] })
        else if (bs.length) { const fim = livros.some(l => !l.extra); if (!abertura || fim && !abertura.fim) livros.push(abertura = { nome: fim ? 'No fim do livro' : 'Abertura', fim, extra: true, b: bs[0], caps: [] }); abertura.caps.push({ n: bs[0].s, b: bs[0], nome: bs[0].s, largo: true }) }
      }
      if (bs.length) { bs[0].novo = true; blocos.push(...bs) }
    }
  }
  return { capa: cp ? await z.get(rel(cp.getAttribute('href'))).ler().catch(() => null) : null, blocos, livros, verbetes, imagem: async n => new Blob([await z.get(n).ler()], { type: 'image/jpeg' }) }
}
/** Páginas da Bíblia: o versículo só é partido se passar de uma página; cada capítulo começa em página nova. */
export function paginarBiblia(blocos, max = 1150) {
  const pg = []; let at = [], n = 0; const virar = () => { if (at.length) pg.push(at); at = []; n = 0 }
  for (const b of blocos) {
    const peso = b.t === 'img' ? 420 : b.s.length + 30; if (b.novo && n || n && n + peso > max * 1.12) virar()
    if (b.s.length <= max * 1.12) { at.push(b); n += peso; continue }
    let s = b.s, v = b.v
    while (s.length > max) { const t = s.slice(0, max), c = [...t.matchAll(/[.?!;:](?=\s)/g)].at(-1)?.index, fim = c > 300 ? c + 1 : t.lastIndexOf(' '); at.push({ ...b, s: s.slice(0, fim), v }); v = undefined; s = s.slice(fim).trim(); virar() }
    if (s) { at.push({ ...b, s, v }); n = s.length }
  }
  virar(); return pg
}
/** Sumário com a página de cada livro e capítulo. */
export function sumarioBiblia(livros, paginas) {
  const onde = new Map(); paginas.forEach((p, i) => p.forEach(b => onde.has(b) || onde.set(b, i + 1)))
  return livros.map(l => ({ nome: l.nome, p: onde.get(l.b), ...l.extra && { extra: true }, caps: l.caps.map(c => ({ n: c.n, nome: c.nome, p: onde.get(c.b), ...c.largo && { largo: true } })) }))
}
/** Verbetes cujas palavras estão nesta página, na ordem em que aparecem. */
export function verbetesDaPagina(verbetes, blocos) {
  const t = blocos.map(b => b.s).join('\n'); return verbetes.map(v => ({ v, i: Math.min(...v.re.map(r => { const k = t.search(r); return k < 0 ? Infinity : k })) })).filter(x => x.i < Infinity).sort((a, b) => a.i - b.i).map(x => x.v)
}
/** Em que livro e capítulo está esta página. */
export function lugarBiblia(sumario, p) { let l, c; for (const x of sumario) { if (x.p > p) break; l = x; c = null; for (const y of x.caps) { if (y.p > p) break; c = y } } return { livro: l, cap: c } }

// ───────── voz ─────────
/** Andamento de cada gênero. ritmo: velocidade; canto: quanto a melodia sobe e desce; ponto e verso: silêncios em milésimos de segundo. */
export const GENEROS = {
  narrativa: { rot: 'Narrativa', ritmo: 1, canto: 1, ponto: 220, verso: 260 },
  evangelho: { rot: 'Evangelho', ritmo: 0.99, canto: 1, ponto: 250, verso: 280 },
  lei: { rot: 'Lei', ritmo: 0.99, canto: .92, ponto: 250, verso: 320 },
  sabedoria: { rot: 'Sabedoria', ritmo: 0.98, canto: 1, ponto: 270, verso: 420 },
  poesia: { rot: 'Poesia', ritmo: 0.97, canto: 1.06, ponto: 320, verso: 460 },
  profecia: { rot: 'Profecia', ritmo: 0.98, canto: 1.08, ponto: 270, verso: 320 },
  apocalipse: { rot: 'Visão', ritmo: 0.98, canto: 1.06, ponto: 280, verso: 340 },
  carta: { rot: 'Carta', ritmo: 0.99, canto: 1, ponto: 230, verso: 260 },
  titulo: { rot: 'Título', ritmo: 0.97, canto: 1, ponto: 320, verso: 680 },
  intro: { rot: 'Introdução', ritmo: 1, canto: 1, ponto: 210, verso: 320 },
}
export const generoDe = g => GENEROS[g] || GENEROS.intro
/** Emoção do versículo, tirada das palavras dele. canto: melodia; calma: fala mais devagar; vol: força; pausa: silêncio depois; desvio: inclina a altura; sala: eco leve. */
export const TONS = {
  sereno: { canto: 1.37, calma: 1, vol: 1, pausa: 1, desvio: 1, sala: 0 },
  lamento: { canto: 1.20, calma: 1.045, vol: .93, pausa: 1.21, desvio: .965, sala: .04 },
  ira: { canto: 1.85, calma: 0.985, vol: 1.17, pausa: 1.06, desvio: 1.02, sala: .06 },
  louvor: { canto: 2.02, calma: 0.985, vol: 1.12, pausa: 1.03, desvio: 1.04, sala: .06 },
  suplica: { canto: 1.85, calma: 1.025, vol: 1, pausa: 1.15, desvio: 1.025, sala: .03 },
  consolo: { canto: 1.51, calma: 1.03, vol: .96, pausa: 1.12, desvio: .985, sala: 0 },
  assombro: { canto: 1.71, calma: 1.03, vol: 1.06, pausa: 1.15, desvio: .98, sala: .1 },
  pergunta: { canto: 1.85, calma: 1, vol: 1.02, pausa: 1.07, desvio: 1.015, sala: 0 },
  exclama: { canto: 1.85, calma: 0.99, vol: 1.12, pausa: 1.06, desvio: 1.02, sala: .03 },
}
const P = s => new RegExp('(?<!\\p{L})(?:' + s + ')(?!\\p{L})', 'giu')
const SINAIS = [ // na ordem de desempate
  ['louvor', P('louvai|louvem|louvarei|louvor(?:es)?|aleluia|cantai|cantarei|alegrai-vos|alegrem-se|regozijai|regozij\\p{L}+|exulta\\p{L}*|j[úu]bilo|hosana|bendizei|bendize|bendirei|bendito (?:seja|[ée]s|o)|gl[óo]ria a deus|bem-aventurad\\p{L}+|gra[çc]as (?:ao|a deus|vos dou|te dou)')],
  ['suplica', P('miseric[óo]rdia de mim|tem piedade|tende piedade|compadece-te|livra-me|livrai-me|salva-me|ouve-me|ouve,? senhor|ouvi,? senhor|socorre\\p{L}*|clam(?:o|ei|arei|aram|ou) (?:a ti|ao senhor)|n[ãa]o me desampares|desamparaste|rogo-te|suplico\\p{L}*|perdoa\\p{L}*|escuta a minha|inclina o teu ouvido')],
  ['lamento', P('chor(?:ou|aram|ai|ei|arei|ar|ando|o|ar[ãa]o|ava|avam)|pranto|pranteou|prantea\\p{L}+|l[áa]grimas|luto|gemid\\p{L}+|gemendo|lament\\p{L}+|amargura|amargamente|triste|tristeza|desolad\\p{L}+|desola[çc][ãa]o|expirou|sepultaram|agonia|angústias?|afli[çc][ãa]o')],
  ['ira', P('furor|indigna[çc][ãa]o|minha ira|ira d[eo]\\p{L}*|ira|irad[oa]|maldit[oa]s?|castigarei|destruirei|exterminarei|vingan[çc]a|ai de v[óo]s|ai d[aeo]\\p{L}*|ai daquel\\p{L}+|perecer[ãa]o|abomina[çc][ãa]o|abomina[çc][õo]es|devorar[áa]|ferirei|hip[óo]critas|ra[çc]a de v[íi]boras')],
  ['consolo', P('n[ãa]o temas|n[ãa]o temais|consol\\p{L}+|meus? filhinhos?|filhinhos|car[íi]ssimos?|amados|minha paz|paz seja|a paz|descansareis|ternura|mans\\p{L}+|nos amou|vos amei|meu amor|perdoad[oa]s?|curad[oa]')],
  ['assombro', P('eis que|vi um|vi outro|vi e|vis[ãa]o|trov(?:[ãa]o|[õo]es)|rel[âa]mpagos?|resplandec\\p{L}+|resplendor|terremoto|querubins|serafins|trombetas?|anjo d[oe]\\p{L}*|ressuscit\\p{L}+|milagres?|prod[íi]gios?|faça-se|sinais do c[ée]u|abismo')],
]
export function tomDoVersiculo(t, genero = '') {
  if (genero === 'titulo' || genero === 'intro' || genero === 'nota' || genero === 'alt') return 'sereno'
  let m = '', q = 0; for (const [k, r] of SINAIS) { const n = (t.match(r) || []).length * (k === 'assombro' || k === 'consolo' ? .8 : 1); if (n > q) { m = k; q = n } }
  return m || (/\?/.test(t) ? 'pergunta' : /!/.test(t) ? 'exclama' : 'sereno')
}
/** Uma fala por versículo, sempre do narrador. A gravura não é lida. */
export function falasBiblia(blocos) {
  return blocos.flatMap((b, bloco) => b.t === 'img' || b.g === 'onde' || !/[\p{L}\d]/u.test(b.s) ? [] : [{ quem: 'Narrador', texto: b.s, bloco, ini: 0, fim: b.s.length, emocao: 'Natural', forca: .5, certeza: 1, genero: b.t === 'h' ? 'titulo' : b.g || 'intro', ...b.v && { v: b.v }, ...b.t === 'h' && { tipo: 'titulo' } }])
}
const FEM = new Set(['Coríntios', 'Tessalonicenses', 'Timóteo', 'Pedro', 'João']), POR = { Coríntios: 'aos Coríntios', Tessalonicenses: 'aos Tessalonicenses', Timóteo: 'a Timóteo', Pedro: 'de Pedro', João: 'de João', Samuel: 'de Samuel', Reis: 'dos Reis', Crônicas: 'das Crônicas', Meqabyan: 'de Meqabyan', Esdras: 'de Esdras', Macabeus: 'dos Macabeus', Baruc: 'de Baruc', Enoque: 'de Enoque' }
const ORDEM = ['', 'primeir', 'segund', 'terceir', 'quart'], LIVRO = Object.keys(POR).join('|')
// nomes bíblicos: o H do começo não soa em português, e a voz às vezes o lia como R (Hai, Hato). Palavras comuns com H ficam como estão.
const H_MUDO = /(?<!\p{L})H(?!abit|aja|ave[inr]|avia|ebraic|erdeir|er[óo]i|ino|ip[óo]crit|ist[óo]ria|oje|ome|onr|oras?(?!\p{L})|orta|ouv|um[ai]|ás?(?!\p{L}))([aeiouáéíóúâêôã])/gu
const NOMES = { Ain: 'Aín', Reum: 'Reúm', Geon: 'Geôn', Jeiel: 'Jeiél', Abiail: 'Abiaíl', Hur: 'Úr', Her: 'Ér', Hor: 'Ór', He: 'Ê' }
const nomes = s => s.replace(/(?<!\p{L})\p{Lu}\p{L}+/gu, w => Object.hasOwn(NOMES, w) ? NOMES[w] : w).replace(H_MUDO, (_, v) => v.toUpperCase()).replace(/(?<=\p{L})-h(?=[aeiou])/gu, '-')
/** Antes das regras gerais: referências, nomes de livros com número e sinais que não se leem. */
export function textoBiblia(s) {
  return nomes(s).replace(/(?<!\p{L})ge[’'‘ʽ]?ez(?!\p{L})/giu, 'guêez').replace(/[†‡]/g, '').replace(/[[\]]/g, '').replace(/(?:\.\s?){4,}/g, '... ').replace(/https?:\/\/\S+/g, 'endereço escrito na página')
    .replace(new RegExp(`(?<![\\d\\p{L}])([1-4]) (${LIVRO})(?!\\p{L})`, 'gu'), (m, n, l) => ORDEM[n] + (FEM.has(l) ? 'a carta ' : 'o livro ') + POR[l])
    .replace(/(?<![\d.])(\d{1,3}),(\d{1,3})\s?-\s?(\d{1,3})(?!\d)/g, 'capítulo $1, versículos $2 a $3').replace(/(?<![\d.])(\d{1,3}),(\d{1,3})(?![\d,])/g, 'capítulo $1, versículo $2')
    .replace(/^(\p{Ll})/u, c => c.toUpperCase()).replace(/ {2,}/g, ' ').trim()
}

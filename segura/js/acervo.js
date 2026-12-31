// VozHQ · Acervo: abre pacotes (zip, rar, 7z, tar…) e reconhece repetidas pelo conteúdo, não pelo nome.
import { abrirZip } from './zip.js'
import { ext, natural, IMG, ACEITOS, abrirRar } from './arquivos.js'
const PACOTE = /^(zip|rar|7z|tar|gz|tgz|bz2|tbz2?|xz|txz|cb7|cbt)$/, lixo = /(^|\/)(__MACOSX|\.|Thumbs\.db)/i
let arq
async function comArchive() { if (!arq) { arq = (await import('../../vendor/libarchive/libarchive.js')).Archive; arq.init({ workerUrl: new URL('../../vendor/libarchive/worker-bundle.js', import.meta.url).href }) } return arq }

async function listar(nome, f) {
  const c = new Uint8Array(await f.slice(0, 6).arrayBuffer()), e = ext(nome)
  if (c[0] === 0x50 && c[1] === 0x4b) return abrirZip(f)
  if (c[0] === 0x52 && c[1] === 0x61 && c[2] === 0x72 && f.size < 9e8) { const r = await abrirRar(await f.arrayBuffer()); return r.nomes.map(n => ({ nome: n.replace(/\\/g, '/'), ler: () => r.ler(n) })) }
  if (c[0] === 0x1f && c[1] === 0x8b && !/^(tgz)$/.test(e) && !/\.tar\.gz$/i.test(nome)) { const n = nome.replace(/\.gz$/i, ''); return [{ nome: n.split('/').pop(), ler: () => new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).blob() }] }
  const a = await (await comArchive()).open(new File([f], nome.split('/').pop())); if (await a.hasEncryptedData().catch(() => false)) { await a.close?.(); throw Error('Pacote com senha') }
  const l = await a.getFilesArray(); return Object.assign(l.map(x => ({ nome: x.path + x.file.name, ler: () => x.file.extract() })), { fechar: () => a.close?.() })
}
const juntar = async (nome, xs) => { const z = new JSZip(); xs.sort((a, b) => natural(a.nome, b.nome)); for (let i = 0; i < xs.length; i++) z.file(String(i + 1).padStart(4, '0') + '.' + ext(xs[i].nome), await xs[i].ler(), { compression: 'STORE' }); return { nome: nome + '.cbz', f: await z.generateAsync({ type: 'blob' }) } }

/** Transforma o que a pessoa trouxe em obras, uma por vez: pastas de imagens viram HQs e pacotes são abertos, mesmo um dentro do outro. */
export async function* expandir(itens, avisar = () => {}, fundo = 0) {
  itens = itens.filter(x => !lixo.test(x.nome) && (ACEITOS.test(x.nome) || PACOTE.test(ext(x.nome))))
  const ler = x => x.ler ? x.ler() : x.f, pastas = new Map(), usados = new Set()
  for (const x of itens) if (IMG.test(x.nome) && x.nome.includes('/')) { const p = x.nome.replace(/\/[^/]+$/, ''); if (!pastas.has(p)) pastas.set(p, []); pastas.get(p).push(x) }
  const lotes = [...pastas].filter(([, xs]) => xs.length > 2); for (const [, xs] of lotes) xs.forEach(x => usados.add(x))
  const fila = [...lotes.map(([p, xs]) => ({ nome: p, xs })), ...itens.filter(x => !usados.has(x))].sort((a, b) => natural(a.nome, b.nome))
  let k = 0
  for (const x of fila) {
    if (!fundo) avisar.passo?.(k++, fila.length)
    const curto = x.nome.split('/').pop()
    try {
      if (x.xs) { avisar('Montando ' + curto); const fazer = () => juntar(x.nome, x.xs.map(i => ({ nome: i.nome, ler: () => ler(i) }))); yield { ...await fazer(), ler: async () => (await fazer()).f }; continue }
      const e = ext(x.nome); if (!PACOTE.test(e)) { yield { nome: x.nome, f: await ler(x), ler: () => ler(x) }; continue }
      avisar('Abrindo o pacote ' + curto); const f = await ler(x), l = await listar(x.nome, f), bons = (l.forEach(i => i.nome = i.nome.replace(/^(?:\.\/)+/, '')), l).filter(i => !lixo.test(i.nome)), base = x.nome.replace(/(\.tar)?\.[a-z0-9]+$/i, '')
      try {
        const obras = bons.filter(i => !IMG.test(i.nome) && (ACEITOS.test(i.nome) || PACOTE.test(ext(i.nome)))), im = bons.filter(i => IMG.test(i.nome)), dirs = new Set(im.map(i => i.nome.replace(/[^/]*$/, '')))
        const gibi = /^cb/.test(e) || !obras.length && (dirs.size < 2 || im.length < 6)
        if (gibi) { if (!im.length) throw Error('Nenhuma imagem ou livro dentro do pacote'); yield /^(cb7|cbt|7z|t|gz|bz|xz)/.test(e) ? await juntar(base, im) : { nome: x.nome, f, ler: () => ler(x) }; continue }
        if (fundo > 3) throw Error('Pacotes demais, um dentro do outro')
        const so = bons.every(i => i.nome.split('/')[0] === bons[0].nome.split('/')[0] && i.nome.includes('/'))
        yield* expandir(bons.filter(i => !IMG.test(i.nome) || i.nome.includes('/')).map(i => ({ nome: (so ? x.nome.replace(/[^/]*$/, '') : base + '/') + i.nome, ler: i.ler })), avisar, fundo + 1)
      } finally { l.fechar?.() }
    } catch (erro) { yield { nome: x.nome, erro } }
  }
}

// ───────── repetidas ─────────
const N = 9
/** 64 bits que sobrevivem a recompressão, troca de tamanho e de formato. */
function olhar(c) {
  const p = document.createElement('canvas'); p.width = N; p.height = 8; const g = p.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'
  let fonte = c; while (fonte.width > 40) { const m = document.createElement('canvas'); m.width = Math.max(20, fonte.width >> 1); m.height = Math.max(20, fonte.height >> 1); m.getContext('2d').drawImage(fonte, 0, 0, m.width, m.height); fonte = m }
  g.drawImage(fonte, 0, 0, N, 8); const d = g.getImageData(0, 0, N, 8).data, y = i => d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; let s = '', v = 0, lo = 255, hi = 0
  for (let j = 0; j < 8; j++) { for (let i = 0; i < 8; i++) { const a = y(j * N + i), b = y(j * N + i + 1); lo = Math.min(lo, a); hi = Math.max(hi, a); v = v << 1 | (a > b + 1 ? 1 : 0); if (i % 4 === 3) { s += (v & 15).toString(16); v = 0 } } } return hi - lo < 12 ? '' : s
}
/** Assinatura do conteúdo: páginas espalhadas pela obra, ou o começo e o meio do texto. */
export async function assinar(d) {
  if (d.tipo === 'texto') { const velhas = d.linhas || d.paginas, t = velhas.flat().map(b => b.s).join(' ').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, ''); let h = 5381, g = 52711; for (let i = 0; i < t.length; i++) { h = Math.imul(h, 33) ^ t.charCodeAt(i); g = Math.imul(g, 31) + t.charCodeAt(i) | 0 } return { t: velhas.length, x: t.length + '.' + (h >>> 0).toString(36) + (g >>> 0).toString(36) } }
  const n = d.total, ps = [...new Set([1, Math.ceil(n * .33), Math.ceil(n * .6), n - 1 || 1])].filter(p => p >= 1 && p <= n), v = {}; for (const p of ps) { const c = document.createElement('canvas'); await d.pintar(p, c, 320); v[p] = olhar(c) } return { t: n, v }
}
const dif = (a, b) => { let n = 0; for (let i = 0; i < 16; i++) { let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) { n += x & 1; x >>= 1 } } return n }
export function iguais(a, b) {
  if (!a || !b || a.t !== b.t) return false; if (a.x || b.x) return a.x === b.x
  const ps = Object.keys(a.v).filter(p => a.v[p] && b.v[p]); if (!ps.length) return false; const d = ps.map(p => dif(a.v[p], b.v[p])); return d.every(x => x <= 10) && d.reduce((s, x) => s + x, 0) / d.length <= 6
}

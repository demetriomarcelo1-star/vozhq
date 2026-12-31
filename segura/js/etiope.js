// VozHQ · A Bíblia Etíope que já vem no app: o livro, a capa e o mapa animado.
import * as banco from './banco.js'
import { el, recado } from './util.js'
import { SITE } from './atualizar.js'
const VER = 1, VMAPA = 5, GMAPA = 'mapaEtiope' + VMAPA, ID = 'casa-biblia-etiope', PASTA = 'biblia/'
export const ehEtiope = o => o?.nativa === 'biblia'
/** Busca do próprio app; no Android, onde o livro não vem dentro do APK, busca do site. */
async function buscar(nome, avisar, serve) {
  if (serve) { let x; for (const b of ['../', SITE]) try { const v = await buscarDe([b], nome, avisar); if (await serve(v)) return v; x = Error('O arquivo do mapa chegou incompleto.') } catch (e) { x = e } throw x }
  return buscarDe(['../', SITE], nome, avisar)
}
async function buscarDe(bases, nome, avisar) {
  let r, erro; for (const b of bases) { try { r = await fetch(b + PASTA + nome + '?v=' + (nome === 'mapa.html' ? VMAPA : VER), { cache: 'no-store' }); if (r.ok && !/text\/html/.test(nome.endsWith('.html') ? '' : r.headers.get('content-type') || '')) break; r = null } catch (e) { erro = e; r = null } }
  if (!r) throw Error(navigator.onLine && !erro ? 'Não encontrei o arquivo da Bíblia. Tente de novo mais tarde.' : 'Conecte-se à internet para baixar a Bíblia pela primeira vez.')
  const total = +r.headers.get('content-length') || 0; if (!r.body || !avisar) return r.blob()
  const l = r.body.getReader(), p = []; let q = 0; for (;;) { const { done, value } = await l.read(); if (done) break; p.push(value); q += value.length; avisar(total && q <= total ? Math.round(q / total * 100) + '%' : Math.round(q / 1e6) + ' MB') }
  return new Blob(p)
}
/** Põe a Bíblia na estante de livros, uma vez. Quem tirar da estante não a recebe de novo sozinho. */
export async function porNaEstante(obras, forcar) {
  let o = obras.find(ehEtiope)
  if (o) { if (o.nver !== VER) { await banco.apagar('arquivos', ID); await banco.apagar('capas', ID); await banco.apagar('geral', GMAPA); await banco.apagarFaixa('roteiros', ID + ':'); o.nver = VER; await banco.salvar('obras', ID, o) } return o }
  if (!forcar && (await banco.ler('geral', 'semEtiope') || obras.some(x => /b[ií]blia et[ií]ope/i.test(x.titulo || '')))) return null
  o = { id: ID, nativa: 'biblia', nver: VER, titulo: 'Bíblia Etíope', serie: '', serieFixa: true, arquivo: 'Bíblia Etíope.epub', estante: 'livro', classe: 'livro', texto: true, elenco: {}, adicionada: Date.now() }
  await banco.salvar('obras', ID, o); await banco.apagar('geral', 'semEtiope'); obras.push(o); return o
}
export const naoRepor = () => banco.salvar('geral', 'semEtiope', 1)
export async function arquivo(diz) {
  let b = await banco.ler('arquivos', ID)
  if (!b) { diz?.('Baixando a Bíblia, só desta vez'); b = await buscar('biblia-etiope.epub', v => diz?.('Baixando a Bíblia, só desta vez: ' + v)); await banco.salvar('arquivos', ID, b).catch(() => recado('O aparelho está sem espaço. Dá para ler agora, mas a Bíblia não ficou guardada.', 9000)) }
  return new File([b], 'Bíblia Etíope.epub')
}
export async function capa() { const b = await buscar('capa.jpg'); await banco.salvar('capas', ID, b).catch(() => {}); return b }
/** Abre o mapa em tela cheia. ler(livro, capitulo) leva ao trecho e devolve false se não achar; voz = { parar, ligar, narrar, calar } lê o mapa em voz alta. */
export async function mapa(ler, voz) {
  if (document.getElementById('mapaEtiope')) return
  const antes = document.activeElement, t = el('dialog', { id: 'mapaEtiope', 'aria-label': 'Mapa da Bíblia Etíope' }), aviso = el('p', { role: 'status' }, 'Abrindo o mapa'), sair = el('button', { class: 'linha', onclick: () => t.close() }, 'Fechar o mapa')
  t.append(el('div', { class: 'topoMapa' }, sair), aviso); document.body.append(t); t.showModal(); voz.parar(); let q, ouvir, vez = 0, chegou = null, quebra = ''
  t.addEventListener('close', () => { vez = -1; voz.calar(); removeEventListener('message', ouvir); t.remove(); antes?.focus?.() })
  ouvir = async e => { if (!q || e.source !== q.contentWindow) return; const m = e.data || {}
    if (m.vozhq === 'pronto') return chegou?.(true)
    if (m.vozhq === 'quebrou') { quebra = String(m.erro).slice(0, 160); return }
    if (m.vozhq === 'ligar') return voz.ligar()
    if (m.vozhq === 'calar') { vez++; return voz.calar() }
    if (m.vozhq === 'narrar') { const eu = ++vez, diz = (t, x) => { if (eu === vez) q.contentWindow?.postMessage({ de: 'vozhq', id: m.id, t, ...x }, '*') }, demora = setTimeout(() => diz('gravando', { txt: 'Preparando a voz' }), 700)
      try { const ok = await voz.narrar(String(m.texto).slice(0, 4000), { versiculo: !!m.versiculo, depois: String(m.depois || '').slice(0, 4000), aoComecar: () => clearTimeout(demora), aoPalavra: k => diz('palavra', { k }) }); if (ok) diz('fim') } catch (x) { diz('erro') } finally { clearTimeout(demora) } return }
    if (m.vozhq !== 'ler') return; const v = await ler(String(e.data.livro), String(e.data.cap)); if (v === false) recado('Não achei esse trecho'); else t.close() }
  addEventListener('message', ouvir)
  // O mapa vai escrito dentro do quadro (srcdoc). Endereços blob: em quadros são recusados por alguns Androids. O segundo modo escreve no quadro vazio.
  const montar = (html, modo) => new Promise(ok => { q?.remove(); chegou = ok; setTimeout(() => ok(false), 15000); q = el('iframe', { title: 'Mapa animado da Bíblia Etíope', allow: 'autoplay' }); if (!modo) q.setAttribute('srcdoc', html); t.append(q); if (modo) { const d = q.contentDocument; d.open(); d.write(html); d.close() } })
  const inteiro = h => h.length > 1e6 && h.includes("vozhq:'pronto'") && /<\/html>\s*$/.test(h)
  const abrir = async () => {
    aviso.replaceChildren('Abrindo o mapa'); quebra = ''; let html = ''
    try {
      const g = await banco.ler('geral', GMAPA).catch(() => null); if (g) html = await g.text().catch(() => '')
      if (!inteiro(html)) { const b = await buscar('mapa.html', v => aviso.textContent = 'Baixando o mapa, só desta vez: ' + v, async b => inteiro(await b.text())); html = await b.text(); await banco.salvar('geral', GMAPA, b).catch(() => {}); for (const k of ['mapaEtiope', 'mapaEtiope2', 'mapaEtiope3', 'mapaEtiope4']) banco.apagar('geral', k).catch(() => {}) }
      if (!t.open) return; aviso.textContent = 'Abrindo o mapa'; for (const modo of [0, 1]) { if (await montar(html, modo)) { aviso.remove(); t.classList.add('aberto'); return } if (!t.open) return }
      throw Error(quebra || 'O aparelho não respondeu.')
    } catch (e) { q?.remove(); q = null; await banco.apagar('geral', GMAPA).catch(() => {}); if (t.open) aviso.replaceChildren('Não consegui abrir o mapa. ' + e.message + ' ', el('button', { class: 'linha', onclick: abrir }, 'Tentar de novo')) }
  }
  return abrir()
}

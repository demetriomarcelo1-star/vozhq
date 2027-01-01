// VozHQ · Leitor: página, câmera, roteiro, legenda karaokê e dublagem contínua.
import { acesa } from './acesa.js'
import { $, el, icone, recado, janela, fechar, op, guardarOp, corDe, baixar, pct } from './util.js'
import * as banco from './banco.js'
import * as T from './texto.js'
import * as DC from './diccao.js'
import * as E from './elenco.js'
import * as D from './diretor.js'
import * as A from './audio.js'
import * as IA from './ia.js'
import { estanteDe } from './estantes.js'
import { ehLivroDaCasa, ehLiteratura, NARRADOR as NARRADOR_LITERATURA, capitulos } from './literatura.js'
import * as CB from './casabiblia.js'
import { falasBiblia, generoDe, lugarBiblia, verbetesDaPagina } from './biblia.js'
import { abrir as abrirArquivo, prosa, paragrafosPdf, completarPagina, sumarioColado, qualTroca, ilegivel } from './arquivos.js'

const VERSAO_ROTEIRO = 9, VERSAO_PROSA = 9 // 9: a frase continua na linha e na página seguinte
let obra = null, doc = null, falas = [], quadros = [], n = 1, i = 0, tocando = false, vez = 0, aoSair = () => {}
export const atual = () => obra
const arte = $('arte'), folha = $('folha'), palco = $('palco'), leitor = $('leitor')

// ───────── dicionários ─────────
let palavras
export function prepararTexto() {
  return palavras ||= Promise.all([fetch('./modelos/palavras.txt').then(r => r.text()), E.carregarMundo(), DC.carregar()]).then(([t]) => { T.carregarPalavras(t); T.registrarNomes([...E.todosNomes(), ...E.LUGARES]); recarregarPronuncias() })
}
export const minhasPronuncias = () => { try { return JSON.parse(localStorage.getItem('vozhq.pron') || '[]') } catch { return [] } }
export function recarregarPronuncias() { const m = minhasPronuncias(); DC.definirMinhas(m); DC.definirCasa(E.PRONUNCIAS); T.definirDiccao(DC.naFala); T.definirPronuncias([...E.PRONUNCIAS, ...DC.compostos(), ...m]) }

// ───────── visão ─────────
let vw, vseq = 0; const vesp = new Map(), CALADO = 150000
const caiu = m => { vw?.terminate(); vw = null; for (const p of [...vesp.values()]) p.no(Error(m)); vesp.clear() }
/** Leitura leve: ligada em Ajustes, ou sozinha quando o aparelho mostra que demora. */
export const leve = () => op.leve ?? localStorage.getItem('vozhq.lento') === '1'
// Se o app cair no meio da leitura de uma página (falta de memória), a marca fica, e a próxima vez usa um núcleo só e a leitura leve.
const marcaVisao = n => n && !document.hidden ? localStorage.setItem('vozhq.lendoagora', '1') : localStorage.removeItem('vozhq.lendoagora')
if (localStorage.getItem('vozhq.lendoagora')) { localStorage.removeItem('vozhq.lendoagora'); if (window.VozNativa) { localStorage.setItem('vozhq.poucamemoria', '1'); localStorage.setItem('vozhq.lento', '1') } }
addEventListener('pagehide', () => marcaVisao(0)); document.addEventListener('visibilitychange', () => marcaVisao(document.hidden ? 0 : vesp.size))
function pedirVisao(c, manga, aviso, soTexto = false) {
  if (!vw) {
    vw = new Worker(new URL('./visao-worker.js', import.meta.url), { type: 'module' })
    vw.onmessage = ({ data: d }) => { const p = vesp.get(d.id); if (!p) return; p.vivo = Date.now(); if (d.aviso) return p.aviso?.(d.aviso); vesp.delete(d.id); d.erro ? p.no(Error(d.erro)) : p.ok(d.r) }
    vw.onerror = e => { e.preventDefault?.(); caiu(e.message || 'Falha no leitor de balões') }
  }
  const im = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height), id = ++vseq, t0 = Date.now()
  return new Promise((ok, no) => {
    const p = { ok, no, aviso, vivo: t0 }; vesp.set(id, p); const v = setInterval(() => { if (Date.now() - p.vivo > CALADO) caiu('O leitor de balões parou de responder') }, 5000), fim = f => x => { clearInterval(v); marcaVisao(vesp.size); f(x) }
    p.ok = fim(r => { if (Date.now() - t0 > 45000) localStorage.setItem('vozhq.lento', '1'); ok(r) }); p.no = fim(no)
    marcaVisao(1)
    vw.postMessage({ id, pixels: im.data.buffer, width: im.width, height: im.height, manga, soTexto, pistas: localStorage.getItem('vozhq.poucamemoria') ? 1 : 0, leve: leve(), prazo: 15000, fios: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) >> 1)) }, [im.data.buffer])
  })
}

/** Enquanto a página toca, o Bitoca estuda as palavras dela; uma vez por página e por sessão. */
const estudadas = new WeakSet(), estudarPronuncia = (s, o) => { if (!s?.falas || estudadas.has(s)) return; estudadas.add(s); DC.estudar(s.falas, o.id).catch(e => console.warn('dicção', e)) }
/** Produz o roteiro de uma página (guardado para sempre depois da primeira vez). */
const emCurso = new Map(); let filaPag = Promise.resolve()
export function roteiroDe(o, d, p, { refazer = false, aviso, lona } = {}) {
  const k = o.id + ':' + p
  if (emCurso.has(k)) return emCurso.get(k)
  const r = filaPag.then(async () => {
    if (!refazer) { const s = await banco.ler('roteiros', k); if (s && (s.feito === 'texto' ? s.v === VERSAO_PROSA && !s.falas.some(f => sumarioColado(f.texto)) && !qualTroca(s.falas.map(f => f.texto).join(' ')) : (s.v === VERSAO_ROTEIRO || ['revisado', 'ia'].includes(s.feito)) && !(d.tipo === 'texto' && s.falas.some(f => f.ini !== undefined && f.fim > (d.paginas[p - 1][f.bloco]?.s.length ?? 0))))) { prepararTexto().then(() => estudarPronuncia(s, o)); return s } }
    await prepararTexto(); await reaprender(o)
    const s = await criarRoteiro(o, d, p, aviso, lona); s.v = s.feito === 'texto' ? VERSAO_PROSA : VERSAO_ROTEIRO
    await banco.salvar('roteiros', k, s); await salvarObra(o); estudarPronuncia(s, o)
    return s
  })
  filaPag = r.catch(() => {}); emCurso.set(k, r); r.finally(() => emCurso.delete(k)).catch(() => {})
  return r
}
async function criarRoteiro(o, d, p, aviso, lona) {
  o.memoria ||= {}; o.elenco ||= {}
  const extras = Object.keys(o.elenco).filter(x => !/^(?:Voz \d+|Narrador)$/.test(x)); T.registrarNomes(extras)
  let falas = [], quadros = [], feito = ''
  if (d.biblia) { falas = falasBiblia(d.paginas[p - 1]); feito = 'texto' }
  else if (d.tipo === 'texto') { o.memoria.prosa ||= { ult: [] }; falas = sentirProsa(prosa(d.paginas[p - 1], o.memoria.prosa)); feito = 'texto' }
  else {
    const itens = d.texto ? await d.texto(p).catch(() => []) : [], letras = itens.reduce((s, x) => s + x.s.length, 0)
    if (letras > 260 && !ilegivel(itens.map(x => x.s).join(' '))) {
      const viz = async k => { if (k < 1 || k > d.total) return; const t = await d.texto(k).catch(() => []); return t.reduce((s, x) => s + x.s.length, 0) > 260 && !ilegivel(t.map(x => x.s).join(' ')) ? paragrafosPdf(t) : undefined }
      const ps = completarPagina(await viz(p - 1), paragrafosPdf(itens), await viz(p + 1)); o.memoria.prosa ||= { ult: [] }
      falas = prosaNaPagina(ps, o)
      return { falas, quadros: [], feito: 'texto' }
    }
    if (!lona) { lona = document.createElement('canvas'); await d.pintar(p, lona) }
    let aoLado, espia // a IA demorou 8 segundos: o leitor do aparelho já vai lendo, e assume na hora se ela falhar
    if (IA.dirige() && !IA.descansando() && navigator.onLine) try {
      aviso?.('A IA está lendo a página')
      espia = setTimeout(() => { aoLado = pedirVisao(lona, o.manga, null); aoLado.catch(() => {}) }, 8000)
      const ant = await banco.ler('roteiros', o.id + ':' + (p - 1))
      falas = await IA.analisar(lona, { titulo: o.titulo + (o.serie ? ' (' + o.serie + ')' : ''), manga: o.manga, conhecidos: extras.slice(-40), emocoes: Object.keys(D.EMOCOES), antes: ant?.falas?.slice(-3).map(f => f.quem + ': ' + f.texto).join(' | ') })
      D.conferirIA(falas); quadros = [...new Map(falas.map(f => [String(f.quadro), f.quadro])).values()]; feito = 'ia'
    } catch (e) { console.warn(e); recado(e.message + '. O leitor do aparelho assumiu.') } finally { clearTimeout(espia) }
    if (!feito) {
      if (aoLado) aviso?.('Terminando de ler a página'); const r = await (aoLado || pedirVisao(lona, o.manga, aviso)); quadros = r.quadros
      if (r.prosa) { const ps = paragrafosPdf(r.prosa.map(l => ({ ...l, s: T.limparProsa(l.s, l.conf) }))); for (const x of ps) { const t = x.s.replace(/[^\p{L}]/gu, ''); if (!r.lista && t.length > 40 && t.replace(/\p{Lu}/gu, '').length < t.length * .15) x.s = T.limparOCR(x.s, .98) } // texto todo em maiúsculas
        o.memoria.prosa ||= { ult: [] }; return { falas: prosaNaPagina(ps, o).map(f => (garantirPapel(o, f), f)), quadros: [], feito: 'texto' } }
      if (T.paginaGotica(r.baloes.map(b => b.cru))) for (const b of r.baloes) b.texto = b.cru
      const hs = r.baloes.map(b => b.altura).sort((a, b) => a - b), hm = hs[hs.length >> 1] || .01, graf = new Map(o.grafia || [])
      T.prepararPagina(r.baloes.map(b => b.texto))
      falas = r.baloes.map(b => {
        let texto = T.limparOCR(b.texto, b.conf); if (graf.size) texto = texto.replace(/[\p{L}\d]+/gu, w => graf.get(w.toLowerCase()) || w)
        const lc = b.linhasCaixa || [], tam = b.altura / hm, soTitulo = tam > 1.9 && b.caixa[1] < .42 && texto.length > 5 && texto.length < 90
        return { texto, conf: b.conf, caixa: b.forma.caixa && b.forma.tipo !== 'solto' ? b.forma.caixa : b.caixa, texto0: b.caixa, linhas: lc, quadro: b.quadro, noQuadro: r.quadros.length > 1 && b.forma.sat !== undefined && b.dentro, tipo: soTitulo ? 'titulo' : b.forma.tipo, sat: b.forma.sat, claro: b.forma.claro, rabicho: b.forma.rabicho, visual: b.visual, foco: b.foco, rosto: b.rosto, lado: b.lado, tracinhos: b.tracinhos, tamanho: tam }
      }).filter(f => !T.ehLixo(f.texto, f.conf) && !(f.tamanho > 2.2 && f.tipo === 'solto' && f.texto.length < 14)) // onomatopeias desenhadas
      if (falas.reduce((s, f) => s + f.texto.length, 0) < 500 && !falas.some(f => ['balao', 'nuvem', 'grito', 'legenda'].includes(f.tipo) && f.texto.split(' ').length > 3)) falas = falas.filter(f => f.conf > .9 && (f.texto.match(/[\p{L}]{3,}/gu) || []).length > 1 && (f.texto.match(/\p{L}+/gu) || []).every(w => T.conhecida(w))) // capas: só título legível
      T.juntarPartidas(falas); D.atribuir(falas, o.memoria, extras, o.titulo + ' ' + (o.serie || ''), p); for (const f of falas) { if (f.rosto?.e && f.rosto.vazio < .5) f.traco = f.rosto.e; delete f.rosto; delete f.visto; delete f.fora; delete f.tracinhos }
      for (const [de, para] of o.memoria.fusoes || []) if (o.elenco[de]) await trocarNome(de, para, o); o.memoria.fusoes = []; feito = 'ocr'; T.registrarNomes(falas.map(f => f.quem).filter(q => !/^(Voz \d+|Narrador)$/.test(q)))
      for (const f of falas) f.texto = T.nomear(f.texto)
      if (falas.length > 4 && falas.filter(f => f.tipo === 'solto').length > falas.length * .8 && falas.reduce((s, f) => s + f.texto.length, 0) > 900) for (const f of falas) if (f.certeza < .8) { f.quem = 'Narrador'; f.certeza = .7 } // página de prosa digitalizada
    }
  }
  for (const f of falas) garantirPapel(o, f)
  for (const q of new Set(falas.map(f => f.quem))) reescalar(o, q)
  if (lona) for (const f of falas) if (f.foco || f.ia) retratar(o, f, lona)
  return { falas, quadros, feito }
}
const junta = bs => bs.length ? [Math.min(...bs.map(b => b[0])), Math.min(...bs.map(b => b[1])), Math.max(...bs.map(b => b[2])), Math.max(...bs.map(b => b[3]))] : [0, 0, 1, .1]
/** Parágrafos com posição na página → falas do narrador e dos diálogos, com as linhas certas para o marca-texto. */
function prosaNaPagina(ps, o) { return sentirProsa(prosa(ps.map(x => ({ t: x.grande ? 'h' : 'p', s: x.s })), o.memoria.prosa)).map(f => { const b = ps[f.bloco], tot = b.linhas.reduce((s, l) => s + l[4], 0); let c = 0; const ls = b.linhas.filter(l => { const a = c / tot * b.s.length; c += l[4]; return a < f.fim && c / tot * b.s.length > f.ini }).map(l => ({ caixa: l.slice(0, 4), n: l[4] })); const cx = junta(ls.map(l => l.caixa)); return { ...f, caixa: cx, linhas: ls, quadro: b.col === undefined ? [0, Math.max(0, cx[1] - .12), 1, Math.min(1, cx[3] + .12)] : [Math.max(0, cx[0] - .025), Math.max(0, cx[1] - .012), Math.min(1, cx[2] + .025), Math.min(1, cx[3] + .012)], livro: true } }) }
function sentirProsa(fs) { let ant = null; for (const f of fs) { if (!f.emocaoFixa) Object.assign(f, (({ emocao, forca }) => ({ emocao, forca }))(D.sentir(f.texto, { narrador: f.quem === 'Narrador', anterior: ant?.quem === f.quem ? ant : null }))); f.certeza = /^Voz /.test(f.quem) ? .3 : .85; if (f.quem !== 'Narrador') ant = f } return fs }

/** Só o texto da página, sem mexer no elenco (créditos e sumário). */
export const consertarAcentos = async s => { await prepararTexto(); return T.consertarAcentos(s) }
export async function textoDaPagina(d, p, giro = 0) { if (d.texto && !giro) { const t = (await d.texto(p)).map(x => x.s).join(' '); if (t.length > 80) return t } const c = document.createElement('canvas'); await d.pintar(p, c); if (giro) { const k = document.createElement('canvas'), h = Math.round(c.height * .55); k.width = c.width; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.translate(c.width / 2, h / 2); g.rotate(giro * Math.PI / 180); g.drawImage(c, -c.width / 2, -h / 2 - c.height * .02); return (await pedirVisao(k, false, null, true)).baloes.map(b => b.texto.replace(/\s+/g, ' ')).join(' \n ') } return (await pedirVisao(c, false, null, true)).baloes.map(b => b.texto.replace(/\s+/g, ' ')).join(' \n ') }
/** Livro e documento: um narrador só, do começo ao fim, em tom natural. Vale também para páginas já lidas. */
export const umNarrador = o => !!o?.biblia || leituraDe(o) === 'doc' || leituraDe(o) === 'livro' && op.umNarrador !== false
const daObra = (fs, o) => umNarrador(o) ? fs.map(f => ({ ...f, quem: 'Narrador', emocao: f.travado ? f.emocao : 'Natural', forca: f.travado ? f.forca : .5, certeza: 1 })) : fs
const literario = o => ehLiteratura(o) && leituraDe(o) === 'livro'
const chaveNarrador = o => o?.biblia ? 'vozhq.narradorBiblia' : literario(o) ? 'vozhq.narradorLiteratura' : ({ livro: 'vozhq.narradorLivro', doc: 'vozhq.narradorDoc' })[leituraDe(o)] || 'vozhq.narrador'
const NARRADOR_BIBLIA = 'seu_nilo' // escolha do dono do app, um pouco mais viva que o natural dele
const NARRADOR_LIVRO = 'helena' // de dez vozes, a mais brasileira nas vogais fracas e no L final, sem chiado no S, com 2 palavras trocadas em 273
export function garantirPapel(o, f) {
  if (f.quem === 'Narrador' && umNarrador(o) && o.elenco.Narrador?.livro !== 2) { const de = o.elenco.Narrador, sua = de && !['augusto', 'cecilia'].includes(de.voz) && de.voz !== localStorage.getItem('vozhq.narrador'); return o.elenco.Narrador = { ...(sua ? de : { voz: localStorage.getItem(chaveNarrador(o)) || (o.biblia ? NARRADOR_BIBLIA : literario(o) ? NARRADOR_LITERATURA : NARRADOR_LIVRO), tom: o.biblia ? 1.05 : 1, ritmo: o.biblia ? 1.05 : 1, efeito: null }), livro: 2 } } // a voz que você escolheu à mão fica
  if (f.quem === 'Narrador' && o.biblia && ['helena', 'elias'].includes(o.elenco.Narrador.voz) && !localStorage.getItem('vozhq.narradorBiblia')) { Object.assign(o.elenco.Narrador, { voz: NARRADOR_BIBLIA, tom: 1.05, ritmo: 1.05, efeito: null }) } // Bíblia aberta antes com a voz antiga; a voz escolhida à mão fica
  const p = o.elenco[f.quem]; if (p && !(p.auto && /^Voz \d/.test(f.quem) && ['otavio', 'morgana'].includes(p.voz) && !/divino|monstro/.test(p.auto)) && !(p.auto && E.reconhecer(f.quem)?.novo)) return p
  if (f.quem === 'Narrador') return o.elenco[f.quem] = { voz: localStorage.getItem('vozhq.narrador') || 'augusto', tom: 1, ritmo: 1, efeito: null }
  const usados = new Set(Object.values(o.elenco).map(x => x.voz)), d = D.perfilDe(o.memoria, f.quem) || {}, x = f.perfil || {}
  const perfil = { genero: x.genero || d.genero || f.genero, idade: x.idade || d.idade || f.idade, tipo: x.tipo || d.tipo || f.especie, porte: d.porte }
  return o.elenco[f.quem] = { voz: E.escalar(f.quem, perfil, usados), tom: E.tomDe(f.quem), ritmo: 1, efeito: null, ...(E.reconhecer(f.quem)?.novo ? {} : { auto: assina(perfil) }) }
}
const assina = p => [p.genero || 'm', p.idade || '', p.tipo || '', p.porte || ''].join('/')
/** Com mais páginas lidas, o app conhece melhor cada um: acerta a voz que ele mesmo escolheu, nunca a que você escolheu. */
function reescalar(o, quem) {
  const p = o.elenco[quem], d = D.perfilDe(o.memoria, quem); if (!p?.auto || !d || E.reconhecer(quem)) return
  const a = assina(d); if (a === p.auto || !d.genero && !d.idade && !d.tipo) return
  const troca = (d.genero || 'm') !== p.auto.split('/')[0]; if (troca && !d.certo) return
  p.voz = E.escalar(quem, d, new Set(Object.entries(o.elenco).filter(([k]) => k !== quem).map(([, x]) => x.voz))); p.auto = a
}
/** Obras lidas por versões antigas: esquece os rostos aprendidos com recortes ruins e guarda o que você corrigiu. */
async function reaprender(o) {
  if (o.memoria?.v === 2) return
  const m = o.memoria ||= {}, fixos = new Set()
  if (m.rostos) for (const k of (await banco.chaves('roteiros')).filter(k => k.startsWith(o.id + ':'))) { const s = await banco.ler('roteiros', k); if (s?.feito === 'revisado') for (const f of s.falas) if (f.travado) fixos.add(f.quem) }
  m.rostos = (m.rostos || []).filter(r => fixos.has(r.nome)); m.perfis = {}; m.v = 2
  for (const [k, p] of Object.entries(o.elenco || {})) if (/^Voz \d+$/.test(k) && !fixos.has(k) && (p.tom || 1) === 1 && (p.ritmo || 1) === 1) delete o.elenco[k]; else delete p.foto
  for (const [n, de] of Object.entries({ Thor: 'otavio', Coisa: 'brutus', 'Lady Sif': 'helena', 'Mulher-Hulk': 'helena', 'Mulher-Maravilha': 'helena', Thanos: 'abismo', Hellboy: 'brutus', Conan: 'brutus', Bane: 'brutus', Ulik: 'brutus', Volstagg: 'heitor', 'Rick Jones': 'caio' })) { const p = o.elenco?.[n]; if (p?.voz === de && p.efeito == null) p.voz = E.reconhecer(n).voz }
  if (!Object.keys(o.elenco || {}).some(k => /^Voz \d+$/.test(k))) m.proximo = 1
}
/** Recorta da própria arte o rosto de quem fala. */
function retratar(o, f, c) {
  const p = o.elenco[f.quem]; if (!p || p.foto || f.quem === 'Narrador' || !f.foco) return
  const q = f.quadro, l = Math.max(60, f.lado ? f.lado * c.width : Math.min((q[2] - q[0]) * c.width, (q[3] - q[1]) * c.height) * .42), m = document.createElement('canvas'); m.width = m.height = 144
  const x = Math.min(Math.max(q[0] * c.width, f.foco[0] * c.width - l / 2), q[2] * c.width - l), y = Math.min(Math.max(q[1] * c.height, f.foco[1] * c.height - l / 2), q[3] * c.height - l)
  m.getContext('2d').drawImage(c, x, y, l, l, 0, 0, 144, 144); p.foto = m.toDataURL('image/jpeg', .8)
}
export const salvarObra = o => { if (o.demo) return banco.salvar('geral', 'demo', { pagina: o.pagina, fala: o.fala, visto: o.visto, total: o.total, lido: o.lido, elenco: o.elenco }); const { sumiu, ...c } = o; return banco.salvar('obras', o.id, c) }
async function salvarRoteiro() { await banco.salvar('roteiros', obra.id + ':' + n, { v: VERSAO_ROTEIRO, falas, quadros, feito: 'revisado' }) }

// ───────── abrir ─────────
/** Livro aberto antes de as linhas serem juntadas: as páginas mudaram de tamanho, então procura o mesmo trecho. */
function acharLugar(o, d) {
  if (o.juntado) return; o.juntado = true; if ((o.pagina || 1) < 2 || !o.total || o.total !== d.linhas.length || d.linhas.length === d.total) return
  o.classe ||= o.total >= 60 ? 'livro' : 'doc'
  const letras = bl => bl.reduce((s, b) => s + b.s.replace(/[^\p{L}\d]/gu, '').length, 0), alvo = d.linhas.slice(0, o.pagina - 1).reduce((s, x) => s + letras(x), 0); let c = 0, p = 1
  for (const x of d.paginas) { const k = letras(x); if (c + k > alvo) break; c += k; p++ } o.pagina = Math.min(p, d.total); o.fala = 0
}
let falhou = ''
/** Por que a última história não abriu. */
export const motivo = () => falhou
export const semAbrir = m => { falhou = m }
export async function abrir(o, arquivo, sair) {
  falhou = ''
  aoSair = sair; obra = o; ditas = []; ditaF = null; document.body.classList.add('lendo'); leitor.hidden = false; $('estante').hidden = true
  $('obraTitulo').textContent = o.titulo; folha.hidden = true; $('prosa').hidden = true; situar('Abrindo'); esperar('Abrindo a obra'); falas = []; desenharRoteiro(); $('legenda').hidden = true; leitor.classList.remove('limpo')
  A.ligar(); A.aquecer().catch(e => console.warn('voz', e)); prepararTexto()
  try {
    const f = await arquivo(s => obra === o && esperar(s)); if (obra !== o) return; esperar('Abrindo a obra'); const d = await abrirArquivo(f); if (obra !== o) return d.fechar?.(); doc = d; if (d.biblia) o.biblia = true; $('bSumario').hidden = !d.sumario && !(ehLivroDaCasa(o) && capitulos(d.paginas).length > 1); $('bDicionario').hidden = !d.verbetes?.length; leitor.classList.toggle('biblia', !!d.biblia); if (d.biblia) await CB.comecar(d, o); if (doc.tipo === 'texto') acharLugar(o, doc); o.total = doc.total; o.visto = Date.now()
    $('pagina').max = doc.total; const ehTexto = doc.tipo === 'texto'; folha.hidden = ehTexto; $('prosa').hidden = !ehTexto; $('modo').hidden = ehTexto
    await irPagina(Math.min(o.pagina || 1, doc.total), o.fala || 0)
  } catch (e) { console.error(e); if (obra !== o) return; esperar(); falhou = e.message || String(e); recado('Não consegui abrir: ' + falhou, 6000); await sairLeitor() }
}
export async function sairLeitor() {
  parar(); vez++; A.tocarTrilha(null); if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  if (obra) await salvarObra(obra).catch(() => {}); const d = doc; doc = null; obra = null; CB.acabar(); $('marcarVerso').hidden = true; leitor.hidden = true; $('estante').hidden = false; document.body.classList.remove('lendo'); esperar(); fechar(); aoSair(); d?.fechar?.(); soltarGravuras(); $('prosa').replaceChildren()
}
const situar = s => $('situacao').textContent = s
let relogio
/** Aviso no meio da página. Depois de 5 segundos conta o tempo, para ficar claro que está andando. */
function esperar(s) {
  const e = $('espera'); if (!s) { clearInterval(relogio); relogio = 0; e.hidden = true; return }
  const novo = e.hidden; e.hidden = false; e.dataset.t = s; if (novo) e.dataset.ini = Date.now()
  const ver = () => { const k = (Date.now() - e.dataset.ini) / 1000 | 0; e.lastElementChild.textContent = e.dataset.t + (k > 4 ? ` (${k} s)` : '') }; ver(); if (!relogio) relogio = setInterval(ver, 1000)
}

const lona2 = document.createElement('canvas'); let naLona = 0
async function pintar(p) { if (naLona === obra.id + p) { arte.width = lona2.width; arte.height = lona2.height; arte.getContext('2d').drawImage(lona2, 0, 0) } else await doc.pintar(p, arte, alvo()) }
const alvo = () => leve() ? 1200 : 1500 // menos memória e menos contas no aparelho lento

/** Livro, capítulo e gênero da página aberta. */
const ondeNaBiblia = () => { const { livro, cap } = lugarBiblia(doc.sumario, n); return [cap ? cap.nome : livro?.nome, falas.length && innerWidth > 700 ? generoDe(falas.find(f => f.genero !== 'titulo')?.genero).rot : ''].filter(Boolean).join(' · ') }
export async function irPagina(p, fala = 0, continuar = false) {
  if (!doc) return; p = Math.max(1, Math.min(doc.total, p)); const eu = ++vez; A.parar(); marcarTocar(continuar)
  if (doc.biblia) CB.passou(n, p); n = p; i = 0; falas = []; quadros = []; obra.pagina = p; obra.fala = 0; $('pagina').value = p; $('numPagina').textContent = p + ' de ' + doc.total; $('legenda').hidden = true; $('holofote').hidden = true; $('marcas').replaceChildren(); desenharRoteiro()
  try {
    if (doc.tipo === 'texto') desenharProsa(); else { await pintar(p); if (eu !== vez) return; enquadrarPagina(true); ambientar() }
    if (await banco.ler('roteiros', obra.id + ':' + p) === undefined && doc.tipo !== 'texto') esperar('Lendo os balões')
    const r = await roteiroDe(obra, doc, p, { aviso: s => eu === vez && !$('espera').hidden && esperar(s), lona: doc.tipo === 'texto' ? null : copiar(arte) })
    if (eu !== vez) return
    esperar(); falas = daObra(r.falas, obra); quadros = r.quadros || []; desenharRoteiro()
    if (doc.biblia) { situar(ondeNaBiblia()); CB.pintarMarcas(p); try { navigator.mediaSession.metadata = new MediaMetadata({ title: String(ondeNaBiblia()), artist: obra.titulo }) } catch {} }
    else situar(falas.length ? `${falas.length} ${falas.length === 1 ? 'fala' : 'falas'} · ${(n => n + (n === 1 ? ' voz' : ' vozes'))(new Set(falas.map(f => f.quem)).size)}${r.feito === 'ia' ? ' · dirigido por IA' : ''}` : 'Página sem falas')
    if (falas.length) mostrar(Math.min(fala < 0 ? falas.length - 1 : fala, falas.length - 1), !continuar)
    if (continuar) rodar(); else if (falas.length) adiantar(i, 1)
    adiantarPagina(p + 1, eu)
  } catch (e) { if (eu !== vez) return; console.error(e); esperar(); marcarTocar(false); situar('Não consegui ler esta página'); recado('Falha ao ler a página: ' + (e.message || e)) }
}
function copiar(c) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0); return k }
async function adiantarPagina(p, eu) {
  if (p > doc.total) return
  try {
    const o = obra, d = doc; let c = null
    if (d.tipo !== 'texto') { naLona = 0; await d.pintar(p, lona2, alvo()); if (eu !== vez) return; naLona = o.id + p; c = copiar(lona2) }
    for (let k = 0; tocando && k < 40 && $('tocar').classList.contains('pensa'); k++) await dormir(500) // primeiro a voz de agora, depois a página seguinte
    if (eu !== vez) return
    const r = await roteiroDe(o, d, p, { lona: c }); if (eu === vez && r.falas[0]) { const fs = daObra(r.falas, o); prox = { p, falas: fs }; if (falas.length - i < 3) for (const f of fs.slice(0, 2)) gravarAntes(f) }
  } catch (e) { console.warn('adiantar', e) }
}
let prox = null

// ───────── câmera ─────────
let cam = { x: 0, y: 0, k: 1 }, livre = false
function aplicar() { folha.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})` }
function area() { const r = palco.getBoundingClientRect(), limpo = leitor.classList.contains('limpo'), leg = $('legenda').hidden ? 0 : $('legenda').offsetHeight + 16, topo = limpo ? 14 : 66, base = (limpo ? 22 + $('fixos').offsetHeight : Math.max(118, $('comandos').offsetHeight + $('trilho').offsetHeight + 16)) + leg; return { w: r.width, h: Math.max(140, r.height - topo - base), topo } }
function focar(b, folga = .03, direto = false, max = 3.2) {
  const { w, h, topo } = area(), W = arte.width, H = arte.height, x = b[0] * W, y = b[1] * H, bw = (b[2] - b[0]) * W, bh = (b[3] - b[1]) * H, m = Math.min(w, h) * folga
  const k = Math.min((w - 2 * m) / bw, (h - 2 * m) / bh, max * Math.min(w / W, h / H) * 2.2, 2.4)
  palco.classList.toggle('direto', direto); cam = { k, x: w / 2 - (x + bw / 2) * k, y: topo + h / 2 - (y + bh / 2) * k }; aplicar(); if (direto) requestAnimationFrame(() => requestAnimationFrame(() => palco.classList.remove('direto')))
}
function enquadrarPagina(direto) { livre = false; if (op.modo === 'pagina' && innerWidth > innerHeight * .8 && arte.height > arte.width) return focar([0, 0, 1, Math.min(1, arte.width / arte.height * 1.1)], .01, direto); focar([0, 0, 1, 1], .01, direto) }
function seguir(f) {
  if (!f?.quadro || livre && !tocando) return; livre = false
  const q = f.quadro, b = f.caixa || q
  if (op.modo === 'quadro' && !f.livro) { const u = junta([q, b]); focar(u, .035) }
  else { const { w, h } = area(), alt = Math.min(1, (h / (w / arte.width)) / arte.height); if (alt > .97 || arte.width > arte.height) return focar([0, 0, 1, 1], .01); const larg = w > h ? Math.max(alt, .5) : alt, c = (Math.min(q[1], b[1]) + Math.max(q[3], b[3])) / 2, y0 = Math.max(0, Math.min(1 - larg, c - larg / 2)); focar([0, y0, 1, y0 + larg], .01) }
}
function ambientar() { try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(arte, 0, 0, 1, 1); const [r, v, b] = g.getImageData(0, 0, 1, 1).data; leitor.style.setProperty('--ambiente', `rgb(${r * .34 | 0},${v * .29 | 0},${b * .3 | 0})`) } catch {} }

// ───────── fala atual ─────────
function mostrar(j, mover = true) {
  i = j; const f = falas[j]; if (!f) return; obra.fala = j
  const cor = corDe(f.quem), p = garantirPapel(obra, f), leg = $('legenda'); leg.hidden = false; leitor.style.setProperty('--cor', cor)
  $('nomeFala').textContent = f.quem; $('nomeFala').classList.toggle('duvida', f.certeza < .5)
  const fv = vestir(f); $('emoFala').textContent = fv.emocao === 'Natural' ? 'Natural' : fv.emocao + (fv.forca > .8 ? ' forte' : '')
  const r = $('rosto'); r.classList.toggle('foto', !!p.foto); if (p.foto) { const im = new Image(); im.onload = () => { const g = r.querySelector('canvas').getContext('2d'); g.drawImage(im, 0, 0, 144, 144) }; im.src = p.foto }
  $('textoFala').replaceChildren(...f.texto.split(/\s+/).filter(Boolean).flatMap((w, k) => [k ? ' ' : '', el('s', {}, w)])); $('textoFala').scrollTop = 0
  document.querySelectorAll('.item.on').forEach(x => x.classList.remove('on')); const it = $('falas').children[j]; if (it) { it.classList.add('on'); const c = $('falas'); if (!$('roteiro').hidden) c.scrollTo({ top: it.offsetTop - c.offsetTop - c.clientHeight * .3, behavior: 'smooth' }) }
  if (doc.biblia) CB.botaoMarca()
  if (doc.tipo === 'texto') { $('prosa').querySelectorAll('.on').forEach(x => { x.classList.remove('on'); x.textContent = x.textContent }); const s = $('prosa').querySelector(`[data-f="${j}"]`); if (s) { s.classList.add('on'); if (mover || tocando) rolarProsa(s) } return }
  const h = $('holofote'), q = junta([f.quadro, f.caixa]); h.hidden = false; h.style.setProperty('--escuro', op.escuro); Object.assign(h.style, { left: q[0] * 100 + '%', top: q[1] * 100 + '%', width: (q[2] - q[0]) * 100 + '%', height: (q[3] - q[1]) * 100 + '%' })
  $('marcas').replaceChildren(...(f.tipo === 'solto' || f.tipo === 'titulo' || f.claro < 120 ? [] : linhasDe(f)).map(l => { const m = el('i'); poe(m, l.caixa); return m }))
  if (mover || tocando) seguir(f)
}
const poe = (m, b) => Object.assign(m.style, { left: b[0] * 100 + '%', top: b[1] * 100 + '%', width: (b[2] - b[0]) * 100 + '%', height: (b[3] - b[1]) * 100 + '%' })
const linhasDe = f => f.linhas?.length ? f.linhas : f.texto0 ? [{ caixa: f.texto0, n: 1 }] : []
function rolarProsa(s) { const p = $('prosa'), y = s.offsetTop - p.clientHeight * .3; if (y < p.scrollTop - 10 || s.offsetTop + s.offsetHeight > p.scrollTop + p.clientHeight * .58) p.scrollTo({ top: y, behavior: 'smooth' }) }
// últimas palavras ditas, para o botão "Falou errado"
let ditas = [], numDitas = 0, ditaF = null, ditaK = -1
function anotarDita(f, k) { if (f !== ditaF || k < ditaK) { ditaF = f; ditaK = -1 } const ws = f.texto.split(/\s+/).filter(Boolean); while (ditaK < k) { const w = ws[++ditaK]; if (w) { ditas.push(w); numDitas++ } } if (ditas.length > 14) ditas = ditas.slice(-14) }
export function falouErrado() {
  if (!ditas.length || !ditaF) return recado('Toque aqui logo depois de ouvir a palavra errada')
  DC.marcar({ ps: [...ditas], num: numDitas, obra: obra.titulo, pag: n, voz: garantirPapel(obra, ditaF).voz, leitura: leituraDe(obra) }); recado(`Marcado: “…${ditas.slice(-4).join(' ')}”. Está no Dicionário, para corrigir depois.`, 4500)
}
function palavra(f, k) {
  anotarDita(f, k)
  const ss = $('textoFala').children; for (const s of $('textoFala').querySelectorAll('.agora')) s.className = 'foi'; const s = ss[k]; if (s) { s.className = 'agora'; const t = $('textoFala'); if (s.offsetTop - t.offsetTop > t.scrollTop + t.clientHeight - 34) t.scrollTop = s.offsetTop - t.offsetTop - 30 }
  const ws = f.texto.split(/\s+/).filter(Boolean)
  if (doc.tipo === 'texto') { const a = $('prosa').querySelector('.on'); if (a) { const vao = f.texto.trim().split(/\S+/).slice(1); a.replaceChildren(ws.slice(0, k).map((w, i) => w + vao[i]).join(''), el('mark', {}, ws[k]), ws.slice(k + 1).map((w, i) => vao[k + i] + w).join('')); rolarProsa(a.querySelector('mark')) } return }
  const ls = linhasDe(f); if (!ls.length || !f.linhas?.length) return
  const tot = ls.reduce((s, l) => s + l.n, 0), car = ws.join(' ').length, a = ws.slice(0, k).join(' ').length + (k ? 1 : 0), ini = a / car * tot, fim = (a + ws[k].length) / car * tot; let c = 0, m = $('marcas').querySelector('.agora'); if (!m) $('marcas').append(m = el('i', { class: 'agora' }))
  const meio = (ini + fim) / 2; for (const l of ls) { if (meio <= c + l.n || l === ls.at(-1)) { const b = l.caixa, w = b[2] - b[0], x0 = Math.max(0, (ini - c) / l.n), x1 = Math.min(1, (fim - c) / l.n); poe(m, [b[0] + w * x0, b[1], b[0] + w * Math.max(x1, x0 + .06), b[3]]); break } c += l.n }
}

// ───────── dublagem ─────────
/** Jeito aprendido: "Voz 3" vale só nesta obra; personagem com nome e narrador valem em todas. */
export const jeitos = () => { try { return JSON.parse(localStorage.getItem('vozhq.jeitos') || '{}') } catch { return {} } }
const jeitoDe = q => /^Voz \d+$/.test(q) ? obra.memoria?.jeitos?.[q] : jeitos()[q]
const genio = q => jeitoDe(q)?.genio ?? E.genioDe(q)
const vestir = f => D.comJeito(f, jeitoDe(f.quem), f.quem === 'Narrador' ? null : E.GENIOS[genio(f.quem)])
function darGenio(q, g) { if (/^Voz \d+$/.test(q)) ((obra.memoria.jeitos ||= {})[q] ||= {}).genio = g; else { const t = jeitos(); (t[q] ||= {}).genio = g; t[q].em = Date.now(); localStorage.setItem('vozhq.jeitos', JSON.stringify(t)) } }
function ensinarJeito(q, licao) {
  if (/^Voz \d+$/.test(q)) { const m = obra.memoria.jeitos ||= {}; D.aprenderJeito(m[q] ||= {}, licao) }
  else { const t = jeitos(); D.aprenderJeito(t[q] ||= {}, licao); t[q].em = Date.now(); localStorage.setItem('vozhq.jeitos', JSON.stringify(t)) }
}
/** Como esta obra é lida, conforme a estante: HQ é dublada, livro é narrado, documento é lido em tom neutro. O Bitoca tem o jeito dele, em bitoca.js. */
export const leituraDe = o => !o || o.demo ? 'hq' : estanteDe(o)
/** Literatura e Tribunal: a voz ganha mais expressão e, em aparelho rápido, o acabamento máximo (12 passos: nenhuma palavra trocada em 122). */
let fino = false
export const modoLiteratura = () => { const k = A.estado.custo; fino = !!k && k < (fino ? .4 : .2); return { ...op, leitura: 'livro', capricho: true, atuacao: Math.min(op.atuacao, .95), ...(fino ? { passos: 12 } : {}) } }
const modoDaObra = () => { if (doc?.biblia) return { ...op, leitura: 'biblia', capricho: true, atuacao: 0, ritmo: op.ritmo * .96 }; if (literario(obra) && umNarrador(obra)) return modoLiteratura(); const leitura = leituraDe(obra); return leitura === 'hq' ? { ...op, leitura } : leitura === 'doc' ? { ...op, leitura, capricho: true, atuacao: 0, ritmo: op.ritmo * .97 } : { ...op, leitura, capricho: true, atuacao: umNarrador(obra) ? Math.min(op.atuacao, .6) : op.atuacao } }
const prepara = f => A.preparar(vestir(f), garantirPapel(obra, f), modoDaObra())
const sistema = f => { const p = garantirPapel(obra, f); return p.voz.startsWith('sys:') ? p.voz.slice(4) : '' }
function gravarAntes(f, pr = 2) { if (sistema(f)) return; const p = prepara(f); if (p.partes.length) p.gravar(0, pr).catch(() => {}) }
function adiantar(j, q = 3) { falas.slice(j, j + q).forEach((f, k) => gravarAntes(f, 2 + k)); if (j + q > falas.length && prox?.p === n + 1) for (const f of prox.falas.slice(0, j + q - falas.length)) gravarAntes(f, 5) }
function marcarTocar(t) { tocando = t; acesa('leitura', t); if (navigator.mediaSession) navigator.mediaSession.playbackState = t ? 'playing' : 'paused'; $('tocar').querySelector('use').setAttribute('href', t ? '#i-pausa' : '#i-play'); $('tocar').setAttribute('aria-label', t ? 'Pausar' : 'Dublar'); if (!t) { $('tocar').classList.remove('pensa'); leitor.classList.remove('limpo'); leitor.style.setProperty('--nivel', 0) } else ocultarDepois() }
// No WebView do Android não existe speechSynthesis: sempre por window, senão pausar, parar e sair quebram.
export function parar() { vez++; if (falas.length) esperar(); A.parar(); window.speechSynthesis?.cancel(); marcarTocar(false); A.tocarTrilha(null) }
const dormir = ms => new Promise(r => setTimeout(r, ms))
let falhas = 0, reserva = false, noFim = async () => false
/** O Bitoca continua a fila de leitura quando a história acaba. */
export const aoTerminar = f => { noFim = f }
export async function rodar() {
  if (!doc) return; const eu = ++vez; A.ligar(); marcarTocar(true)
  if (!falas.length) { const r = roteiroDe(obra, doc, n, { lona: doc.tipo === 'texto' ? null : copiar(arte) }); falas = daObra((await r.catch(() => ({ falas: [] }))).falas, obra); if (eu !== vez) return; desenharRoteiro() }
  if (doc.biblia && !i) { // livro novo: a abertura com cena e resumo vem antes, e o texto curto da página não é repetido
    esperar(); const r = await CB.aberturaNaLeitura(n); if (eu !== vez) return; if (r === false) return parar(); if (r) { const k = falas.findIndex((f, j) => j && f.genero !== 'intro'); if (k > 0) i = k; else if (falas.every((f, j) => !j || f.genero === 'intro')) i = falas.length }
  }
  for (; i < falas.length; i++) {
    const f = falas[i]; mostrar(i)
    if (!f.texto.trim()) continue
    try { await dizer(f, eu); falhas = 0 } catch (e) { if (eu !== vez) return; console.error(e); if (++falhas > 2) { parar(); recado('O motor de voz falhou: ' + e.message, 6000); return } }
    if (eu !== vez) return
  }
  if (!falas.length) await dormir(900); if (eu !== vez) return
  if (n < doc.total && op.continuo) irPagina(n + 1, 0, true); else { i = Math.max(0, falas.length - 1); parar(); if (n >= doc.total) { obra.lido = true; await salvarObra(obra); recado('Fim da história. Bravo!'); if (eu + 1 === vez) noFim().catch(e => recado(e.message)) } }
}
async function dizer(f, eu) {
  const nomeSis = sistema(f), pr = prepara(f); if (!pr.partes.length) return
  if (op.trilha) A.tocarTrilha(A.climaDe(f.quem === 'Narrador' && f.emocao === 'Natural' ? '' : f.emocao), op.trilha * .5)
  if (nomeSis) await dizerSistema(f, pr, nomeSis)
  else {
    $('tocar').classList.add('pensa'); const demora = setTimeout(() => eu === vez && esperar(A.estado.vozPronta ? 'Gravando a voz' : 'Preparando as vozes'), 3000), passou = () => { clearTimeout(demora); if (eu === vez) esperar() }; A.esfriar(); const g = pr.gravar(0, 0); setTimeout(() => { if (pr.partes[1]) pr.gravar(1, 1).catch(() => {}); adiantar(i + 1) }, 0)
    try { await g; passou() } catch (e) { passou(); // a história não para: a voz do aparelho assume até o estúdio voltar
      if (eu !== vez) return; const v = vozesSistema(); if (!v.length) throw e; $('tocar').classList.remove('pensa'); if (!reserva) recado('O estúdio de vozes não abriu. A voz do aparelho assume por enquanto.', 7000); reserva = true
      return dizerSistema(f, pr, v.find(x => x.localService)?.name || v[0].name)
    }
    reserva = false; if (eu !== vez) return; $('tocar').classList.remove('pensa')
    const c = f.caixa ? ((f.caixa[0] + f.caixa[2]) / 2 - .5) : 0
    if (!await A.dublar(pr, f, { pan: f.quem === 'Narrador' ? 0 : c * .9, aoPalavra: k => eu === vez && palavra(f, k), aoNivel: v => leitor.style.setProperty('--nivel', v.toFixed(2)) })) return
  }
  if (eu !== vez) return
  const g = falas[i + 1]; await dormir(pr.receita.pausa * (g && g.quem !== f.quem ? 1 : .8) * (g && leituraDe(obra) === 'hq' && String(g.quadro) !== String(f.quadro) ? 1.35 : 1))
}
function dizerSistema(f, pr, nome) {
  return new Promise((ok, no) => { const u = new SpeechSynthesisUtterance(T.paraFala(f.texto, leituraDe(obra))), v = speechSynthesis.getVoices().find(v => v.name === nome); if (!v) return no(Error('Voz do sistema indisponível')); u.voice = v; u.lang = v.lang; u.rate = pr.receita.ritmo; u.pitch = Math.min(1.5, pr.receita.tom); u.volume = Math.min(1, pr.receita.volume * .85 * (op.volume ?? 1)); const tot = f.texto.split(/\s+/).length; let k = 0; u.onboundary = e => { if (e.name === 'word') palavra(f, Math.min(tot - 1, k++)) }; u.onend = ok; u.onerror = e => /interrupted|canceled/.test(e.error) ? ok() : no(Error(e.error)); speechSynthesis.speak(u) })
}
export const vozesSistema = () => (window.speechSynthesis?.getVoices?.() || []).filter(v => /^pt[-_]BR/i.test(v.lang))
let td; function ocultarDepois() { clearTimeout(td); td = setTimeout(() => { if (tocando && $('roteiro').hidden && !$('janela').open) { leitor.classList.add('limpo'); if (!livre && falas[i]?.quadro) seguir(falas[i]) } }, 3200) }
function acordar() { if (leitor.classList.contains('limpo')) { leitor.classList.remove('limpo'); if (!livre && falas[i]?.quadro) seguir(falas[i]) } if (tocando) ocultarDepois() }
export const alternar = () => tocando ? parar() : rodar()
export function pular(d) {
  const t = tocando; if (i + d < 0) return n > 1 && irPagina(n - 1, -1, t); if (i + d >= falas.length) return n < doc.total && irPagina(n + 1, 0, t)
  vez++; esperar(); A.parar(); window.speechSynthesis?.cancel(); mostrar(i + d); if (t) rodar(); else { A.esfriar(); adiantar(i, 1) }
}
function tocarDe(j) { vez++; esperar(); A.parar(); i = j; mostrar(j); rodar() }

// ───────── roteiro ─────────
function miniatura(o, quem) { const p = o.elenco?.[quem]; return el('span', { class: 'mini', style: p?.foto ? `background-image:url(${p.foto});--cor:${corDe(quem)}` : `--cor:${corDe(quem)}` }, p?.foto ? null : icone(quem === 'Narrador' ? 'mic' : 'elenco')) }
function desenharRoteiro() {
  $('falas').replaceChildren(...falas.map((f, j) => el('div', { class: 'item' + (j === i ? ' on' : '') + (f.certeza < .5 ? ' duvida' : ''), style: '--cor:' + corDe(f.quem), onclick: e => { if (!e.target.closest('button')) tocarDe(j) } },
    miniatura(obra, f.quem), el('div', {}, el('b', {}, f.quem), el('small', {}, vestir(f).emocao), el('p', {}, f.texto)), el('button', { class: 'ic', 'aria-label': 'Editar fala', onclick: () => editar(j) }, icone('lapis')))),
  falas.length || doc?.tipo !== 'imagem' ? '' : el('p', { style: 'padding:10px;color:var(--luz2)' }, 'Nenhuma fala nesta página.'),
  doc ? el('button', { class: 'linha', style: 'margin:12px 10px', onclick: () => novaFala() }, 'Adicionar fala') : '', falas.length ? el('button', { class: 'linha', style: 'margin:0 10px 12px', onclick: exportar }, 'Salvar áudio da página') : '')
  if (falas.length) vestirProsa()
}
function desenharProsa() {
  const p = $('prosa'), bl = doc.paginas[n - 1]; soltarGravuras(); p.replaceChildren(...bl.map((b, j) => b.t === 'img' ? gravura(b) : el(b.t === 'h' ? 'h3' : 'p', { 'data-b': j, 'data-v': b.v, class: b.g || null }, b.s))); p.scrollTop = 0
  leitor.style.setProperty('--ambiente', '#241a15')
}
// gravuras: só as da página aberta ficam na memória
let gravuras = []
const soltarGravuras = () => { for (const u of gravuras) URL.revokeObjectURL(u); gravuras = [] }
function gravura(b) { const im = el('img', { alt: b.leg, decoding: 'async' }), eu = obra, pg = n; doc.imagem(b.img).then(x => { if (obra !== eu || pg !== n) return; const u = URL.createObjectURL(x); gravuras.push(u); im.src = u }).catch(e => { console.warn('gravura', e); im.remove() }); return el('figure', {}, im, el('figcaption', {}, b.leg)) }
function vestirProsa() { if (doc?.tipo !== 'texto') return; doc.paginas[n - 1].forEach((b, j) => { const no = $('prosa').querySelector(`[data-b="${j}"]`), fs = falas.map((f, k) => ({ f, k })).filter(x => x.f.bloco === j); let c = 0; const out = []; for (const { f, k } of fs) { if (f.ini > c) out.push(b.s.slice(c, f.ini)); out.push(el('span', { 'data-f': k, class: f.quem === 'Narrador' ? '' : 'p', style: '--cor:' + corDe(f.quem), onclick: () => tocarDe(k) }, f.texto)); c = f.fim } out.push(b.s.slice(c)); no?.replaceChildren(...out) }) }

async function exportar() {
  parar(); recado('Gravando a página…', 60000)
  try { const blob = await A.exportarWav(falas.filter(f => !sistema(f)).map(f => ({ prep: prepara(f), pan: 0 })), p => situar('Gravando ' + Math.round(p * 100) + '%')); baixar(blob, `${obra.titulo} - página ${n}.wav`.replace(/[\\/:*?"<>|]/g, '')); recado('Áudio da página salvo') } catch (e) { recado('Não consegui gravar: ' + e.message) }
}

// ───────── edição ─────────
/** Ensina como se fala uma palavra desta fala; vale para todas as revistas. */
function pronuncia(texto, f, voltar) {
  const ws = [...new Set(texto.match(/[\p{L}\d][\p{L}\d'’-]+/gu) || [])], raro = w => !T.conhecida(w), esc = el('input', { type: 'text', id: 'prEsc' }), fal = el('input', { type: 'text', id: 'prFal', placeholder: 'Escreva como você fala', autocomplete: 'off' })
  const minhas = () => minhasPronuncias(), acha = w => minhas().find(p => p[0].toLowerCase() === w.toLowerCase())?.[1] || '', fx = el('div', { class: 'fichas' })
  const pega = w => { esc.value = w; fal.value = acha(w); des() }, des = () => fx.replaceChildren(...ws.map(w => el('button', { 'aria-pressed': String(w === esc.value), onclick: () => { pega(w); fal.focus() } }, w))); pega(ws.find(raro) || ws[0] || '')
  const ouvir = () => { const w = fal.value.trim() || esc.value.trim(); if (!w) return; const tmp = { ...obra, elenco: { ...obra.elenco } }, x = { ...f, texto: w, emocao: 'Natural', forca: .5 }; A.ligar(); A.dublar(A.preparar(x, garantirPapel(tmp, x), modoDaObra()), x).catch(e => recado(e.message)) }
  const ensinar = () => { const a = esc.value.trim(), b = fal.value.trim(); if (!a || !b) return recado('Escolha a palavra e escreva como se fala'); localStorage.setItem('vozhq.pron', JSON.stringify([[a, b], ...minhas().filter(p => p[0].toLowerCase() !== a.toLowerCase())])); recarregarPronuncias(); voltar(); recado(`Aprendi: ${a} se fala “${b}”`) }
  janela('Corrigir a pronúncia', el('p', {}, 'Toque na palavra que saiu errada e escreva como ela se fala. Exemplo: Blake, “Bleique”.'), fx, el('label', { htmlFor: 'prEsc' }, 'Palavra'), esc, el('label', { htmlFor: 'prFal' }, 'Como se fala'), fal, el('p', { class: 'fraco' }, 'Vale para todas as revistas. A legenda continua com a grafia certa.'), el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: ensinar }, 'Ensinar'), el('button', { class: 'linha', onclick: ouvir }, 'Ouvir'), el('button', { class: 'linha', onclick: voltar }, 'Voltar')))
}
export function editar(j, nova = false) {
  const f = falas[j]; if (!f) return; const eraTocando = tocando; if (tocando) parar(); mostrar(j)
  const v0 = vestir(f); let quem = f.quem, emo = v0.emocao, forca = v0.forca ?? .6, ritmoF = v0.ritmoF || 1, cantoF = v0.cantoF || 1
  const nomes = [...new Set(['Narrador', ...falas.map(x => x.quem), ...Object.keys(obra.elenco)])]
  const fx = el('div', { class: 'fichas' }), outro = el('input', { type: 'text', placeholder: 'Outro nome. Ex.: Thor', list: 'conhecidos', id: 'novoNome', 'aria-label': 'Outro nome' }), dl = el('datalist', { id: 'conhecidos' })
  const desenha = () => fx.replaceChildren(...nomes.map(x => el('button', { 'aria-pressed': String(x === quem), onclick: () => { quem = x; outro.value = ''; desenha() } }, obra.elenco[x]?.foto ? el('span', { class: 'f', style: `background-image:url(${obra.elenco[x].foto})` }) : el('i', { style: '--c:' + corDe(x) }), x))); desenha()
  outro.oninput = () => { dl.replaceChildren(...E.sugerir(outro.value).map(n => el('option', { value: n }))); if (outro.value.trim()) { quem = outro.value.trim(); desenha() } }
  const ex = el('div', { class: 'fichas' }), des2 = () => ex.replaceChildren(...Object.entries(D.EMOCOES).map(([k, v]) => el('button', { 'aria-pressed': String(k === emo), onclick: () => { emo = k; des2() } }, el('i', { style: '--c:' + v.cor }), k))); des2()
  const txt = el('textarea', { rows: 4, id: 'edTexto' }, f.texto), fr = el('input', { type: 'range', min: .2, max: 1, step: .05, value: forca, id: 'edForca', oninput: e => forca = +e.target.value })
  const vr = el('input', { type: 'range', min: .7, max: 1.4, step: .05, value: ritmoF, id: 'edRitmo', 'aria-label': 'Velocidade', oninput: e => ritmoF = +e.target.value }), en = el('input', { type: 'range', min: .5, max: 1.6, step: .05, value: cantoF, id: 'edCanto', 'aria-label': 'Entonação', oninput: e => cantoF = +e.target.value }), sempre = el('input', { type: 'checkbox', id: 'edSempre' })
  const anon = /^Voz \d+$/.test(f.quem), todas = el('input', { type: 'checkbox', checked: anon, id: 'edTodas' })
  const colher = () => ({ ...f, quem, texto: txt.value.replace(/\s+/g, ' ').trim(), emocao: emo, forca, ritmoF, cantoF, emocaoFixa: true })
  janela(nova ? 'Nova fala' : 'Quem fala, e como?', el('h3', {}, 'Personagem'), fx, el('div', { style: 'margin-top:10px' }, outro, dl), f.quem !== 'Narrador' ? el('label', { class: 'chave' }, `Trocar “${f.quem}” na obra inteira`, todas) : null,
    el('h3', {}, 'Emoção'), ex, el('div', { class: 'regua' }, el('span', {}, 'Intensidade'), fr), el('div', { class: 'regua' }, el('span', {}, 'Velocidade'), vr), el('div', { class: 'regua' }, el('span', {}, 'Entonação'), en), el('label', { class: 'chave' }, 'Este personagem fala sempre assim nesta emoção', sempre), el('label', { htmlFor: 'edTexto' }, 'Texto'), txt,
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: salvarE }, 'Salvar'), el('button', { class: 'linha', onclick: async () => { const x = colher(); const tmp = { ...obra, elenco: { ...obra.elenco } }; A.ligar(); await A.dublar(A.preparar(x, garantirPapel(tmp, x), modoDaObra()), x).catch(e => recado(e.message)) } }, 'Ouvir'), el('button', { class: 'linha', onclick: () => { const antes = [...$('conteudo').childNodes]; pronuncia(txt.value, colher(), () => $('conteudo').replaceChildren(...antes)) } }, 'Corrigir pronúncia'), el('button', { class: 'linha', onclick: async () => { falas.splice(j, 1); await salvarRoteiro(); fechar(); desenharRoteiro(); if (falas.length) mostrar(Math.min(j, falas.length - 1)); else $('legenda').hidden = true } }, 'Excluir')),
    el('p', { class: 'fraco' }, 'O leitor aprende com você: o figurino, a grafia, a emoção, a velocidade e a entonação de cada personagem.'))
  async function salvarE() {
    const x = colher(); if (!x.texto) return recado('Escreva o texto da fala'); const de = f.quem
    aprenderGrafia(f.texto, x.texto); x.certeza = 1; x.travado = true; falas[j] = x
    ensinarJeito(quem, { de: f.emocaoFixa ? null : f.emocao, para: emo, ritmo: ritmoF, canto: cantoF, forca, sempre: sempre.checked })
    if (de !== quem) {
      T.registrarNomes([quem]); if (obra.elenco[de]?.foto && !obra.elenco[quem]?.foto && anon) { garantirPapel(obra, x); obra.elenco[quem].foto = obra.elenco[de].foto } else garantirPapel(obra, x)
      if (todas.checked) { await trocarNome(de, quem); if (f.visual && quem !== 'Narrador') D.aprender(obra.memoria, quem, f.visual, f.traco, true) } else if (f.visual) { obra.memoria.rostos = (obra.memoria.rostos || []).filter(r => !(r.nome === de && r.n < 3)); D.aprender(obra.memoria, quem, f.visual, f.traco, true) }
    } else if (f.visual && quem !== 'Narrador') D.aprender(obra.memoria, quem, f.visual, f.traco, true)
    await salvarRoteiro(); await salvarObra(obra); fechar(); desenharRoteiro(); mostrar(j); recado(de !== quem ? 'Anotado: ' + quem : 'Fala salva'); if (eraTocando) rodar()
  }
}
function aprenderGrafia(a, b) { const x = a.match(/[\p{L}\d]+/gu) || [], y = b.match(/[\p{L}\d]+/gu) || []; if (x.length !== y.length) return; const d = x.map((w, k) => w.toLowerCase() !== y[k].toLowerCase() ? k : -1).filter(k => k >= 0); if (!d.length || d.length > 2) return; const g = new Map(obra.grafia || []); for (const k of d) if (x[k].length > 3) g.set(x[k].toLowerCase(), y[k]); obra.grafia = [...g].slice(-400) }
/** Renomeia ou funde um personagem em todas as páginas já lidas. */
export async function trocarNome(de, para, obra = atual()) {
  D.renomear(obra.memoria, de, para); const pr = obra.memoria.pares || {}; if (pr[de]) { pr[para] ||= pr[de]; delete pr[de] } for (const k in pr) if (pr[k] === de) pr[k] = para
  if (!obra.elenco[para]) { obra.elenco[para] = { ...obra.elenco[de] }; const f = E.reconhecer(para); if (f) { obra.elenco[para].voz = f.voz; obra.elenco[para].efeito = null; delete obra.elenco[para].auto } } else obra.elenco[para].foto ||= obra.elenco[de]?.foto
  delete obra.elenco[de]; if (obra === atual()) for (const f of falas) if (f.quem === de) { f.quem = para; f.certeza = 1 }
  for (const k of (await banco.chaves('roteiros')).filter(k => k.startsWith(obra.id + ':') && k !== atual()?.id + ':' + n)) { const s = await banco.ler('roteiros', k); let m = 0; for (const f of s.falas) if (f.quem === de) { f.quem = para; f.certeza = 1; m = 1 } if (m) await banco.salvar('roteiros', k, s) }
}
function novaFala() { const q = falas[i]?.quadro || [0, 0, 1, 1]; falas.splice(falas.length ? i + 1 : 0, 0, { quem: 'Narrador', texto: 'Nova fala', caixa: q, quadro: q, emocao: 'Natural', forca: .5, certeza: 1, travado: true }); desenharRoteiro(); editar(falas.length > 1 ? i + 1 : 0, true) }

// ───────── elenco ─────────
export function abrirElenco() {
  if (tocando) parar(); const cont = {}; falas.forEach(f => cont[f.quem] = (cont[f.quem] || 0) + 1)
  const lista = Object.entries(obra.elenco).sort((a, b) => (cont[b[0]] || 0) - (cont[a[0]] || 0))
  janela('Elenco desta história', el('p', { class: 'fraco' }, 'Cada personagem ganha um dublador. Toque para trocar.'), lista.length ? lista.map(([nome, p]) => { const nv = p.voz.startsWith('sys:') ? p.voz.slice(4).replace(/ Online.*| - .*/, '') : E.dublador(p.voz).nome
    return el('div', { class: 'papel' }, miniatura(obra, nome), el('div', {}, el('b', {}, nome), el('span', { class: 'fraco' }, 'voz de ' + nv)), el('div', { class: 'bt' }, el('button', { class: 'linha', 'aria-label': 'Ouvir ' + nome, onclick: () => ouvir(nome, p) }, 'Ouvir'), el('button', { class: 'cheio', onclick: () => estudio(nome) }, 'Trocar'))) }) : el('p', {}, 'O elenco aparece assim que a primeira página for lida.'))
}
async function ouvir(nome, p, texto) { const f = falas.find(x => x.quem === nome) || { texto: texto || 'Esta história precisa de coragem. Vamos juntos?', emocao: 'Natural', forca: .6 }; const x = { ...f, quem: nome, texto: f.texto.slice(0, 130) }; A.ligar(); if (p.voz.startsWith('sys:')) return dizerSistema(x, A.preparar(x, { ...p, voz: 'augusto' }, modoDaObra()), p.voz.slice(4)).catch(e => recado(e.message)); if (!A.estado.vozPronta) recado('Aquecendo o estúdio…', 8000); try { await A.dublar(A.preparar(x, p, modoDaObra()), x) } catch (e) { recado(e.message) } }
export async function darVoz(nome, id) { const p = obra.elenco[nome]; p.voz = id; p.efeito = null; delete p.auto; if (nome === 'Narrador') localStorage.setItem(chaveNarrador(obra), id.startsWith('sys:') ? 'augusto' : id); await salvarObra(obra) }
export function estudio(nome) {
  const p = obra.elenco[nome], ef = { '': 'Nenhum', monstro: 'Monstro', abismo: 'Abismo', divino: 'Divino', armadura: 'Armadura', robo: 'Robô', radio: 'Rádio', titan: 'Trovão', rocha: 'Pedra', bruto: 'Brutamontes', velho: 'Voz trêmula', profundo: 'Grave profundo' }
  const sv = vozesSistema()
  const desenhar = () => {
    const card = (id, nm, desc) => el('div', { class: 'voz' + (p.voz === id ? ' on' : '') }, el('button', { class: 'ouvir', 'aria-label': 'Ouvir ' + nm, onclick: () => ouvir(nome, { ...p, voz: id }) }, icone('play')), el('button', { class: 'pega', onclick: async () => { await darVoz(nome, id); desenhar(); ouvir(nome, p) } }, el('b', {}, nm), el('small', {}, desc)))
    const reg = (rot, k, min, max) => { const o = el('output', {}, pct(p[k] || 1) + '×'); return el('div', { class: 'regua' }, el('span', {}, rot), el('input', { type: 'range', min, max, step: .01, value: p[k] || 1, 'aria-label': rot, oninput: e => { p[k] = +e.target.value; o.textContent = pct(p[k]) + '×' }, onchange: () => { salvarObra(obra); ouvir(nome, p) } }), o) }
    const c = $('conteudo'), y = c.scrollTop
    const outros = Object.keys(obra.elenco).filter(x => x !== nome)
    janela('A voz de ' + nome, reg('Altura', 'tom', .8, 1.25), reg('Ritmo', 'ritmo', .75, 1.3),
      nome === 'Narrador' ? null : el('div', { class: 'regua', style: 'grid-template-columns:150px 1fr' }, el('span', {}, 'Personalidade'), el('select', { id: 'genio', 'aria-label': 'Personalidade', onchange: e => { darGenio(nome, e.target.value); salvarObra(obra); desenharRoteiro(); ouvir(nome, p) } }, [['', 'Nenhuma em especial'], ...Object.entries(E.GENIOS).map(([k, g]) => [k, `${g.rot}: ${g.desc}`])].map(([k, v]) => el('option', { value: k, selected: (genio(nome) || '') === k }, v)))),
      el('div', { class: 'regua', style: 'grid-template-columns:150px 1fr' }, el('span', {}, 'Efeito'), el('select', { 'aria-label': 'Efeito', onchange: e => { p.efeito = e.target.value; salvarObra(obra); ouvir(nome, p) } }, Object.entries(ef).map(([k, v]) => el('option', { value: k, selected: (p.efeito ?? E.dublador(p.voz).efeito) === k }, v)))),
      el('h3', {}, 'Vozes masculinas'), el('div', { class: 'vozes' }, E.DUBLADORES.filter(d => d.genero === 'm').map(d => card(d.id, d.nome, d.desc))), el('h3', {}, 'Vozes femininas'), el('div', { class: 'vozes' }, E.DUBLADORES.filter(d => d.genero === 'f').map(d => card(d.id, d.nome, d.desc))),
      sv.length ? [el('h3', {}, 'Vozes deste aparelho'), el('p', { class: 'fraco' }, 'No Microsoft Edge, as marcadas “Online (Natural)” usam a internet da Microsoft.'), el('div', { class: 'vozes' }, sv.map(v => card('sys:' + v.name, v.name.replace(/^Microsoft /, '').replace(/ - .*/, ''), v.localService ? 'No aparelho' : 'Pela internet')))] : null,
      nome !== 'Narrador' ? [el('h3', {}, 'É outro personagem?'), el('div', { style: 'display:grid;grid-template-columns:1fr auto;gap:8px' }, el('input', { type: 'text', id: 'renomear', list: 'conhecidos2', placeholder: 'Nome certo ou personagem com quem unir', 'aria-label': 'Novo nome', oninput: e => $('conhecidos2').replaceChildren(...[...outros.filter(x => x.toLowerCase().includes(e.target.value.toLowerCase())), ...E.sugerir(e.target.value)].map(v => el('option', { value: v }))) }), el('datalist', { id: 'conhecidos2' }, outros.map(v => el('option', { value: v }))), el('button', { class: 'linha', onclick: async () => { const v = $('renomear').value.trim(); if (!v || v === nome) return; await trocarNome(nome, v); await salvarRoteiro(); await salvarObra(obra); desenharRoteiro(); if (falas.length) mostrar(i, false); abrirElenco() } }, 'Aplicar'))] : null)
    $('conteudo').scrollTop = y
  }
  desenhar()
}

// ───────── sumário ─────────
export const fecharCasa = CB.fecharCasa
/** Lê um texto do mapa com a voz escolhida para a Bíblia, mesmo sem o livro aberto. Devolve false se alguém mandou calar. */
export async function narrarMapa(o, texto, { versiculo, depois, aoPalavra, aoComecar, junto } = {}) {
  if (tocando && !junto) parar(); A.ligar(); await prepararTexto()
  const fala = t => ({ quem: 'Narrador', texto: t, emocao: 'Natural', forca: .5, genero: versiculo ? 'narrativa' : 'intro' }), p = { ...garantirPapel({ elenco: {}, ...o, biblia: true }, fala('')) }; if (p.voz.startsWith('sys:')) p.voz = NARRADOR_BIBLIA
  const modo = { ...op, leitura: 'biblia', capricho: true, atuacao: 0, ritmo: op.ritmo * .96 }, prep = A.preparar(fala(texto), p, modo)
  const r = A.dublar(prep, fala(texto), { aoPalavra, aoComecar: () => { aoComecar?.(); if (depois) setTimeout(() => A.preparar(fala(depois), p, modo).gravar(0, 3).catch(() => {}), 50) } }); return r
}
let abrirMapa; export const ligarMapa = f => abrirMapa = f
let abrirPartilha; export const ligarPartilha = f => abrirPartilha = f
/** Página onde começa o capítulo: “Gênesis”, “11”. */
export function lugarNoSumario(livro, cap) { const l = doc?.sumario?.find(x => x.nome === livro); return l ? (l.caps.find(c => String(c.n) === cap) || l).p : 0 }
export function abrirSumario() { if (doc?.sumario) CB.abrirCasa(true); else if (ehLivroDaCasa(obra)) abrirCapitulos() }
/** Capítulos dos livros da estante de Literatura: a lista abre no capítulo em que a pessoa está. */
function abrirCapitulos() {
  if (tocando) parar(); const cs = capitulos(doc.paginas); let aqui = 0; cs.forEach((c, k) => { if (c.p <= n) aqui = k })
  janela('Capítulos', el('div', { class: 'capitulos' }, cs.map((c, k) => el('button', { 'aria-current': k === aqui ? 'true' : null, onclick: () => { fechar(); irPagina(c.p) } }, el('span', {}, c.t), el('small', {}, 'pág. ' + c.p))))); document.querySelector('.capitulos [aria-current]')?.scrollIntoView({ block: 'center' })
}
$('bSumario').onclick = abrirSumario; $('marcarVerso').onclick = CB.marcar
/** Vai ao versículo pedido: b é a posição do trecho na página. */
async function irVersiculo(p, b, tocar) { const eu = doc; await irPagina(p, 0, false); if (doc !== eu) return; const k = b === undefined ? 0 : tocar ? b : Math.max(0, falas.findIndex(f => f.bloco === b)); if (tocar) tocarDe(Math.min(k, Math.max(0, falas.length - 1))); else if (k) mostrar(k, true) }
CB.ligar({ irPagina: irVersiculo, pagina: () => n, falaAtual: () => falas[i], parar: () => { if (tocando) parar() }, narrador: () => obra?.elenco.Narrador, nomeDaVoz: v => v.startsWith('sys:') ? v.slice(4) : E.dublador(v).nome, vozes: () => estudio('Narrador'),
  trocarVoz: async ({ voz, ritmo }) => { const p = obra.elenco.Narrador; if (ritmo) p.ritmo = ritmo; if (voz) await darVoz('Narrador', voz); else await salvarObra(obra); ouvir('Narrador', p, 'No princípio, criou Deus o céu e a terra.').catch(e => recado(e.message)) },
  narrar: (t, x) => narrarMapa(obra, t, x), calar: () => A.parar(), dicionario: () => abrirDicionario(), mapa: () => abrirMapa(), compartilhar: () => abrirPartilha(), sair: () => $('voltar').click() })
/** Dicionário da Bíblia: primeiro as palavras desta página, depois a busca em todas. */
export function abrirDicionario() {
  if (!doc?.verbetes?.length) return; if (tocando) parar()
  const simples = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), daqui = verbetesDaPagina(doc.verbetes, doc.paginas[n - 1]), lista = el('div', { class: 'dicionario' })
  const ficha = v => el('details', { open: false }, el('summary', {}, v.nome), el('p', {}, v.texto), el('p', { class: 'fraco' }, v.onde))
  const desenhar = q => { q = simples(q.trim()); const l = q ? doc.verbetes.filter(v => simples(v.nome).includes(q) || q.length > 3 && simples(v.texto).includes(q)).sort((a, b) => simples(b.nome).startsWith(q) - simples(a.nome).startsWith(q)) : daqui
    lista.replaceChildren(el('h3', { role: 'status' }, q ? (l.length ? l.length + (l.length === 1 ? ' palavra encontrada' : ' palavras encontradas') : 'Nenhuma palavra encontrada') : l.length ? 'Nesta página' : 'Nenhuma palavra do dicionário nesta página'), ...l.map(ficha)); if (l.length === 1) lista.querySelector('details').open = true }
  janela('Dicionário', el('input', { type: 'search', placeholder: 'Procurar uma palavra', 'aria-label': 'Procurar uma palavra', oninput: e => desenhar(e.target.value) }), lista); desenhar('')
}
$('bDicionario').onclick = abrirDicionario

// ───────── controles ─────────
$('tocar').onclick = alternar; $('falaAnt').onclick = () => pular(-1); $('falaProx').onclick = () => pular(1)
$('pagAnt').onclick = () => irPagina(n - 1, 0, tocando); $('pagProx').onclick = () => irPagina(n + 1, 0, tocando)
$('voltar').onclick = $('fInicio').onclick = () => history.state?.lendo ? history.back() : sairLeitor()
$('fPausar').onclick = alternar; $('fMais').onclick = () => acordar(); $('fParar').onclick = () => { parar(); if (falas.length) mostrar(0); recado('Parado. O play recomeça desta página.') }
$('pagina').oninput = e => $('numPagina').textContent = e.target.value + ' de ' + doc.total; $('pagina').onchange = e => irPagina(+e.target.value, 0, tocando)
$('falouErrado').onclick = falouErrado; $('bElenco').onclick = abrirElenco; $('nomeFala').onclick = $('emoFala').onclick = () => editar(i); $('rosto').onclick = () => { if (falas[i]) { if (tocando) parar(); estudio(falas[i].quem) } }
function abrirRoteiro(s) { $('roteiro').hidden = !s; leitor.classList.toggle('comroteiro', s); $('bRoteiro').setAttribute('aria-pressed', s); setTimeout(() => falas[i] && doc?.tipo !== 'texto' ? seguir(falas[i]) : null, 320) }
$('bRoteiro').onclick = () => abrirRoteiro($('roteiro').hidden); $('fecharRoteiro').onclick = () => abrirRoteiro(false)
$('refazer').onclick = async () => { parar(); const p = n; await banco.apagar('roteiros', obra.id + ':' + p); irPagina(p) }
export function mostrarModo() { $('modo').querySelector('use').setAttribute('href', op.modo === 'quadro' ? '#i-quadro' : '#i-pagina'); $('velocidade').textContent = pct(op.ritmo) + '×' }
$('modo').onclick = () => { op.modo = op.modo === 'quadro' ? 'pagina' : 'quadro'; guardarOp(); mostrarModo(); livre = false; recado(op.modo === 'quadro' ? 'Câmera quadro a quadro' : 'Página na tela'); falas[i] ? seguir(falas[i]) : enquadrarPagina() }
/** Volume do app: botão, controle deslizante, tecla S (sem som) e setas para cima e para baixo. */
export function porVolume(v, fala) {
  v = Math.round(Math.min(1.5, Math.max(0, v)) * 100) / 100; if (v) op.volumeAntes = v; op.volume = v; guardarOp(); A.volume(v)
  $('nivel').value = Math.round(v * 100); $('numVolume').textContent = v ? Math.round(v * 100) + '%' : 'Mudo'; $('mudo').setAttribute('aria-pressed', String(!v)); $('mudo').setAttribute('aria-label', v ? 'Tirar o som' : 'Voltar o som')
  for (const b of ['bVolume', 'mudo']) $(b).querySelector('use').setAttribute('href', v ? '#i-som' : '#i-mudo'); if (fala) recado(v ? 'Volume em ' + Math.round(v * 100) + '%' : 'Sem som')
}
const abrirVolume = s => { $('volume').hidden = !s; $('bVolume').setAttribute('aria-expanded', String(s)); if (s) $('nivel').focus({ preventScroll: true }) }
$('bVolume').onclick = () => abrirVolume($('volume').hidden); $('nivel').oninput = e => porVolume(e.target.value / 100); $('mudo').onclick = () => porVolume(op.volume ? 0 : op.volumeAntes || 1)
addEventListener('pointerdown', e => { if (!$('volume').hidden && !e.target.closest('#volume,#bVolume')) abrirVolume(false) }); porVolume(op.volume ?? 1)
const RIT = [.85, .92, 1, 1.1, 1.22]; $('velocidade').onclick = () => { op.ritmo = RIT[(RIT.findIndex(r => Math.abs(r - op.ritmo) < .03) + 1) % RIT.length]; guardarOp(); mostrarModo(); recado({ .85: 'Bem calmo', .92: 'Calmo', 1: 'Ritmo de conversa', 1.1: 'Ágil', 1.22: 'Rápido' }[op.ritmo]); if (falas.length) adiantar(i + 1, 2) }
mostrarModo()
$('bTela').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => recado('Tela cheia não disponível aqui')); if (!document.documentElement.requestFullscreen) $('bTela').hidden = true
let tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { if (obra && doc?.tipo === 'imagem') falas[i] ? seguir(falas[i]) : enquadrarPagina(true) }, 120) })

const dedos = new Map(); let ini = null, moveu = false
palco.addEventListener('pointerdown', e => { if (e.target.closest('#prosa')) return; dedos.set(e.pointerId, e); palco.setPointerCapture(e.pointerId); moveu = false; ini = { x: e.clientX, y: e.clientY, cam: { ...cam }, t: Date.now(), dist: 0 }; if (dedos.size === 2) { const [a, b] = [...dedos.values()]; ini.dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); ini.mx = (a.clientX + b.clientX) / 2; ini.my = (a.clientY + b.clientY) / 2 } })
palco.addEventListener('pointermove', e => {
  acordar(); if (!dedos.has(e.pointerId) || !ini) return; dedos.set(e.pointerId, e)
  if (dedos.size === 2 && ini.dist) { const [a, b] = [...dedos.values()], k = Math.max(.08, Math.min(5, ini.cam.k * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / ini.dist)), r = k / ini.cam.k; cam = { k, x: ini.mx - (ini.mx - ini.cam.x) * r, y: ini.my - (ini.my - ini.cam.y) * r }; moveu = livre = true; palco.classList.add('arrasta'); return aplicar() }
  const dx = e.clientX - ini.x, dy = e.clientY - ini.y; if (!moveu && Math.hypot(dx, dy) < 9) return; moveu = true; palco.classList.add('arrasta'); cam.x = ini.cam.x + dx; cam.y = ini.cam.y + dy; aplicar()
})
const soltar = e => {
  if (!dedos.has(e.pointerId)) return; dedos.delete(e.pointerId); if (dedos.size) return; palco.classList.remove('arrasta'); if (!ini) return
  const dx = e.clientX - ini.x, dy = e.clientY - ini.y, rapido = Date.now() - ini.t < 420
  if (moveu && rapido && !ini.dist && e.pointerType !== 'mouse' && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) { ini = null; livre = false; return dx < 0 ? pular(1) : pular(-1) }
  if (moveu) { livre = true; ini = null; return } ini = null
  if (doc?.tipo !== 'imagem') return
  const r = arte.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, j = falas.findIndex(f => f.caixa && x > f.caixa[0] - .008 && x < f.caixa[2] + .008 && y > f.caixa[1] - .006 && y < f.caixa[3] + .006)
  if (j >= 0) tocarDe(j); else if (tocando) leitor.classList.contains('limpo') ? acordar() : leitor.classList.add('limpo')
}
palco.addEventListener('pointerup', soltar); palco.addEventListener('pointercancel', e => { dedos.delete(e.pointerId); ini = null; palco.classList.remove('arrasta') })
palco.addEventListener('wheel', e => { if (doc?.tipo !== 'imagem') return; e.preventDefault(); palco.classList.add('direto'); if (e.ctrlKey || e.altKey) { const k = Math.max(.08, Math.min(5, cam.k * Math.exp(-e.deltaY * .0022))), r = k / cam.k; cam = { k, x: e.clientX - (e.clientX - cam.x) * r, y: e.clientY - (e.clientY - cam.y) * r } } else { cam.y -= e.deltaY; cam.x -= e.deltaX } livre = true; aplicar() }, { passive: false })
palco.addEventListener('dblclick', () => { livre = false; falas[i] ? seguir(falas[i]) : enquadrarPagina() })
document.addEventListener('pointermove', e => obra && !e.target.closest?.('#fixos') && acordar(), { passive: true }) // sobre os botões fixos nada pode trocar de lugar
addEventListener('keydown', e => {
  if (CB.aberta()) { if (e.key === 'Escape' && !$('janela').open) CB.fecharCasa(); return }
  if (!obra || $('janela').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return
  if (e.target.id === 'nivel') { if (e.key === 'Escape') { abrirVolume(false); $('bVolume').focus() } if (e.key !== ' ') return }
  const a = { ' ': alternar, ArrowRight: () => pular(1), ArrowLeft: () => pular(-1), PageDown: () => irPagina(n + 1, 0, tocando), PageUp: () => irPagina(n - 1, 0, tocando), e: () => editar(i), r: () => $('bRoteiro').click(), m: () => $('modo').click(), s: () => porVolume(op.volume ? 0 : op.volumeAntes || 1, true), ArrowUp: () => porVolume((op.volume ?? 1) + .1, true), ArrowDown: () => porVolume((op.volume ?? 1) - .1, true), f: () => $('bTela').click(), Escape: () => $('roteiro').hidden ? $('voltar').click() : abrirRoteiro(false) }[e.key.length === 1 ? e.key.toLowerCase() : e.key]
  if (a) { e.preventDefault(); a() }
})
A.aoMudar(s => { $('tocar').style.setProperty('--p', s.vozPronta ? '0%' : Math.round(s.progresso * 100) + '%'); if (obra && s.vozPronta && /^Preparando o est/.test($('situacao').textContent)) situar(doc?.biblia ? ondeNaBiblia() : falas.length + ' falas'); if (obra && !s.vozPronta && s.progresso < 1) situar('Preparando o estúdio de voz ' + Math.round(s.progresso * 100) + '%') })
document.addEventListener('visibilitychange', () => { if (document.hidden && obra) salvarObra(obra).catch(() => {}) })
navigator.mediaSession?.setActionHandler?.('play', () => obra && !tocando && rodar()); navigator.mediaSession?.setActionHandler?.('pause', () => obra && tocando && parar()); navigator.mediaSession?.setActionHandler?.('nexttrack', () => obra && pular(1)); navigator.mediaSession?.setActionHandler?.('previoustrack', () => obra && pular(-1))
export const depurar = () => ({ elenco: obra?.elenco, falas, quadros, n, i, tocando, cam, estado: A.estado })

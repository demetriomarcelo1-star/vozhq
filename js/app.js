// VozHQ Dublagem · Estante, importação, ajustes e ajuda.
import * as P from './partilha.js'
import { ESTANTES, estanteDe, classificar } from './estantes.js'
import { $, el, icone, recado, janela, fechar, op, guardarOp, baixar, pct, corDe } from './util.js'
import { DUBLADORES, carregarMundo, tomDe } from './elenco.js'
import { comJeito } from './diretor.js'
import * as banco from './banco.js'
import * as L from './leitor.js'
import * as A from './audio.js'
import * as IA from './ia.js'
import * as B from './bitoca.js'
import * as N from './nuvem.js'
import * as MD from './meudrive.js'
import * as DI from './direto.js'
import * as DC from './diccao.js'
import { personagens as listaPers } from './personagens.js'
import { expandir, assinar, iguais } from './acervo.js'
import { VERSAO, NOVIDADES, GUIA, normal } from './guia.js'
import { abrir as abrirArquivo, ACEITOS, IMG as EH_IMG, ext, info, natural, nomeBr } from './arquivos.js'
import * as CD from './cadeado.js'
import * as AT from './atualizar.js'
import { procurar } from './busca.js'
import * as C from './cronologia.js'
import * as ET from './etiope.js'
import * as LIT from './literatura.js'

const nativoPc = !!window.VOZHQ_PC || /VozHQ-PC/.test(navigator.userAgent) || location.port === '47321'
let so = null, obras = [], ver = 'tudo', pasta = '', ordem = localStorage.getItem('vozhq.ordem') || 'historia'
$('versao').textContent = 'versão ' + VERSAO; $('versaoRodape').textContent = 'VozHQ Dublagem, versão ' + VERSAO; $('versao').classList.toggle('nova', localStorage.getItem('vozhq.vista') !== VERSAO)

// ───────── estante ─────────
const capas = new Map()
async function capaDe(o) { if (capas.has(o.id)) return capas.get(o.id); const b = o.demo ? await (await fetch('./demo/capa.jpg')).blob() : await banco.ler('capas', o.id) || (ET.ehEtiope(o) ? await ET.capa().catch(() => null) : LIT.ehLivroDaCasa(o) ? await LIT.capa(o).catch(() => null) : null); if (!b) return ''; const u = URL.createObjectURL(b); capas.set(o.id, u); return u }
const vigia = new IntersectionObserver(es => es.forEach(async e => { if (!e.isIntersecting) return; vigia.unobserve(e.target); const o = obras.find(o => o.id === e.target.dataset.id); if (!o) return; let u = await capaDe(o); if (!u) { filaCapa(o); return } porCapa(e.target, u) }), { rootMargin: '300px' })
const porCapa = (n, u) => { const im = new Image(); im.alt = ''; im.onload = () => n.querySelector('.semcapa')?.remove(); im.onerror = () => { const id = n.dataset.id; im.remove(); if (capas.get(id) === u) { capas.delete(id); URL.revokeObjectURL(u); if (!n.dataset.de2) { n.dataset.de2 = 1; setTimeout(() => vigia.observe(n), 3000) } } }; im.src = u; n.prepend(im) }
let fila = Promise.resolve(); const nafila = new Set()
function filaCapa(o) { if (nafila.has(o.id)) return; nafila.add(o.id); fila = fila.then(async () => { while (L.atual()) await new Promise(r => setTimeout(r, 1500)); try { await fazerCapa(o); const u = await capaDe(o), n = document.querySelector(`.img[data-id="${CSS.escape(o.id)}"]`); if (u && n) porCapa(n, u); if (o.id === $('destaque').dataset.id) destacar() } catch (e) { console.warn('capa', o.titulo, e) } }) }
async function fazerCapa(o) {
  if (o.so) return
  const d = await abrirArquivo(await arquivoDe(o)); try {
    if (o.caminho && !o.assina) { o.assina = await assinar(d); const de = repetida(o); if (de) { await remover(o); desenhar(); recado(`“${o.titulo}” é repetida de “${de.titulo}” e ficou fora da estante`, 6000); return } }
    await capaDaObra(o, d); await banco.salvar('obras', o.id, o)
  } finally { d.fechar?.() }
}
/** Sem data conhecida: lê com calma os créditos e o sumário, uma vez por obra, quando ninguém está lendo. */
let datando = false
async function datar() {
  if (datando) return; datando = true
  try { for (const o of C.porPublicacao(obras)) {
    if (o.demo || o.so || o.sumiu || o.texto || o.datada) continue
    const semNome = C.generico(o) && !o.interno && !o.pasta; if (!semNome && (o.pub || C.publicada(o)?.de === 'saga' || !(o.total > 40))) continue // coletâneas trazem a data original no sumário
    const livre = async () => { while (L.atual() || importando || document.hidden) await new Promise(r => setTimeout(r, 2000)) }; await livre()
    let d; try { d = await abrirArquivo(await arquivoDe(o)); const ts = []; if (semNome) { let txt = '', ano = 0; const olhar = async (p, g) => { await livre(); const t = await L.textoDaPagina(d, p, g); ano ||= +t.match(/(20\d\d|19\d\d)\s+(?:marvel|dc comics|image comics)/i)?.[1] || 0; return t }, achou = () => C.identidadeDaCapa(txt, o, ano)
      for (const [p, g] of [[1, 0], [2, 0], [1, -24], [1, 24], [1, -14], [1, 14]]) { if (achou()) break; if (p <= d.total) txt += ' \n ' + await olhar(p, g) } // às vezes o título está inclinado
      for (let p = 2; p <= Math.min(4, d.total) && achou()?.incerta; p++) await olhar(p, 0) // o © diz qual das fases de mesmo nome
      const i = achou(); if (i) C.identificar(o, i, 'lida') }
    if (!semNome || o.total > 40) for (let p = 2; p <= Math.min(5, d.total); p++) { await livre(); if (!obras.includes(o)) break; ts.push(await L.textoDaPagina(d, p)) } const dt = C.dataImpressa(ts); o.datada = true; if (dt) o.pub = { d: dt, de: 'lida' }; if (obras.includes(o)) { await L.salvarObra(o); if ((dt || semNome && o.interno) && !L.atual()) desenhar() } } catch (e) { console.warn('data', o.titulo, e); o.datada = true } finally { d?.fechar?.() }
  } } finally { datando = false }
}
async function capaDaObra(o, d) {
    if (d.interno) C.identificar(o, C.identidade(await L.consertarAcentos(d.interno)))
    if (!o.interno) { const i = C.identidade((o.arquivo || '').replace(/\.[^.]+$/, '')); if (i && i.numero != null && (i.vol || i.leitura || i.data)) C.identificar(o, i, 'nome') }
    if (d.data && !o.pub) o.pub = { d: d.data, de: 'arquivo' }
    o.total = d.total; o.texto = d.tipo === 'texto'; o.classe ||= await classificar(d).catch(() => undefined); const c = document.createElement('canvas')
    if (d.tipo === 'imagem') await d.pintar(1, c, 420); else if (d.capa) { const b = await createImageBitmap(d.capa); c.width = 420; c.height = 420 * b.height / b.width; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height) }
    if (c.width > 300 || d.tipo === 'imagem') await banco.salvar('capas', o.id, await new Promise(r => c.toBlob(r, 'image/jpeg', .82)))
}
async function arquivoDe(o, diz) {
  if (ET.ehEtiope(o)) return ET.arquivo(diz)
  if (LIT.ehLivroDaCasa(o)) return LIT.arquivo(o, diz)
  if (o.demo) return new File([await (await fetch('./demo/a-farolinha.cbz')).blob()], 'demo.cbz')
  if (o.caminho) { const r = await fetch('/api/arquivo?c=' + encodeURIComponent(o.caminho)); if (!r.ok) throw Error('O arquivo saiu da pasta: ' + o.caminho); return new File([await r.blob()], o.caminho.split(/[\\/]/).pop()) }
  let f = await banco.ler('arquivos', o.id); if (f) return new File([f], o.arquivo || o.titulo)
  if (!N.ligada()) throw Error('O arquivo não está neste aparelho. Adicione-o de novo para continuar de onde parou.')
  if (!N.pronta()) throw Error(navigator.onLine ? 'Entre de novo na nuvem para baixar esta revista' : 'Esta revista está só na nuvem. Conecte-se à internet para baixar.')
  diz?.('Baixando da nuvem'); f = await N.trazer(o, v => diz?.(`Baixando da nuvem: ${Math.round(v * 100)}%`))
  if (f.semEspaco) recado('O aparelho está sem espaço. Dá para ler agora, mas a revista não ficou guardada.', 9000); else { delete o.so; await L.salvarObra(o) }
  return new File([f], o.arquivo || o.titulo)
}
/** A revista está só na nuvem e a autorização do Google (1 hora) venceu: pede a conta e, na volta, abre sozinha. */
async function pedeConta(o, pag, fala) {
  if (o.demo || o.caminho || o.casa || o.nativa || N.pronta() || !navigator.onLine || !N.podeEntrar || !N.cliente() || await banco.ler('arquivos', o.id)) return false
  if (!N.ligada() && !o.so && !(await banco.ler('geral', 'naNuvem') || {})[o.id]) return false
  const ir = tudo => { localStorage.setItem('vozhq.abrir', JSON.stringify([o.id, pag, fala, Date.now()])); if (tudo) localStorage.setItem('vozhq.guardar', '1'); entrarGoogle() }, n = soNuvem().length
  janela('Falta baixar esta revista', el('p', {}, el('b', {}, o.titulo), ' está na sua nuvem, mas ainda não neste aparelho. Por segurança, o Google pede a sua conta de novo depois de uma hora.'),
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: () => ir(false) }, 'Entrar e abrir'), n > 1 ? el('button', { class: 'linha', onclick: () => ir(true) }, 'Entrar, abrir e guardar todas') : null),
    n > 1 ? el('p', { class: 'fraco' }, `Guardando as ${n} (${peso(soNuvem())}), elas abrem sem internet e sem pedir a conta. Use o Wi-Fi.`) : null); return true
}
/** Depois da conta confirmada, abre a revista que a pessoa tinha tocado. */
function abrirPedida() { let p; try { p = JSON.parse(localStorage.getItem('vozhq.abrir')) } catch {} localStorage.removeItem('vozhq.abrir'); const o = p && Date.now() - p[3] < 12e5 && obras.find(o => o.id === p[0]); if (!o) return false; fechar(); abrirObra(o, true, p[1] ?? undefined, p[2] ?? undefined); return true
}
const andamento = o => o.lido ? 1 : o.visto && o.total ? Math.max(.02, ((o.pagina || 1) - 1) / o.total) : 0
const formato = o => o.demo ? 'Demonstração' : LIT.ehLivroDaCasa(o) ? 'Livro completo' : ({ zip: 'CBZ', rar: 'CBR', htm: 'HTML' })[ext(o.arquivo || '')] || ext(o.arquivo || '').toUpperCase()
const dia = t => new Date(t).toLocaleDateString('pt-BR')
const legendaDe = o => (o.so && !o.visto ? ['Na nuvem', o.total && o.total + ' pág.', formato(o)] : o.lido ? ['Lida', dia(o.visto), formato(o)] : o.visto ? [`Pág. ${o.pagina || 1} de ${o.total}`, dia(o.visto)] : [C.historiaDe(o), anoDe(o), o.total && o.total + ' pág.', formato(o)]).filter(Boolean).join(' · ')
const anoDe = o => { const p = C.publicada(o); return p && (p.de === 'decada' ? 'Anos ' + (p.d < '2000' ? p.d.slice(2) : p.d) : p.d.slice(0, 4)) }
const semAcento = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function cartao(o) {
  const a = andamento(o), img = el('span', { class: 'img', 'data-id': o.id }, el('span', { class: 'semcapa', style: '--c:' + corDe(o.serie || o.titulo) }, el('span', {}, o.titulo), el('small', {}, formato(o)))); vigia.observe(img)
  return el('article', { class: 'hq' }, el('button', { class: 'abrir', onclick: () => abrirObra(o), 'aria-label': 'Abrir ' + o.titulo }, img, el('span', { class: 'fio' }, el('i', { style: `width:${a * 100}%` })), el('b', {}, o.titulo), el('small', {}, legendaDe(o)), fases.get(o.id) ? el('small', { class: 'fase', style: '--c:' + corDe(fases.get(o.id)[0]) }, fases.get(o.id)[1]) : null, o.serie && !/^\d+ a \d+$/.test(o.serie) && !semAcento(o.titulo).includes(semAcento(o.serie)) ? el('small', {}, o.serie) : null), el('button', { class: 'mais', 'aria-label': 'Opções de ' + o.titulo, onclick: () => opcoes(o) }, icone('pontos')))
}
const fases = new Map()
const falta = o => { const f = C.faltando(o, obras); return f.length ? (f.length > 1 ? 'faltam as partes ' : 'falta a parte ') + f.slice(0, 6).map(n => String(n).padStart(2, '0')).join(', ') : '' }
const ORDENS = { titulo: (a, b) => natural(a.titulo, b.titulo), recente: (a, b) => (b.visto || 0) - (a.visto || 0), nova: (a, b) => (b.adicionada || 0) - (a.adicionada || 0) }
let estante = localStorage.getItem('vozhq.estante') || ''
const TODAS = 12 // quantos títulos cada estante mostra na visão geral
/** PDFs que entraram antes das estantes existirem: olha por dentro, uma vez, quando ninguém está lendo. */
let separando = false
async function separar() {
  if (separando) return; separando = true; let mudou = false
  try { for (const o of [...obras]) {
    if (o.demo || o.so || o.sumiu || o.estante || o.classe || !/\.pdf$/i.test(o.arquivo || o.caminho || '')) continue
    while (L.atual() || importando || datando || document.hidden) await new Promise(r => setTimeout(r, 2000))
    let d; try { d = await abrirArquivo(await arquivoDe(o)); o.classe = await classificar(d); if (obras.includes(o)) { await L.salvarObra(o); if (o.classe !== 'hq') { mudou = true; if (!L.atual()) desenhar() } } } catch (e) { console.warn('estante', o.titulo, e) } finally { d?.fechar?.() }
  } } finally { separando = false }
}
/** Estante de HQs em ordem de publicação: uma prateleira por década, com atalhos no alto. */
function porDecada(l) {
  if (estante !== 'hq' || ver !== 'tudo' || ordem !== 'historia' || l.length <= TODAS) return null
  const m = new Map(); for (const o of l) { const p = !o.demo && C.publicada(o), k = p ? p.d.slice(0, 3) + '0' : ''; m.has(k) || m.set(k, []); m.get(k).push(o) } if (m.size < 2) return null
  const nome = k => k ? 'Anos ' + (k < '2000' ? k.slice(2) : k) : 'Sem data', partes = [...m].map(([k, os]) => { const as = os.map(o => C.publicada(o)?.d.slice(0, 4)).filter(Boolean), faixa = !k ? 'Toque nos três pontos para dizer a data' : as[0] === as.at(-1) ? as[0] : as[0] + ' a ' + as.at(-1)
    return [k, os.length, el('section', { class: 'decada', 'aria-label': nome(k), tabindex: -1 }, el('div', { class: 'placa' }, el('h2', {}, nome(k)), el('span', {}, `${faixa} · ${os.length} ${os.length === 1 ? 'HQ' : 'HQs'}`)), el('div', { class: 'grade' }, os.map(cartao)))] })
  return el('div', {}, el('nav', { class: 'decadas', 'aria-label': 'Ir para a década' }, partes.map(([k, n, s]) => el('button', { onclick: () => { s.scrollIntoView({ block: 'start' }); s.focus({ preventScroll: true }) } }, nome(k), el('small', {}, n)))), partes.map(x => x[2]))
}
/** A Literatura junta os livros do app e as HQs didáticas da pessoa. O jeito de ler continua sendo o de cada um (estanteDe). */
const PRATELEIRAS = [...ESTANTES.slice(0, 2), ['literatura', 'Literatura', 'título', 'títulos', 'Livros completos da literatura brasileira e as suas HQs da pasta Literatura aparecem aqui.'], ESTANTES[2]], prateleiraDe = o => LIT.ehLiteratura(o) ? 'literatura' : estanteDe(o)
function porEscola(l) {
  const ps = LIT.prateleiras(l, ['historia', 'saga', 'pub', 'publicacao'].includes(ordem) ? null : ORDENS[ordem]), faltam = LIT.faltam(obras), volta = faltam ? el('p', { class: 'fraco' }, pl(faltam, 'livro foi tirado', 'livros foram tirados') + ' desta estante. ', el('button', { class: 'linha', onclick: async () => { await LIT.porNaEstante(obras, true); desenhar() } }, 'Trazer de volta')) : ''
  const partes = ps.map(x => [x, el('section', { class: 'decada', 'aria-label': x.nome, tabindex: -1 }, el('div', { class: 'placa' }, el('h2', {}, x.nome), el('span', {}, [x.quando, pl(x.obras.length, 'título', 'títulos')].filter(Boolean).join(' · '))), el('div', { class: 'grade' }, x.obras.map(cartao)))])
  return el('div', {}, LIT.convite(() => tribunal()), el('nav', { class: 'decadas', 'aria-label': 'Ir para a escola literária' }, partes.map(([x, s]) => el('button', { onclick: () => { s.scrollIntoView({ block: 'start' }); s.focus({ preventScroll: true }) } }, x.nome, el('small', {}, x.obras.length)))), partes.map(x => x[1]), volta)
}
const mudarEstante = k => { estante = k; localStorage.setItem('vozhq.estante', k); desenhar() }
export const verEstante = k => { estante = k; ver = 'tudo'; $('busca').value = ''; localStorage.setItem('vozhq.estante', k); desenhar() }
export function desenhar() {
  const q = semAcento($('busca').value.trim()), minhas = obras.filter(o => !o.demo), nomes = new Map(); C.acharSoltas(minhas); for (const o of minhas) { const k = o.pasta || o.serie; if (k) nomes.set(k, (nomes.get(k) || 0) + 1) }
  if (pasta && !nomes.has(pasta)) pasta = ''
  $('fPasta').replaceChildren(el('option', { value: '' }, 'Todas as pastas'), ...[...nomes].sort((a, b) => natural(a[0], b[0])).map(([k, v]) => el('option', { value: k, selected: k === pasta }, `${k} (${v})`))); $('fOrdem').value = ordem
  document.querySelectorAll('[data-ver]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ver === ver)); destacar()
  const naPasta = obras.filter(o => !pasta || (o.pasta || o.serie) === pasta), achado = so && $('busca').value === so.nome ? { lista: naPasta.filter(o => so.ids.has(o.id)), nota: '' } : q ? procurar(naPasta, $('busca').value) : { lista: naPasta, nota: '' }
  let l = [...achado.lista]; if (ver === 'lendo') l = l.filter(o => o.visto)
  const conta = { '': l.length }; for (const [k] of PRATELEIRAS) conta[k] = 0; for (const o of l) conta[prateleiraDe(o)]++
  $('estantes').replaceChildren(...[['', 'Todas'], ...PRATELEIRAS].map(([k, n]) => el('button', { 'data-estante': k, 'aria-pressed': estante === k, onclick: () => mudarEstante(k) }, n, el('small', {}, conta[k]))), el('button', { class: 'daBiblia', onclick: () => biblia().catch(e => recado(e.message, 6000)) }, 'Bíblia', el('small', {}, 'abrir')))
  const fora = l.length; if (estante) l = l.filter(o => prateleiraDe(o) === estante)
  fases.clear(); for (const g of C.grupos(minhas)) for (const o of g.obras) { const f = C.fase(o); if (f) fases.set(o.id, [f, f]) }
  l = ver === 'lendo' ? l.sort(ORDENS.recente) : ORDENS[ordem] ? l.sort(ORDENS[ordem]) : [...(ordem === 'saga' ? C.porPublicacao : C.porData)(l.filter(o => !o.demo)), ...l.filter(o => o.demo)]; $('conta').textContent = minhas.length ? l.length + (l.length === 1 ? ' título' : ' títulos') : ''
  const vazio = (t, p, b) => el('div', { class: 'vazia' }, el('h2', {}, t), el('p', {}, p), b)
  const porTipo = !estante && ver === 'tudo' && !q && l.some(o => !o.demo), cheias = PRATELEIRAS.filter(([k]) => l.some(o => prateleiraDe(o) === k)).length
  if (porTipo) return $('prateleiras').replaceChildren(...PRATELEIRAS.map(([k, nome, um, varios, vazia]) => {
    const t = k === 'literatura' ? LIT.prateleiras(l.filter(LIT.ehLiteratura)).flatMap(x => x.obras) : l.filter(o => prateleiraDe(o) === k), corta = cheias > 1 && t.length > TODAS + 3
    return el('section', { class: 'estante', 'data-tipo': k, 'aria-label': nome }, el('div', { class: 'placa' }, el('h2', {}, nome), el('span', {}, t.length ? t.length + ' ' + (t.length === 1 ? um : varios) : ''), corta ? el('button', { class: 'linha', onclick: () => { mudarEstante(k); scrollTo({ top: 0 }) } }, 'Ver todos os títulos') : null), k === 'literatura' ? LIT.convite(() => tribunal()) : null,
      t.length ? el('div', { class: 'grade' }, (corta ? t.slice(0, TODAS) : t).map(cartao)) : el('p', { class: 'fraco' }, vazia))
  }))
  $('prateleiras').replaceChildren(q && l.length && achado.nota ? el('p', { class: 'fraco notaBusca', role: 'status' }, achado.nota) : '', l.length ? estante === 'literatura' && ver === 'tudo' && !q ? porEscola(l) : porDecada(l) || el('div', { class: 'grade' }, l.map(cartao)) : estante && !q && ver === 'tudo' && minhas.length ? vazio('Estante vazia', PRATELEIRAS.find(e => e[0] === estante)[4] + ' Para trazer um título de outra estante, toque nos três pontos dele.') : q && fora ? vazio('Nada nesta estante', fora === 1 ? 'Um título de outra estante combina com a pesquisa.' : `${fora} títulos de outras estantes combinam com a pesquisa.`, el('button', { class: 'cheio', onclick: () => mudarEstante('') }, 'Mostrar em todas as estantes')) : q ? vazio('Nada com esse nome', pasta ? 'A pesquisa olhou só a pasta escolhida.' : 'Tente parte do título, o número com # ou o ano.', pasta ? el('button', { class: 'cheio', onclick: () => { pasta = ''; desenhar() } }, 'Pesquisar em todas as pastas') : null) : vazio('Nenhuma leitura ainda', 'As histórias que você abrir aparecem aqui.'),
    !minhas.length && ver === 'tudo' && !q ? vazio('Sua coleção entra aqui', 'Traga uma HQ, um livro ou a pasta inteira. Os arquivos ficam só neste aparelho.', el('button', { class: 'linha', onclick: adicionar }, 'Escolher arquivos')) : '')
}
$('fPasta').onchange = e => { pasta = e.target.value; desenhar() }; $('fOrdem').onchange = e => { ordem = e.target.value; localStorage.setItem('vozhq.ordem', ordem); desenhar() }
async function destacar() {
  const soLit = estante === 'literatura', cabe = o => !soLit || LIT.ehLiteratura(o); $('destaque').hidden = soLit && !obras.some(o => o.visto && !o.lido && LIT.ehLiteratura(o)); if ($('destaque').hidden) return
  const lendo = obras.filter(o => cabe(o) && o.visto && !o.lido).sort((a, b) => b.visto - a.visto)[0], ultima = obras.filter(o => o.lido && o.visto).sort((a, b) => b.visto - a.visto)[0]
  let o = lendo; if (!o && ultima) { const s = (C.grupoDe(ultima, obras)?.obras || []); o = s[s.indexOf(ultima) + 1] } o ||= C.porPublicacao(obras.filter(o => !o.demo && !o.casa && !o.lido && !LIT.ehLiteratura(o)))[0] || obras.find(o => o.demo); if (!o) return
  const d = $('destaque'); d.dataset.id = o.id; const img = el('img', { alt: '' }), a = andamento(o), semImg = () => img.replaceWith(el('span', { class: 'lombada', style: '--c:' + corDe(o.serie || o.titulo) })); img.onerror = () => { capas.delete(o.id); semImg() }; capaDe(o).then(u => u ? img.src = u : semImg()).catch(semImg)
  d.replaceChildren(el('div', {}, img, el('div', {}, el('small', {}, lendo ? 'Continuar lendo' : o.demo ? 'Experimente a dublagem' : ultima ? 'Próxima da série' : 'Comece por aqui'), el('h2', {}, o.titulo), el('p', {}, lendo ? `Página ${o.pagina || 1} de ${o.total} · ${Math.round(a * 100)}%` : o.demo ? 'Uma HQ curta em que cada personagem tem a própria voz.' : [o.serie, C.porExtenso(C.publicada(o)?.d), falta(o)].filter(Boolean).join(' · ')), a ? el('div', { class: 'andamento' }, el('i', { style: `width:${a * 100}%` })) : null),
    el('div', { class: 'acoes' }, lendo ? el('button', { class: 'linha', style: 'min-height:50px', onclick: () => { o.pagina = 1; o.fala = 0; abrirObra(o, true) } }, 'Reler do início') : null, el('button', { class: 'cheio', onclick: () => abrirObra(o, true) }, icone('play'), lendo ? 'Retomar' : 'Dublar'))))
}
async function abrirObra(o, tocar, pag, fala) {
  if (await pedeConta(o, pag, fala)) return L.semAbrir('Falta entrar na sua conta para baixar da nuvem')
  if (pag) { o.pagina = pag; o.fala = fala || 0 }
  A.ligar(); if (L.atual()?.id === o.id) return L.irPagina(o.pagina, o.fala, !!tocar); if (L.atual()) await L.sairLeitor(); else history.pushState({ lendo: 1 }, '')
  await L.abrir(o, diz => arquivoDe(o, diz), () => { document.title = 'VozHQ Dublagem'; desenhar(); nuvemLogo() }); if (L.atual()) { document.title = o.titulo + ' · VozHQ'; if (tocar) L.rodar(); else if (!pag && o.biblia) L.abrirSumario() }
}
addEventListener('popstate', () => { $('tribunal')?.close(); if ($('janela').open) fechar(); if (L.atual()) L.sairLeitor() })
const topo = () => { $('aoTopo').hidden = scrollY < 250 }; addEventListener('scroll', topo, { passive: true })
$('aoTopo').onclick = () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
$('marca').onclick = e => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }) }
function opcoes(o) {
  const t = el('input', { type: 'text', value: o.titulo, id: 'opT' }), s = el('input', { type: 'text', value: o.serie || '', id: 'opS', list: 'series' }), an = el('input', { type: 'text', value: C.porExtenso(C.publicada(o)?.d), id: 'opA', placeholder: 'Ex.: 2001 ou julho de 2001' }), todas = el('input', { type: 'checkbox', checked: false }), fs = el('input', { type: 'text', value: C.fase(o), id: 'opF', placeholder: 'Ex.: Heróis Retornam' }), mg = el('input', { type: 'checkbox', checked: !!o.manga }), es = el('select', { id: 'opE' }, PRATELEIRAS.map(([k, n]) => el('option', { value: k, selected: k === prateleiraDe(o) }, n)))
  janela(o.titulo, el('div', { class: 'pe', style: 'margin:6px 0' }, el('button', { class: 'cheio', onclick: () => { fechar(); abrirObra(o, true) } }, o.visto ? 'Continuar' : 'Dublar'), ET.ehEtiope(o) ? el('button', { class: 'linha', onclick: () => { fechar(); mapaEtiope() } }, 'Mapa animado') : null, el('button', { class: 'linha', onclick: () => { o.pagina = 1; o.fala = 0; o.lido = false; fechar(); abrirObra(o, true) } }, 'Reler do início')),
    el('label', { htmlFor: 'opT' }, 'Título'), t, el('label', { htmlFor: 'opS' }, 'Série'), s, el('datalist', { id: 'series' }, [...new Set(obras.map(x => x.serie))].filter(Boolean).map(v => el('option', { value: v }))), el('label', { htmlFor: 'opA' }, 'Publicação original'), an, el('label', { htmlFor: 'opF' }, 'Fase'), fs, el('p', { class: 'fraco' }, { saga: 'Encontrada pelo nome da história.', nome: 'Ano encontrado no nome ou na pasta.', lida: 'Lida nas páginas da própria revista.', arquivo: 'Informada pelo arquivo.', pessoa: 'Informada por você.' }[C.publicada(o)?.de] || 'Ainda sem data: fica no fim da estante até ser encontrada.'), falta(o) ? el('p', {}, 'Nesta história, ' + falta(o) + '.') : null, (C.grupoDe(o, obras)?.obras.length > 1) ? el('label', { class: 'chave' }, 'Calcular as outras partes, uma por mês', todas) : null, el('label', { class: 'chave' }, 'Mangá, da direita para a esquerda', mg), el('label', { htmlFor: 'opE' }, 'Estante'), es,
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: async () => { const mudou = !!o.manga !== mg.checked; const dt = C.lerData(an.value); if (an.value.trim() && !dt) return recado('Escreva o ano ou o mês e o ano, como “julho de 2001”', 5000)
        const irmas = todas.checked && dt ? C.grupoDe(o, obras).obras.filter(x => x !== o) : [], antes = C.publicada(o)?.d || ''; if (dt !== antes) o.pub = dt ? { d: dt, de: 'pessoa' } : null
        for (const x of irmas) { x.pub = { d: C.somar(dt, C.parte(x) - C.parte(o)), de: 'pessoa' }; x.mexida = Date.now(); await L.salvarObra(x) }
        if (fs.value.trim() !== C.fase(o)) { const g = C.grupoDe(o, obras)?.obras || [o]; for (const x of g) { x.fase = fs.value.trim(); x.mexida = Date.now(); if (x !== o) await L.salvarObra(x) } } if (s.value.trim() !== (o.serie || '')) o.serieFixa = true
        Object.assign(o, { titulo: t.value.trim() || o.titulo, serie: s.value.trim(), manga: mg.checked, mexida: Date.now() }); if (es.value !== prateleiraDe(o)) { if (es.value === 'literatura') o.lit = true; else { if (LIT.ehLiteratura(o)) o.lit = false; if (es.value !== estanteDe(o)) o.estante = es.value } } if (mudou) await banco.apagarFaixa('roteiros', o.id + ':'); await L.salvarObra(o); fechar(); desenhar() } }, 'Salvar'),
      el('button', { class: 'linha', onclick: async () => { o.lido = !o.lido; o.visto ||= Date.now(); await L.salvarObra(o); fechar(); desenhar() } }, o.lido ? 'Marcar como não lida' : 'Marcar como lida'),
      o.demo ? null : el('button', { class: 'linha', onclick: () => ET.ehEtiope(o) ? partilharBiblia() : P.enviarCopia(o, arquivoDe, () => opcoes(o)) }, ET.ehEtiope(o) ? 'Compartilhar por QR code' : 'Enviar uma cópia'),
      o.demo ? null : el('button', { class: 'linha', onclick: () => janela('Tirar da estante?', el('p', {}, `“${o.titulo}” sai deste aparelho, com o roteiro e o elenco dela.${o.caminho ? ' O arquivo na pasta do PC não é apagado.' : ''}`), el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: () => CD.pedir(`Digite a senha para tirar “${o.titulo}” da estante.`, async () => { await remover(o); fechar(); desenhar(); recado('Tirada da estante') }) }, 'Tirar da estante'), el('button', { class: 'linha', onclick: () => opcoes(o) }, 'Voltar'))) }, 'Tirar da estante')))
}
async function remover(o) { if (ET.ehEtiope(o)) await ET.naoRepor(); obras = obras.filter(x => x !== o); if (o.caminho) { const f = new Set(await banco.ler('geral', 'fora') || []); f.add(o.caminho); await banco.salvar('geral', 'fora', [...f]) } for (const l of ['obras', 'arquivos', 'capas']) await banco.apagar(l, o.id); await banco.apagarFaixa('roteiros', o.id + ':'); if (N.ligada()) { await banco.salvar('geral', 'foraNuvem', { ...await banco.ler('geral', 'foraNuvem'), [o.id]: Date.now() }); nuvemLogo() } }

// ───────── importar ─────────
async function impressao(f) { // identifica o mesmo arquivo em qualquer aparelho
  const m = 262144, b = new Blob([f.slice(0, m), f.slice(Math.max(0, f.size - m)), String(f.size)]), d = await b.arrayBuffer()
  if (crypto.subtle) return [...new Uint8Array(await crypto.subtle.digest('SHA-256', d))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('')
  let h = 2166136261, g = 5381; for (const x of new Uint8Array(d)) { h = Math.imul(h ^ x, 16777619); g = (g * 33 + x) | 0 } return (h >>> 0).toString(16) + (g >>> 0).toString(16) + f.size.toString(16)
}
let importando = false
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b)
const lotes = []; let parar = false
/** Pode enviar mais enquanto os primeiros ainda entram: cada envio espera a vez. */
export async function importar(itens) {
  if (importando) { lotes.push(itens); return recado(pl(itens.length, 'arquivo entrou', 'arquivos entraram') + ' na fila de envio', 4000) }
  $('envio').hidden = false; try { await importarLote(itens); while (lotes.length && !parar) await importarLote(lotes.shift()) } finally { lotes.length = 0; parar = false; $('envio').hidden = true; $('envioParar').disabled = false }
}
$('envioParar').onclick = e => { parar = true; e.target.disabled = true; $('aviso').textContent = 'Parando depois deste arquivo' }
async function importarLote(itens) {
  importando = true; let novas = 0; const rep = [], ruins = [], av = $('aviso'); let parou = ''
  try {
    const contar = Object.assign(s => av.textContent = s, { passo(k, n) { const b = $('envioBarra'); b.max = n || 1; b.value = k; pos = n > 1 ? `${k + 1} de ${n} · ` : '' } }); let pos = ''
    for await (const x of expandir(itens, contar)) { if (parar) break
      while (L.atual() && !parar) { av.textContent = pos + 'Em pausa enquanto você lê'; await new Promise(r => setTimeout(r, 1500)) } // a voz precisa da memória toda
      if (x.f && await faltaEspaco(x.f.size)) { parou = 'espaco'; break }
      const nome = x.nome.split('/').pop(); if (x.erro) { console.warn(x.nome, x.erro); ruins.push([nome, x.erro.message]); continue }
      av.textContent = `${pos}Guardando ${nome}` + (novas ? ` · ${pl(novas, 'nova', 'novas')} até agora` : '')
      try { const r = await guardar(x.nome, x.f); if (r.nova) { novas++; if (novas % 6 === 0) desenhar() } else rep.push({ nome, de: r.de.titulo, exata: r.exata, nomeCheio: x.nome, ler: x.ler || (x.f instanceof File ? () => x.f : null) }) } catch (e) { console.warn(x.nome, e); if (/quota/i.test(e.name + e.message)) { parou = 'espaco'; break } if (!await banco.saude()) { parou = 'disco'; break } ruins.push([nome, /password|senha/i.test(e.message) ? 'tem senha' : 'não consegui abrir']) }
    }
  } finally { importando = false }
  banco.persistir(); av.textContent = ''; desenhar(); if (novas) { nuvemLogo(); setTimeout(async () => { await datar(); separar() }, 3000) }
  if (parou) return semEspaco(parou, novas)
  if (!novas && !rep.length && !ruins.length) return recado('Nenhum formato conhecido nessa seleção', 5000)
  if (!rep.length && !ruins.length) return recado(pl(novas, 'história nova na estante', 'histórias novas na estante'), 5000)
  janela(rep.length ? rep.length === 1 ? 'Esta você já tem' : 'Algumas você já tem' : 'Importação concluída', el('p', {}, [novas ? pl(novas, 'nova entrou', 'novas entraram') + ' na estante.' : 'Nada novo entrou.', rep.length ? pl(rep.length, 'repetida ficou', 'repetidas ficaram') + ' de fora. Seu progresso continua guardado.' : ''].join(' ')),
    rep.length ? el('ul', { class: 'repetidas' }, rep.slice(0, 60).map(r => { const li = el('li', {}, el('span', {}, r.nome, el('small', {}, r.exata ? 'Mesmo arquivo de “' + r.de + '”' : 'Mesmo conteúdo de “' + r.de + '”')), r.exata || !r.ler ? null : el('button', { class: 'linha', onclick: async () => { await guardar(r.nomeCheio, await r.ler(), true); li.remove(); desenhar(); nuvemLogo() } }, 'É outra, adicionar')); return li })) : null,
    ruins.length ? [el('h3', {}, 'Não abriram'), el('ul', {}, ruins.slice(0, 40).map(([n, m]) => el('li', {}, n + ': ' + m)))] : null)
}
const gb = n => (n / 1073741824).toFixed(1).replace('.', ',') + ' GB'
const espaco = async () => { try { const e = await navigator.storage.estimate(); return { usado: e.usage || 0, livre: (e.quota || 0) - (e.usage || 0), sabe: !!e.quota } } catch { return { sabe: false } } }
const faltaEspaco = async t => { if (nativoPc || window.VozNativa) return false; const e = await espaco(); return e.sabe && e.livre < t * 1.1 + 4e8 }
async function semEspaco(tipo, novas) {
  const e = await espaco(); janela(tipo === 'espaco' ? 'Acabou o espaço neste aparelho' : 'O navegador não está conseguindo gravar', el('p', {}, (novas ? pl(novas, 'história entrou', 'histórias entraram') + ' antes de parar. ' : '') + 'As que já estão na estante continuam lá.'),
    el('p', {}, e.sabe ? `A estante ocupa ${gb(e.usado)}, e o navegador ainda oferece ${gb(Math.max(0, e.livre))}.` : ''), el('ul', {}, el('li', {}, 'Libere espaço no disco C: e envie o restante de novo. As repetidas ficam de fora sozinhas.'), el('li', {}, 'Para coleções grandes no computador, use o VozHQ.exe com “Ligar uma pasta do PC”: ele lê direto da pasta, sem copiar nada.'), tipo === 'disco' ? el('li', {}, 'Se já houver espaço, feche o app e o navegador por completo e abra outra vez.') : null))
}
async function guardar(nome, blob, forcar) {
  const id = await impressao(blob), ja = obras.find(o => o.id === id)
  if (ja) { if (!ja.caminho && !await banco.ler('arquivos', id)) { await banco.salvar('arquivos', id, blob); ja.arquivo = nome.split('/').pop(); delete ja.so; await L.salvarObra(ja) } return { de: ja, exata: true } }
  const o = { id, ...info(nome), arquivo: nome.split('/').pop(), tamanho: blob.size, adicionada: Date.now() }, d = await abrirArquivo(new File([blob], o.arquivo))
  try { o.total = d.total; o.assina = await assinar(d); if (!forcar) { await assinarAntigas(o); const de = repetida(o); if (de) { if (de.so || de.sumiu) { await banco.salvar('arquivos', de.id, blob); delete de.so; delete de.caminho; de.arquivo = o.arquivo; await L.salvarObra(de) } return { de } } } await banco.salvar('arquivos', id, blob); await capaDaObra(o, d) } finally { d.fechar?.() }
  await banco.salvar('obras', id, o); obras.push(o); const fn = await banco.ler('geral', 'foraNuvem'); if (fn?.[id]) { delete fn[id]; await banco.salvar('geral', 'foraNuvem', fn) } return { nova: true }
}
const repetida = o => obras.find(x => !x.demo && x.id !== o.id && iguais(x.assina, o.assina))
/** Revistas de versões anteriores ganham assinatura quando aparece uma candidata com o mesmo número de páginas. */
async function assinarAntigas(o) { for (const x of obras) if (!x.demo && !LIT.ehLivroDaCasa(x) && !x.assina && !x.so && (!x.total || x.total === o.total)) try { const d = await abrirArquivo(await arquivoDe(x)); try { x.total = d.total; x.assina = await assinar(d) } finally { d.fechar?.() } await L.salvarObra(x) } catch (e) { x.assina = null } }
/** Varre a estante inteira atrás de repetidas que tenham escapado. Só tira depois do seu sim. */
async function varrerRepetidas() {
  if (importando) return recado('Espere o envio terminar para procurar repetidas.', 5000); fechar(); const av = $('aviso'), l = obras.filter(o => !o.demo && !o.so && !o.sumiu && !LIT.ehLivroDaCasa(o)); let k = 0, falhou = 0
  for (const o of l) { k++; if (o.assina && (o.assina.x || Object.values(o.assina.v || {}).some(Boolean))) continue; av.textContent = `Conferindo ${k} de ${l.length}: ${o.titulo}`; try { const d = await abrirArquivo(await arquivoDe(o)); try { o.total = d.total; o.assina = await assinar(d) } finally { d.fechar?.() } await L.salvarObra(o) } catch (e) { falhou++; console.warn('conferir', o.titulo, e) } }
  av.textContent = ''; const fica = [], sai = [] // fica a que você já começou a ler; senão, a mais antiga na estante
  for (const o of [...l].sort((a, b) => !!b.visto - !!a.visto || a.adicionada - b.adicionada)) { const de = fica.find(x => iguais(x.assina, o.assina)); de ? sai.push([o, de]) : fica.push(o) }
  const nota = falhou ? el('p', { class: 'fraco' }, pl(falhou, 'revista não abriu', 'revistas não abriram') + ' para conferir.') : null
  if (!sai.length) return janela('Nenhuma repetida', el('p', {}, `Conferi ${pl(l.length, 'história', 'histórias')} página por página, e todas são diferentes.`), nota)
  janela(pl(sai.length, 'repetida encontrada', 'repetidas encontradas'), el('p', {}, 'Desmarque as que você quiser manter.'), el('ul', { class: 'repetidas' }, sai.map(x => el('li', {}, el('label', {}, el('input', { type: 'checkbox', checked: true, onchange: e => x[2] = !e.target.checked }), ' ' + x[0].titulo, el('small', {}, 'Igual a “' + x[1].titulo + '”'))))), nota,
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: () => { const t = sai.filter(x => !x[2]); CD.pedir('Digite a senha para tirar as repetidas da estante.', async () => { fechar(); for (const [o] of t) await remover(o); desenhar(); recado(pl(t.length, 'repetida saiu', 'repetidas saíram') + ' da estante', 5000) }) } }, 'Tirar as marcadas'), el('button', { class: 'linha', onclick: fechar }, 'Deixar como está')))
}
const deLista = fs => [...fs].map(f => ({ nome: f.webkitRelativePath || f.name, f }))
$('escolherArquivos').onchange = $('escolherPasta').onchange = e => { const l = deLista(e.target.files); e.target.value = ''; fechar(); if (l.length) importar(l) }
function adicionar() {
  const pastaOk = 'webkitdirectory' in document.createElement('input') && !window.VozNativa
  janela('Trazer histórias', el('div', { class: 'trazer' }, el('button', { onclick: () => $('escolherArquivos').click() }, el('b', {}, 'Arquivos'), el('span', {}, 'Um ou vários, avulsos ou compactados')),
    pastaOk || window.VozNativa?.pasta ? el('button', { onclick: () => window.VozNativa?.pasta ? window.VozNativa.pasta() : $('escolherPasta').click() }, el('b', {}, 'Pasta inteira'), el('span', {}, 'Com todas as subpastas')) : null,
    nativoPc ? el('button', { onclick: escolherPastaPc }, el('b', {}, 'Ligar uma pasta do PC'), el('span', {}, 'Acompanha a pasta, sem copiar nada')) : null,
    window.VozNativa ? null : el('button', { id: 'doDrive', onclick: () => meuDrive() }, el('b', {}, 'Buscar no meu Drive'), el('span', {}, 'Livros, documentos, revistas e pastas que já estão lá')),
    !N.podeEntrar ? null : el('button', { onclick: nuvem }, el('b', {}, 'Nuvem'), el('span', {}, N.ligada() ? 'Ligada ao seu Google Drive' : 'Sua estante em qualquer aparelho')),
    el('button', { id: 'receberDireto', onclick: () => DI.digitar(importar) }, el('b', {}, 'Receber de outro aparelho'), el('span', {}, 'Com o código que aparece no aparelho que envia'))),
    el('p', { class: 'fraco', style: 'margin-top:20px' }, 'Leituras: PDF, CBZ, CBR, CB7, CBT, EPUB, FB2, DOCX, TXT e imagens. Pacotes: ZIP, RAR, 7Z, TAR, GZ, BZ2 e XZ, com revistas, livros ou pastas dentro.'), el('p', { class: 'fraco' }, 'Repetidas são reconhecidas pelo conteúdo e ficam de fora, mesmo com outro nome ou formato.'), el('button', { class: 'linha', onclick: varrerRepetidas }, 'Procurar repetidas na estante'))
}

/** Arquivos que a pessoa já tem no Google Drive. Com cadeado ligado, pede a senha antes. */
function meuDrive(liberado) {
  if (CD.ativo() && !liberado) return CD.pedir('Digite a senha para procurar no seu Google Drive.', () => meuDrive(true))
  const ir = () => MD.entrar(N.cliente(), N.cfg.conta); if (MD.pronto()) return MD.abrir(importar, ir)
  if (!N.cliente()) return nuvem()
  janela('Buscar no meu Drive', el('p', {}, 'O Google vai pedir sua permissão para o VozHQ ler os seus arquivos. É só leitura: o app não muda nem apaga nada, e a permissão vence em uma hora.'),
    el('p', {}, 'Se aparecer “O Google não verificou este app”, toque em Avançado e depois em Acessar VozHQ. O aviso é normal em apps pessoais como este.'), el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: ir }, 'Continuar com o Google'), el('button', { class: 'linha', onclick: adicionar }, 'Voltar')))
}

// ───────── nuvem ─────────
let mexeu = Date.now(); for (const t of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(t, () => mexeu = Date.now(), { passive: true })
const elo = { livre: () => !L.atual() && !importando && !$('janela').open && $('bitoca').hidden && Date.now() - mexeu > 10000, obras: () => obras, arquivoDe, repetida, avisar: s => { if (!importando) $('aviso').textContent = s; $('rede').dataset.nuvem = s ? '1' : '' }, desenhar: () => { if (!L.atual()) desenhar() },
  salvar: async (o, nova) => { if (nova) obras.push(o); await banco.salvar('obras', o.id, (({ sumiu, ...c }) => c)(o)) },
  extra: async () => ({ cadeado: CD.dados(), pron: L.minhasPronuncias(), jeitos: L.jeitos(), diccao: DC.memoria(), erradas: DC.marcas(), bitoca: B.memoria(), narrador: localStorage.getItem('vozhq.narrador') }), receberExtra: async x => { CD.receber(x.cadeado); DC.receber(x.diccao); DC.receberMarcas(x.erradas); localStorage.setItem('vozhq.pron', JSON.stringify([...new Map([...(x.pron || []), ...L.minhasPronuncias()])])); L.recarregarPronuncias(); const jt = L.jeitos(); for (const [q, j] of Object.entries(x.jeitos || {})) if (!jt[q] || (j.em || 0) > (jt[q].em || 0)) jt[q] = j; localStorage.setItem('vozhq.jeitos', JSON.stringify(jt)); await B.restaurar(x.bitoca) } }
let tn; const nuvemLogo = (ms = 2500) => { if (!N.pronta()) return; clearTimeout(tn); tn = setTimeout(() => N.sincronizar(elo), ms) }
const soNuvem = () => obras.filter(o => o.so && !o.demo), peso = l => { const b = l.reduce((s, o) => s + (o.tamanho || 0), 0); return b > 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB' }
let guardando = false
/** Baixa da nuvem tudo o que ainda não está aqui. Pode parar e continuar depois. */
async function guardarTudo() {
  if (guardando) return recado('Já estou guardando'); guardando = true; if (N.modo() === 'nuvem') N.mudarModo('ambos')
  let k = 0, pulou = 0; const l = soNuvem(), av = $('aviso')
  try {
    for (const o of l) { k++; if (!obras.includes(o) || !o.so) continue; if (!N.pronta()) throw Error(navigator.onLine ? 'A autorização do Google venceu' : 'Sem internet'); av.textContent = `Guardando ${k} de ${l.length}: ${o.titulo}`; const rot = av.textContent; let f; try { f = await N.trazer(o, v => av.textContent = rot + ' · ' + Math.round(v * 100) + '%') } catch (e) { if (e.login || e.rede) throw e; console.warn('guardar', o.titulo, e); pulou++; continue } if (f.semEspaco) throw Error('o aparelho está sem espaço'); delete o.so; await L.salvarObra(o); if (!L.atual()) desenhar() }
    recado(pulou ? `Pronto. ${pulou} não ${pulou === 1 ? 'veio' : 'vieram'}: o envio no outro aparelho não terminou.` : 'Pronto. A estante inteira está neste aparelho e abre sem internet.', 6000)
  } catch (e) { const f = soNuvem().length; if (/venceu|de novo/.test(e.message) && N.podeEntrar) janela('Continuar guardando', el('p', {}, `Já guardei ${l.length - f} de ${l.length}. A autorização do Google dura uma hora; entre de novo para continuar de onde parou.`), el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: () => { localStorage.setItem('vozhq.guardar', '1'); entrarGoogle() } }, 'Entrar e continuar'))); else recado(`Parei: ${e.message}. Faltam ${f}. Toque em Nuvem para continuar.`, 8000) }
  finally { guardando = false; av.textContent = ''; if (!L.atual()) desenhar() }
}
// ───────── Android: entrar pelo Chrome, com cada etapa na tela ─────────
let espGoogle = null
const andando = (t, d, ...x) => janela('Sua estante', el('div', { class: 'andando', role: 'status' }, el('i'), el('div', {}, el('b', {}, t), el('span', { id: 'andaDet' }, d))), ...x)
const parou = (t, d, ...bt) => janela('Sua estante', el('p', {}, el('b', {}, t)), el('p', {}, d), el('div', { class: 'pe' }, ...bt))
const deNovo = () => el('button', { class: 'cheio', onclick: () => entrarGoogle() }, 'Tentar de novo')
/** No site, o navegador vai e volta sozinho. No app, o Chrome abre por cima e a resposta chega em voltaNuvem. */
function entrarGoogle(id) {
  let url; try { url = N.entrar(id) } catch (e) { return recado(e.message, 6000) } if (!window.VozNativa) return
  clearInterval(espGoogle); let saiu = false, fora = 0, dentro = 0
  const copiar = () => el('button', { class: 'linha', onclick: () => navigator.clipboard.writeText(url).then(() => recado('Endereço copiado. Cole no Chrome.', 6000), () => recado('Não consegui copiar')) }, 'Copiar o endereço')
  andando('Abrindo o Google no Chrome', 'Entre com a sua conta e toque em “Voltar para o VozHQ”.')
  // o Android pode congelar o relógio do app enquanto o Chrome está na frente: a saída é percebida pelo evento
  document.addEventListener('visibilitychange', () => { saiu = true; dentro = 0 }, { once: true })
  espGoogle = setInterval(() => {
    if (document.hidden) { saiu = true; dentro = 0; return } if (saiu) dentro++; else fora++
    if (saiu && dentro === 2) andando('Esperando a resposta do Google', 'Só um instante…')
    if (saiu && dentro === 8) { clearInterval(espGoogle); parou('O Google não confirmou a conta', 'Você voltou sem terminar, ou a resposta se perdeu. Se o Chrome ainda mostra “Voltar para o VozHQ”, toque lá. Se não, tente de novo.', deNovo(), copiar()) }
    if (!saiu && fora === 8) { clearInterval(espGoogle); parou('O Chrome não abriu', 'Tente de novo. Se continuar, copie o endereço, cole no Chrome deste aparelho e entre com a sua conta.', deNovo(), copiar()) }
  }, 1000)
}
/** A conta foi confirmada no Chrome e a resposta voltou para o app. */
window.voltaNuvem = async h => {
  clearInterval(espGoogle); const r = N.receber(h); if (!r) return parou('O Google não liberou o acesso', /error=/.test(h) ? 'A entrada foi cancelada ou recusada.' : 'Marque a permissão do Google Drive quando ele perguntar, e use a tentativa mais recente.', deNovo())
  if (abrirPedida()) { rede(); if (localStorage.getItem('vozhq.guardar')) { localStorage.removeItem('vozhq.guardar'); setTimeout(guardarTudo, 4000) } else nuvemLogo(20000); return }
  rede(); andando('Conta confirmada', 'Procurando a sua estante na nuvem…'); let falha = null, chegou = false
  const cont = localStorage.getItem('vozhq.guardar'), ap = localStorage.getItem('vozhq.aparelhos'); localStorage.removeItem('vozhq.guardar'); localStorage.removeItem('vozhq.aparelhos')
  const mostrar = () => {
    chegou = true; rede(); if (cont) { fechar(); return guardarTudo() } if (ap) return aparelhos()
    const l = soNuvem(), n = obras.filter(o => !o.demo && !o.casa).length
    if (l.length) janela('Sua estante chegou', el('p', {}, `${l.length === 1 ? 'Veio 1 título' : `Vieram ${l.length} títulos`} da sua nuvem. As capas aparecem aos poucos. Quer guardar tudo neste aparelho para ler sem internet?`), el('p', { class: 'fraco' }, `São ${peso(l)}. Use o Wi-Fi e deixe o app aberto.`), el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: () => { fechar(); guardarTudo() } }, 'Guardar tudo'), el('button', { class: 'linha', onclick: fechar }, 'Baixar só quando abrir')))
    else if (n) { fechar(); recado('Sua estante está em dia', 5000) }
    else parou('Esta conta ainda não tem revistas na nuvem', `${N.cfg.conta ? 'Você entrou como ' + N.cfg.conta + '. ' : ''}Confira se é a mesma conta do aparelho em que você enviou as revistas. Se for, abra o VozHQ lá, toque em Nuvem e deixe o envio terminar.`, el('button', { class: 'cheio', onclick: () => { N.sair(); rede(); entrarGoogle() } }, 'Entrar com outra conta'), el('button', { class: 'linha', onclick: fechar }, 'Fechar'))
  }
  await N.sincronizar({ ...elo, avisar: s => { elo.avisar(s); if (!chegou && s && $('andaDet')) $('andaDet').textContent = s + '…' }, chegou: mostrar, falhou: e => falha = e })
  if (!chegou) parou('Não consegui trazer a estante', falha?.message || 'A nuvem não respondeu.', el('button', { class: 'cheio', onclick: () => falha?.login ? entrarGoogle() : voltarBuscar() }, 'Tentar de novo')); rede()
}
const voltarBuscar = async () => { andando('Procurando a sua estante', 'Falando com a nuvem…'); await N.sincronizar({ ...elo, chegou: fechar }); if ($('andaDet')) parou('Ainda não consegui', 'Confira a internet e tente de novo.', el('button', { class: 'cheio', onclick: voltarBuscar }, 'Tentar de novo')) }
/** Confirma quem é a pessoa e manda o instalador deste app para os outros aparelhos dela. */
// ───────── chave da IA: guardar, copiar e levar para os outros aparelhos ─────────
async function provarChave(diz) { diz('Chave aceita. Testando se a IA consegue agir no app'); try { const m = await IA.provar(); diz(`Tudo certo: a IA recebeu uma ordem e executou (${m}). Abra o Bitoca e pergunte “O que você faz?”.`) } catch (e) { diz(`A chave foi aceita, mas o teste não passou: ${e.message}. Os comandos diretos continuam funcionando.`) } }
async function ligarChave(chave, diz) {
  chave = chave.trim(); if (!chave) return diz('Cole a chave primeiro.'); diz('Conferindo a chave')
  try {
    const ms = await IA.listarModelos(chave), ja = IA.cfg(); if (!ms.length) throw Error('Esta chave não liberou nenhum modelo')
    const c = { dirigir: ja.dirigir ?? !!ja.chave, ligada: true, chave, modelos: ms, modelo: ms.includes(ja.modelo) ? ja.modelo : ms[0] }; IA.salvarCfg(c); await provarChave(diz); return c
  } catch (e) { diz(e.message) }
}
function chaveIA() {
  const { chave } = IA.cfg(), st = el('p', { class: 'fraco', role: 'status' }), diz = t => st.textContent = t
  const google = el('a', { class: 'linha', href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener noreferrer' }, chave ? 'Ver minhas chaves no Google' : 'Criar ou achar minha chave no Google')
  if (!chave) {
    const k = el('input', { type: 'password', id: 'colarChave', placeholder: 'Cole a chave aqui', autocomplete: 'off' })
    const colar = async () => { try { const t = (await navigator.clipboard.readText()).trim(); if (!t) throw 0; k.value = t; diz('Colada. Agora toque em Conectar.') } catch { k.focus(); diz('Toque e segure no campo acima e escolha Colar.') } }
    return janela('Chave da IA', el('p', {}, 'Este aparelho ainda não tem a chave.'), el('p', { class: 'fraco' }, 'No aparelho que já tem, toque em Chave da IA e depois em Copiar a chave ou Mostrar QR code.'),
      el('label', { htmlFor: 'colarChave' }, 'Chave do Gemini'), k, st, el('div', { class: 'pe', style: 'margin-top:8px' }, el('button', { class: 'linha', onclick: colar }, 'Colar'), el('button', { class: 'cheio', onclick: async () => { if (await ligarChave(k.value, diz)) k.value = '' } }, 'Conectar'), google))
  }
  const quadro = el('div', { hidden: true }), bQr = el('button', { class: 'linha', onclick: async () => {
    if (!quadro.hidden) { quadro.hidden = true; quadro.replaceChildren(); bQr.textContent = 'Mostrar QR code'; return }
    const { default: qrcode } = await import('../vendor/qrcode.mjs'), q = qrcode(0, 'M'), d = el('div', { class: 'qr qrvivo', role: 'img', 'aria-label': 'QR code com a chave' }); q.addData(chave); q.make(); d.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true })
    quadro.replaceChildren(d, el('p', { class: 'fraco' }, 'Aponte a câmera do outro aparelho e escolha Copiar texto. Não tire foto desta tela.')); quadro.hidden = false; bQr.textContent = 'Esconder QR code'; quadro.scrollIntoView({ block: 'nearest' })
  } }, 'Mostrar QR code')
  janela('Chave da IA', el('p', {}, 'A chave do Gemini está guardada neste aparelho, com final ', el('b', {}, chave.slice(-4)), '.'),
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: async () => diz(await P.copiar(chave) ? 'Chave copiada. Cole no outro aparelho.' : 'Não consegui copiar. Use o QR code.') }, 'Copiar a chave'), bQr), st, quadro,
    el('h3', {}, 'No outro aparelho'), el('ol', {}, el('li', {}, 'Traga a chave: pelo QR code ou mandando para você, no seu próprio e-mail ou WhatsApp.'), el('li', {}, 'Abra o VozHQ e toque em Chave da IA.'), el('li', {}, 'Toque em Colar e em Conectar.')),
    el('p', { class: 'fraco' }, 'A chave vale como uma senha: quem tiver usa o seu limite. Se mandar por mensagem, apague depois.'), google)
}
function aparelhos() {
  const dono = N.ligada(), ap = window.VozNativa, passo = (t, ...x) => [el('h3', {}, t), ...x]
  janela('Meus aparelhos', ...passo('1. Confirme que é você', dono ? el('p', {}, 'Conta confirmada' + (N.cfg.conta ? ': ' + N.cfg.conta : '') + '.') : el('p', {}, 'Entre com a sua conta do Google. É ela que mostra que a estante é sua.'), dono ? null : el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: () => { localStorage.setItem('vozhq.aparelhos', '1'); entrarGoogle() } }, 'Sou eu: confirmar'))),
    ...passo('2. Envie o app para o outro aparelho', el('p', {}, 'Escolha Quick Share (deixe os dois aparelhos perto e com ele ligado), Bluetooth ou WhatsApp. Vai só o app, sem as suas revistas.'), el('div', { class: 'pe' }, el('button', { class: dono ? 'cheio' : 'linha', id: 'enviarApp', disabled: !dono, onclick: () => ap.enviarApp() }, 'Enviar o app'), dono ? null : el('span', { class: 'fraco' }, 'Libera depois do passo 1.'))),
    ...passo('3. No outro aparelho', el('p', {}, 'Abra o arquivo VozHQ.apk, permita a instalação e toque em “Sou eu: trazer minha estante”. Entre com a mesma conta.')))
}
function nuvem() {
  if (!N.podeEntrar) return janela('Nuvem', el('p', {}, 'Para trazer a sua estante do Google Drive, instale o APK mais novo do VozHQ por cima deste. A estante deste aparelho continua.'), el('p', { class: 'fraco' }, 'Outro jeito: abra o endereço do VozHQ no Chrome do celular e toque em “Instalar app”.'))
  const op1 = (m, t, d) => el('label', { class: 'modo' }, el('input', { type: 'radio', name: 'modo', value: m, checked: N.modo() === m, onchange: () => { N.mudarModo(m); if (m !== 'aparelho') { if (!N.ligada()) return nuvem(); nuvemLogo(0) } rede() } }), el('span', {}, el('b', {}, t), el('small', {}, d)))
  const id = el('input', { type: 'text', id: 'nuvemId', placeholder: 'Termina em .apps.googleusercontent.com', value: N.cliente(), autocomplete: 'off' }), ir = () => entrarGoogle(id.value), ult = N.cfg.ultima && new Date(N.cfg.ultima).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
  janela('Onde fica a estante', el('div', { class: 'modos' }, op1('aparelho', 'Só neste aparelho', 'Funciona sem internet e sem conta.'), op1('ambos', 'Aparelho e nuvem', 'Lê offline e continua de onde parou em qualquer lugar.'), op1('nuvem', 'Nuvem, economizando espaço', 'Baixa cada revista quando você abre.')),
    N.ligada() ? [el('p', {}, 'Ligada ao seu Google Drive.' + (ult ? ' Última sincronização: ' + ult + '.' : '')), el('div', { class: 'pe' }, N.pronta() ? el('button', { class: 'cheio', onclick: () => { fechar(); N.sincronizar(elo) } }, 'Sincronizar agora') : el('button', { class: 'cheio', onclick: ir }, 'Entrar de novo'), soNuvem().length ? el('button', { class: 'linha', id: 'guardarTudo', onclick: () => { fechar(); guardarTudo() } }, 'Guardar tudo neste aparelho') : null, el('button', { class: 'linha', onclick: abrirPasta }, 'Abrir minha pasta no Drive'), window.VozNativa ? null : el('button', { class: 'linha', onclick: () => meuDrive() }, 'Buscar no meu Drive'), el('button', { class: 'linha', onclick: () => { N.sair(); nuvem(); rede() } }, 'Desligar')), el('h3', {}, 'Cadeado'), el('p', { class: 'fraco' }, CD.ativo() ? 'Ligado. A senha é pedida para abrir a pasta do Drive e para tirar revistas da estante.' : 'Peça uma senha para abrir a pasta do Drive e para tirar revistas da estante.'), el('div', { class: 'pe' }, CD.controles(nuvem))]
      : [el('p', {}, 'As revistas vão para uma pasta “VozHQ” no seu Google Drive, que oferece 15 GB grátis. Só você acessa, e o app não enxerga seus outros arquivos.'), N.cliente() ? el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: ir }, 'Entrar com o Google')) : [el('label', { htmlFor: 'nuvemId' }, 'Código do Google (uma vez só)'), id, el('div', { class: 'pe', style: 'margin-top:12px' }, el('button', { class: 'cheio', onclick: ir }, 'Entrar com o Google'), el('button', { class: 'linha', onclick: () => ajuda('nuvemcodigo') }, 'Como consigo o código'))]].flat())
}
$('adicionar').onclick = adicionar; $('enviarArquivos').onclick = () => $('escolherArquivos').click(); $('enviarPasta').onclick = () => window.VozNativa?.pasta ? window.VozNativa.pasta() : $('escolherPasta').click(); $('enviarPasta').hidden = !window.VozNativa && !('webkitdirectory' in document.createElement('input'))
let dentro = 0; addEventListener('dragenter', e => { e.preventDefault(); dentro++; $('soltar').hidden = !!L.atual() }); addEventListener('dragleave', () => { if (--dentro <= 0) $('soltar').hidden = true }); addEventListener('dragover', e => e.preventDefault())
addEventListener('drop', async e => {
  e.preventDefault(); dentro = 0; $('soltar').hidden = true; if (L.atual()) return; const out = []
  const andar = async (en, p) => { if (en.isFile) out.push({ nome: p + en.name, f: await new Promise((r, j) => en.file(r, j)) }); else { const rd = en.createReader(); for (;;) { const l = await new Promise((r, j) => rd.readEntries(r, j)); if (!l.length) break; for (const x of l) await andar(x, p + en.name + '/') } } }
  for (const en of [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean)) await andar(en, ''); importar(out.length ? out : deLista(e.dataTransfer.files))
})

// ───────── pasta do PC (app do Windows) ─────────
async function escolherPastaPc() { fechar(); recado('Escolha a pasta na janela do Windows', 8000); const r = await (await fetch('/api/escolher', { method: 'POST', headers: { 'X-VozHQ': '1' } })).json().catch(() => null); if (r?.pasta) { await banco.salvar('geral', 'fora', []); await lerPastaPc(true) } }
const EH_PACOTE = /\.(zip|rar|7z|tar|gz|tgz|bz2|xz|cb7|cbt)$/i
async function lerPastaPc(avisar) {
  try {
    const r = await (await fetch('/api/pasta')).json(); $('pastaPc').hidden = false; if (!r.pasta) return
    $('pastaPc').title = r.pasta; const fora = new Set(await banco.ler('geral', 'fora') || []), tem = new Set(obras.map(o => o.caminho).filter(Boolean)), vivos = new Set(r.arquivos.map(a => a.c)); let novas = 0
    for (const a of r.arquivos) { if (!ACEITOS.test(a.c) || EH_IMG.test(a.c) || EH_PACOTE.test(a.c) || tem.has(a.c) || fora.has(a.c)) continue; const id = 'pc' + a.i, ja = obras.find(o => o.id === id || o.tamanho === a.t && o.arquivo === a.c.split(/[\\/]/).pop()); if (ja) { if (!vivos.has(ja.caminho)) { ja.caminho = a.c; await L.salvarObra(ja); continue } if (ja.id === id) continue } const o = { id, ...info(a.c), arquivo: a.c.split(/[\\/]/).pop(), caminho: a.c, tamanho: a.t, adicionada: Date.now() }; await banco.salvar('obras', id, o); obras.push(o); novas++ }
    obras.forEach(o => o.sumiu = !!o.caminho && !vivos.has(o.caminho)); if (novas || avisar) { desenhar(); recado(novas ? novas + ' histórias encontradas na pasta' : 'Nenhuma história nova na pasta', 5000) }
    const vistos = new Set(await banco.ler('geral', 'pacotesPc') || []), pac = r.arquivos.filter(a => EH_PACOTE.test(a.c) && !vistos.has(a.i)) // pacotes são abertos uma vez só
    if (pac.length && !importando) { await importar(pac.map(a => ({ nome: a.c.replace(/\\/g, '/'), ler: async () => { const q = await fetch('/api/arquivo?c=' + encodeURIComponent(a.c)); if (!q.ok) throw Error('ausente'); return q.blob() } }))); await banco.salvar('geral', 'pacotesPc', [...vistos, ...pac.map(a => a.i)]) }
  } catch (e) { console.warn('pasta do PC', e) }
}
$('pastaPc').onclick = () => janela('Pasta do PC', el('p', {}, $('pastaPc').title || 'Nenhuma pasta ligada ainda.'), el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: escolherPastaPc }, $('pastaPc').title ? 'Trocar a pasta' : 'Escolher a pasta'), $('pastaPc').title ? el('button', { class: 'linha', onclick: () => { fechar(); lerPastaPc(true) } }, 'Procurar novidades') : null))

// ───────── estudo em segundo plano (pedido ao Bitoca) ─────────
let estudo = false
async function estudarColecao() {
  if (estudo) { estudo = false; return { t: 'Parei de estudar. O que já li está guardado.' } } estudo = true
  ;(async () => { let n = 0; for (const o of obras.filter(o => !o.demo && !o.so).sort((a, b) => (b.visto || 0) - (a.visto || 0))) { let d; try { d = await abrirArquivo(await arquivoDe(o)); o.total = d.total; for (let p = 1; p <= d.total && estudo; p++) { while (estudo && L.atual()) await new Promise(r => setTimeout(r, 2500)); if (!estudo) break; $('aviso').textContent = `Bitoca estudando ${o.titulo}, página ${p} de ${d.total}`; await L.roteiroDe(o, d, p); n++ } } catch (e) { console.warn('estudo', o.titulo, e) } finally { d?.fechar?.() } if (!estudo) break } $('aviso').textContent = ''; estudo = false; await B.estudar(); recado(`Bitoca estudou ${n} páginas`) })()
  return { t: 'Vou ler as páginas em segundo plano, começando pelas suas leituras recentes. Leva alguns segundos por página e eu espero quando você abre uma revista.', op: [['Parar de estudar', estudarColecao]] }
}

// ───────── janelas ─────────
const chave = (rot, v, f) => el('label', { class: 'chave' }, rot, el('input', { type: 'checkbox', checked: v, onchange: e => f(e.target.checked, e.target) }))
const regua = (rot, v, min, max, fmt, f) => { const o = el('output', {}, fmt(v)); return el('div', { class: 'regua' }, el('span', {}, rot), el('input', { type: 'range', min, max, step: .01, value: v, 'aria-label': rot, oninput: e => { f(+e.target.value); o.textContent = fmt(+e.target.value); guardarOp() } }), o) }
const por = v => Math.round(v * 100) + '%'
export function ajustes() {
  const ia = IA.cfg(), k = el('input', { type: 'password', id: 'iaChave', value: ia.chave || '', placeholder: 'Cole a chave do Google AI Studio', autocomplete: 'off' }), sel = el('select', { id: 'iaModelo', 'aria-label': 'Modelo' }, (ia.modelos || (ia.modelo ? [ia.modelo] : [])).map(m => el('option', { selected: m === ia.modelo }, m))), st = el('p', { class: 'fraco' })
  const diz = t => st.textContent = t, conectar = async () => { const c = await ligarChave(k.value, diz); if (c) sel.replaceChildren(...c.modelos.map(m => el('option', { selected: m === c.modelo }, m))) }, provarIA = () => provarChave(diz)
  sel.onchange = () => { IA.salvarCfg({ ...IA.cfg(), modelo: sel.value }); provarIA() }
  janela('Ajustes', regua('Volume', op.volume ?? 1, 0, 1.5, v => v ? por(v) : 'Mudo', v => L.porVolume(v)), regua('Ritmo', op.ritmo, .8, 1.3, v => pct(v) + '×', v => op.ritmo = v), regua('Interpretação', op.atuacao, 0, 1.4, por, v => op.atuacao = v), regua('Trilha de cinema', op.trilha, 0, 1, v => v ? por(v) : 'Desligada', v => op.trilha = v), regua('Luz da sala', op.escuro, 0, .92, por, v => op.escuro = v),
    chave('Um narrador só nos livros', op.umNarrador !== false, v => { op.umNarrador = v; guardarOp() }), chave('Virar a página e seguir dublando', op.continuo, v => { op.continuo = v; guardarOp() }), chave('Bitoca pesquisa na internet', localStorage.getItem('vozhq.bitocaweb') !== '0', v => localStorage.setItem('vozhq.bitocaweb', v ? '1' : '0')), chave('Voz em qualidade máxima (mais lenta para preparar)', op.passos > 6, v => { op.passos = v ? 10 : 5; guardarOp() }),
    el('h3', {}, 'Voz do Bitoca'), el('div', { class: 'pe', style: 'margin-top:8px' }, el('select', { id: 'vozDoBitoca', 'aria-label': 'Voz do Bitoca', onchange: e => localStorage.setItem('vozhq.bitocaquem', e.target.value) }, DUBLADORES.filter(d => !d.efeito).map(d => el('option', { value: d.id, selected: d.id === B.vozDele() }, d.nome + ', ' + d.desc.toLowerCase()))), el('button', { class: 'linha', onclick: () => B.falar({ t: 'Oi, eu sou o Bitoca! Pode perguntar que eu respondo falando.' }) }, 'Ouvir')),
    chave('Leitura leve, para aparelho lento', L.leve(), v => { op.leve = v; guardarOp() }), el('p', { class: 'fraco' }, 'Lê a página mais rápido e trava menos. Acerta um pouco menos quem fala. Liga sozinha quando o aparelho demora.'),
    el('h3', { id: 'cerebro' }, 'Cérebro de IA do Bitoca'), el('p', { class: 'fraco' }, 'Sem isto, ele já obedece comandos diretos. Com o Gemini, do Google, ele entende pedidos livres, planeja e executa vários passos. Vão para o Google o seu pedido, os títulos e as falas que ele consultar e o que você ensinou a ele. No plano grátis, o Google pode usar esses dados para melhorar os produtos dele.'), el('a', { class: 'linha', href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener noreferrer', style: 'display:inline-flex;align-items:center;margin:4px 0 12px;text-decoration:none' }, 'Criar minha chave no Google'),
    [el('label', { htmlFor: 'iaChave' }, 'Chave do Gemini'), k, sel, st, el('div', { class: 'pe', style: 'margin-top:8px' }, el('button', { class: 'cheio', onclick: conectar }, 'Conectar'), ia.ligada ? el('button', { class: 'linha', onclick: provarIA }, 'Testar') : null, ia.ligada ? el('button', { class: 'linha', onclick: () => { IA.salvarCfg({ ...IA.cfg(), ligada: false }); ajustes(); recado('IA desligada') } }, 'Desligar IA') : ia.chave ? el('button', { class: 'linha', onclick: () => { IA.salvarCfg({ ...IA.cfg(), ligada: true }); ajustes() } }, 'Religar') : null), el('p', { class: 'fraco' }, 'Toque no botão acima, entre com a sua conta, crie a chave, copie e cole aqui. Ela fica só neste aparelho. Não mostre a ninguém.'), ia.chave ? el('button', { class: 'linha', style: 'margin:4px 0 12px', onclick: chaveIA }, 'Levar a chave para outro aparelho') : null, el('p', { class: 'fraco' }, 'A opção abaixo usa o mesmo limite do Bitoca, uma vez por página nova.'), chave('IA também descobre quem fala nas HQs (envia as páginas ao Google)', ia.dirigir ?? !!ia.chave, v => IA.salvarCfg({ ...IA.cfg(), dirigir: v }))],
    el('h3', {}, 'Levar para outro aparelho'), el('p', { class: 'fraco' }, 'A cópia leva progresso, elenco, roteiros e pronúncias. Os arquivos das HQs não vão junto: adicione os mesmos no outro aparelho e tudo se encaixa.'), el('div', { class: 'pe', style: 'margin-top:8px' }, el('button', { class: 'linha', onclick: exportarCopia }, 'Salvar cópia'), el('button', { class: 'linha', onclick: () => $('escolherCopia').click() }, 'Restaurar cópia')))
}
async function exportarCopia() { const rot = {}; for (const c of await banco.chaves('roteiros')) rot[c] = await banco.ler('roteiros', c); const o = { vozhq: 1, obras: await banco.todos('obras'), roteiros: rot, pron: L.minhasPronuncias(), erradas: DC.marcas(), op, narrador: localStorage.getItem('vozhq.narrador'), bitoca: B.memoria() }; baixar(new Blob([JSON.stringify(o)], { type: 'application/json' }), 'VozHQ-copia-' + new Date().toISOString().slice(0, 10) + '.json') }
$('escolherCopia').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const c = JSON.parse(await f.text()); if (c.vozhq !== 1 || !Array.isArray(c.obras)) throw Error('Este arquivo não é uma cópia do VozHQ'); for (const o of c.obras) { if (typeof o.id !== 'string') continue; const ja = obras.find(x => x.id === o.id || x.tamanho === o.tamanho && x.arquivo === o.arquivo), id = ja?.id || o.id; if (!ja || (o.visto || 0) >= (ja.visto || 0)) { const n = { ...o, id, caminho: ja?.caminho }; await banco.salvar('obras', id, n); for (const [k, r] of Object.entries(c.roteiros || {})) if (k.startsWith(o.id + ':')) await banco.salvar('roteiros', id + k.slice(o.id.length), r) } } localStorage.setItem('vozhq.pron', JSON.stringify([...new Map([...(c.pron || []), ...L.minhasPronuncias()])])); Object.assign(op, c.op || {}); guardarOp(); DC.receberMarcas(c.erradas); await B.restaurar(c.bitoca); if (c.narrador) localStorage.setItem('vozhq.narrador', c.narrador); L.recarregarPronuncias(); await carregar(); fechar(); recado('Cópia restaurada', 5000) } catch (e) { recado('Não restaurei: ' + e.message, 6000) } }

function dicionario(palavra) {
  let ps = L.minhasPronuncias(); const grava = () => { localStorage.setItem('vozhq.pron', JSON.stringify(ps)); L.recarregarPronuncias() }
  const esc = el('input', { type: 'text', placeholder: 'Está escrito', 'aria-label': 'Como está escrito', id: 'dEsc' }), fal = el('input', { type: 'text', placeholder: 'Se fala', 'aria-label': 'Como se fala', id: 'dFal' }), ouvir = (t, x) => { if (!t) return; A.ligar(); if (!A.estado.vozPronta) recado('Aquecendo o estúdio…', 8000); L.prepararTexto().then(() => { const f = { texto: t, quem: 'Narrador', emocao: 'Natural', forca: .5 }; return A.dublar(A.preparar(f, { voz: x?.voz || 'augusto' }, x ? { ...op, leitura: x.leitura } : op), f) }).catch(e => recado(e.message)) }
  const lista = el('div'), des = () => lista.replaceChildren(...ps.map(([a, b]) => el('div', { class: 'dic', style: 'grid-template-columns:1fr 1fr 48px 48px' }, el('b', {}, a), el('span', {}, b), el('button', { class: 'ic', 'aria-label': 'Ouvir ' + a, onclick: () => ouvir(b) }, icone('play')), el('button', { class: 'ic', 'aria-label': 'Apagar ' + a, onclick: () => { ps = ps.filter(p => p[0] !== a); grava(); des() } }, icone('x'))))); des()
  const pegar = (a, b) => { esc.value = a; fal.value = b || ''; $('conteudo').scrollTop = 0; fal.focus() }, linhaBit = x => el('div', { class: 'dic', style: 'grid-template-columns:1fr 1fr 48px 48px' }, el('b', {}, x.w), el('span', {}, x.f || ''), el('button', { class: 'ic', 'aria-label': 'Ouvir ' + x.w, onclick: () => ouvir(x.w) }, icone('play')), el('button', { class: 'ic', 'aria-label': 'Corrigir ' + x.w, onclick: () => pegar(x.w, x.f) }, icone('lapis')))
  const sei = DC.aprendidas(), duv = DC.duvidas(), bit = el('div'), desBit = () => bit.replaceChildren(...(duv.length ? [el('h3', {}, 'O Bitoca tem dúvida'), el('p', { class: 'fraco' }, 'Apareceram nas suas revistas. Ouça: se estiver boa, confirme; se não, ensine.'), ...duv.slice(0, 30).map(x => { const n = linhaBit(x); n.children[1].replaceWith(el('button', { class: 'linha', onclick: () => { DC.aprovar(x.k); duv.splice(duv.indexOf(x), 1); desBit() } }, 'Está certa')); return n })] : []), ...(sei.length ? [el('h3', {}, `Aprendidas lendo (${sei.length})`), ...sei.slice(0, 80).map(linhaBit)] : [])); desBit()
  let marca = null; const errs = el('div'), desErr = () => {
    const l = DC.erradas(); if (!l.length) return errs.replaceChildren()
    const texto = () => 'Palavras que o VozHQ falou errado:\n' + l.map(x => `- "${x.ps.join(' ')}" (${x.obra}, pág. ${x.pag})`).join('\n')
    errs.replaceChildren(el('h3', {}, `Você marcou (${l.length})`), el('p', { class: 'fraco' }, 'Toque na palavra que saiu errada. As últimas ouvidas estão em destaque.'), ...l.slice(0, 60).map(x => el('div', { class: 'errada' }, el('small', {}, `${x.obra}, página ${x.pag}`), el('p', {}, ...x.ps.flatMap((w, k) => { const p = w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ''); return [k ? ' ' : '', p ? el('button', { class: k >= x.ps.length - 4 ? 'perto' : '', onclick: () => { marca = { k: x.k, w: p.toLowerCase(), x }; pegar(p, ps.find(y => y[0].toLowerCase() === p.toLowerCase())?.[1]) } }, w) : w] })), el('div', {}, el('button', { class: 'linha', onclick: () => ouvir(x.ps.join(' '), x) }, 'Ouvir'), el('button', { class: 'linha', onclick: () => { DC.resolver(x.k); desErr() } }, 'Tirar da lista')))),
      el('button', { class: 'linha', onclick: () => navigator.clipboard.writeText(texto()).then(() => recado('Lista copiada'), () => recado('Não consegui copiar')) }, 'Copiar a lista'))
  }; desErr()
  if (palavra) { esc.value = palavra; setTimeout(() => fal.focus()) }
  janela('Pronúncia', el('p', {}, 'Ensine como se fala um nome. Exemplo: Blake se fala “Bleique”.'), el('div', { class: 'dic', style: 'border:0' }, esc, fal, el('button', { class: 'linha', onclick: () => ouvir(fal.value.trim() || esc.value.trim(), marca?.x) }, 'Ouvir'), el('button', { class: 'cheio', onclick: () => { const a = esc.value.trim(), b = fal.value.trim(); if (!a || !b) return recado('Preencha os dois campos'); ps = [[a, b], ...ps.filter(p => p[0].toLowerCase() !== a.toLowerCase())]; grava(); des(); if (marca?.w === a.toLowerCase()) { DC.resolver(marca.k, b); desErr() } marca = null; esc.value = fal.value = ''; recado(`Aprendi: ${a} se fala “${b}”`) } }, 'Ensinar')), errs, lista, ps.length ? null : el('p', { class: 'fraco' }, 'Os nomes de heróis, vilões e lugares mais comuns já vêm ensinados.'), bit, el('div', { class: 'pe' }, el('button', { class: 'linha', onclick: () => fonemas() }, 'Abrir o Guia dos fonemas')))
}
// ───────── guia dos fonemas: um documento comum da estante ─────────
async function guiaDosFonemas() { const r = await fetch('./demo/guia-dos-fonemas.pdf'); if (!r.ok) throw Error('guia indisponível'); const x = await guardar('guia-dos-fonemas.pdf', await r.blob(), true), o = x.de || obras.at(-1); Object.assign(o, { titulo: 'Guia dos fonemas', serie: '', serieFixa: true, estante: 'doc', casa: true, pub: { d: '2026-12', de: 'arquivo' }, mexida: Date.now() }); await L.salvarObra(o); await banco.salvar('geral', 'guiaFonemas', 1); desenhar(); return o }
/** Abre o guia; se você o tirou da estante, traz de volta. */
async function fonemas() { try { const o = obras.find(o => o.casa) || await guiaDosFonemas(); fechar(); abrirObra(o) } catch (e) { recado('Não consegui abrir o guia: ' + e.message, 6000) } }
/** Na primeira vez, o guia entra sozinho na estante de documentos. */
async function porGuia() { if (importando || L.atual()) return setTimeout(() => porGuia().catch(() => {}), 15000); if (await banco.ler('geral', 'guiaFonemas') || obras.some(o => o.casa)) return; await guiaDosFonemas() }
/** A Bíblia que vem no app; se foi tirada da estante, volta. */
async function biblia() { const o = await ET.porNaEstante(obras, true); fechar(); if (L.atual()?.id !== o.id) await abrirObra(o); else L.abrirSumario(); return o }
const mapaEtiope = () => ET.mapa(async (livro, cap) => { if (!L.lugarNoSumario(livro, cap)) await biblia(); const p = L.lugarNoSumario(livro, cap); if (!p) return false; L.fecharCasa(); await L.irPagina(p, 0) }, { parar: () => L.parar(), calar: () => A.parar(), narrar: (t, x) => L.narrarMapa(obras.find(ET.ehEtiope), t, x), ligar: () => A.ligar() })
L.ligarMapa(mapaEtiope)
const partilharBiblia = () => P.compartilharBiblia(janela, async () => { const o = await ET.porNaEstante(obras, true); P.enviarCopia(o, arquivoDe, partilharBiblia) }).catch(e => recado('Não consegui abrir: ' + e.message, 6000))
L.ligarPartilha(partilharBiblia)
const literatura = () => { fechar(); if (L.atual()) L.sairLeitor(); verEstante('literatura'); scrollTo({ top: $('estantes').offsetTop - 80 }) }
const tribunal = async caso => { const T = await import('./tribunal.js'); return T.abrir({ caso, obras: () => obras, abrirObra: o => abrirObra(o) }) }
const ACOES = { literatura, tribunal: c => tribunal(typeof c === 'string' ? c : ''), biblia: () => biblia(), mapaetiope: () => { fechar(); mapaEtiope() }, repetidas: () => varrerRepetidas(), atualizar: () => novidades(), nuvem: () => nuvem(), meudrive: () => meuDrive(), personagens: () => personagens(), receber: () => DI.digitar(importar), adicionar, ajustes: () => ajustes(), dicionario: w => dicionario(typeof w === 'string' ? w : ''), fonemas: () => fonemas(), apk: () => baixarApk(), novidades: () => novidades(), ajuda: () => ajuda(), cerebro: () => { ajustes(); $('cerebro').scrollIntoView(); }, historico: () => { fechar(); if (L.atual()) L.sairLeitor(); ver = 'lendo'; desenhar() }, bitoca: () => { fechar(); B.abrirPainel() } }
function ajuda(abrir) {
  const lista = el('div'), b = el('input', { type: 'search', id: 'guiaBusca', placeholder: 'Buscar no guia', 'aria-label': 'Buscar no guia', oninput: () => des() })
  const item = (g, aberto) => el('details', { open: aberto }, el('summary', {}, g.t, g.desde === VERSAO ? el('span', { class: 'novo' }, 'Novo') : null), g.p ? el('p', {}, g.p) : null, g.passos ? el(g.id === 'bitoca' ? 'ul' : 'ol', {}, g.passos.map(p => el('li', {}, p))) : null, g.acao ? el('button', { class: 'linha', style: 'margin-bottom:16px', onclick: () => ACOES[g.acao]() }, 'Me leva lá') : null)
  const des = () => { const q = normal(b.value.trim()).split(/\s+/).filter(Boolean), l = GUIA.filter(g => { const t = normal([g.t, g.p, g.k, ...(g.passos || [])].join(' ')); return q.every(w => t.includes(w)) }); lista.replaceChildren(...(q.length ? l.length ? l.map((g, i) => item(g, !i)) : [el('p', {}, 'Nada no guia com essas palavras. '), el('button', { class: 'linha', onclick: () => { const t = b.value; ACOES.bitoca(); B.enviar(t) } }, 'Perguntar ao Bitoca')] : [...new Set(GUIA.map(g => g.cat))].map(c => el('section', {}, el('h3', {}, c), GUIA.filter(g => g.cat === c).map(g => item(g)))))) }
  janela('Guia de ajuda', el('p', { class: 'fraco' }, `Escrito para a versão ${VERSAO}. Muda junto com o app.`), b, lista, el('p', { class: 'fraco', style: 'margin-top:24px' }, 'Literatura: textos em domínio público, parte deles do Wikisource (CC BY-SA 4.0), com a grafia atualizada. Dicionário de época: Cândido de Figueiredo, 1913, pelo Dicionário Aberto (CC BY-SA 2.5 PT). Voz: Supertonic 3 (Supertone). Leitura de texto: PaddleOCR. Vocabulário: wordfreq. PDF.js, JSZip, node-unrar-js, libarchive.js e ONNX Runtime. Reconhecimento de personagens: TinyCLIP (Microsoft). Biblioteca do Bitoca: Wikipédia em português (CC BY-SA 4.0) e fichas do FiveThirtyEight (CC BY 4.0), a partir das wikis da Marvel e da DC. Fontes Anton e Barlow.')); if (typeof abrir === 'string') b.value = GUIA.find(g => g.id === abrir)?.t || ''; des()
}
const novidades = () => { localStorage.setItem('vozhq.vista', VERSAO); $('versao').classList.remove('nova'); janela('Novidades', el('p', { class: 'fraco' }, 'Você está na versão ' + VERSAO + '.'), el('button', { class: 'cheio', onclick: procurarNova }, 'Procurar atualização'), el('a', { class: 'linha', id: 'irSegura', href: './segura/index.html' }, 'Abrir a versão de segurança'), el('p', { class: 'fraco' }, 'É a versão anterior, já aprovada pelo uso. Abre a mesma estante, e nada é apagado.'), NOVIDADES.map(n => [el('h3', {}, `${n.v}: ${n.t}`), el('p', { class: 'fraco' }, n.data), el('ul', {}, n.itens.map(x => el('li', {}, x)))]).flat()) }
function vozes() {
  const fala = { m: 'Eu avisei: esta cidade tem quem a proteja.', f: 'Fique perto de mim. Vamos sair daqui juntos!' }, grupo = g => el('div', { class: 'vozes' }, DUBLADORES.filter(d => d.genero === g).map(d => el('div', { class: 'voz' }, el('button', { class: 'ouvir', 'aria-label': 'Ouvir ' + d.nome, onclick: () => testar(d) }, icone('play')), el('div', {}, el('b', {}, d.nome), el('small', {}, d.desc)))))
  const testar = d => { A.ligar(); if (!A.estado.vozPronta) recado('Aquecendo o estúdio…', 8000); const f = { texto: fala[d.genero], quem: d.nome, emocao: 'Natural', forca: .6 }; L.prepararTexto().then(() => A.dublar(A.preparar(f, { voz: d.id }, op), f)).catch(e => recado(e.message)) }
  janela('Elenco de vozes', el('p', {}, 'Todas já estão no aparelho e funcionam sem internet. Para trocar a voz de um personagem, toque no rosto dele durante a leitura.'), el('h3', {}, 'Masculinas'), grupo('m'), el('h3', {}, 'Femininas'), grupo('f'))
}
/** Lista de quem o app conhece; o botão de cada um fala com a voz e a personalidade dele. */
const personagens = () => listaPers({ obras: () => obras, jeitos: L.jeitos, ouvir: x => { A.ligar(); if (!A.estado.vozPronta) recado('Aquecendo o estúdio…', 8000); const f = comJeito({ texto: x.d.genero === 'f' ? 'Fique perto de mim. Vamos sair daqui juntos!' : 'Eu avisei: esta cidade tem quem a proteja.', quem: x.nome, emocao: 'Natural', forca: .6 }, L.jeitos()[x.nome], x.g); L.prepararTexto().then(() => A.dublar(A.preparar(f, { voz: x.d.id, tom: tomDe(x.nome), ritmo: 1 }, op), f)).catch(e => recado(e.message)) } })
let convite; addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; $('instalar').hidden = false }); $('instalar').onclick = () => { convite?.prompt(); $('instalar').hidden = true }
// ───────── atualização ─────────
const botaoNova = () => { const b = $('atualizar'); b.hidden = !AT.nova; if (AT.nova) b.textContent = 'Atualizar para ' + AT.nova.versao }
const verNova = () => navigator.onLine ? AT.procurar().then(botaoNova).catch(() => {}) : 0
async function atualizarApp() {
  if (importando) return recado('Espere o envio terminar, ou toque em Parar, e atualize em seguida.', 6000); const b = $('atualizar'), t = b.textContent; b.disabled = true; b.textContent = 'Atualizando'
  try { const r = await AT.aplicar(p => b.textContent = 'Atualizando ' + Math.round(p * 100) + '%'); if (r === 'apk') baixarApk(); else if (r === 'pc') janela('Atualizar o VozHQ', el('p', {}, 'Seu VozHQ.exe é de uma versão sem atualização automática. Baixe o pacote novo do Windows uma vez; os próximos chegam por este botão.')) } catch (e) { recado('Não consegui atualizar: ' + e.message, 7000) } finally { b.disabled = false; b.textContent = t }
}
async function baixarApk() {
  const pe = el('div', { class: 'pe' }, 'Procurando o arquivo…')
  janela('VozHQ para Android', el('p', {}, 'O mesmo arquivo serve no celular e no tablet, com Android 8 ou mais novo. Quem já tem o app instala por cima, e a estante continua.'), el('p', { class: 'fraco' }, 'São cerca de 250 MB: use o Wi-Fi. Depois de instalado, o botão Atualizar troca a versão com um toque.'), pe)
  const url = await AT.apkNoSite().catch(() => ''); pe.replaceChildren(url ? el('a', { class: 'cheio', href: url }, 'Baixar o APK') : el('span', {}, 'O arquivo ainda não está no site. Peça a quem compartilhou o VozHQ com você.'))
}
$('trazerEstante').onclick = () => entrarGoogle()
$('atualizar').onclick = atualizarApp
const procurarNova = async e => { const b = e.target; b.disabled = true; try { await AT.procurar(); botaoNova(); if (AT.nova) { fechar(); atualizarApp() } else b.textContent = 'Você já tem a mais recente' } catch { b.textContent = 'Sem internet agora' } }
const JANELAS = { nuvem, aparelhos, chaveia: chaveIA, vozes, personagens, dicionario: () => dicionario(), ajustes, ajuda, novidades, compartilhar: () => P.compartilhar(janela) }
document.addEventListener('click', e => { const b = e.target.closest('[data-abrir]'); if (b) JANELAS[b.dataset.abrir](); const v = e.target.closest('[data-ver]'); if (v) { ver = v.dataset.ver; desenhar() } })
$('bAjustes').onclick = () => { L.parar(); ajustes() }
$('janela').querySelector('.fechar').onclick = fechar; $('janela').addEventListener('click', e => { if (e.target === $('janela')) fechar() }); $('janela').addEventListener('close', () => { if ($('janela').contains($('recado'))) document.body.append($('recado')); if (!L.depurar().tocando) A.parar() })
let tb; $('busca').oninput = () => { clearTimeout(tb); tb = setTimeout(desenhar, 160) }
const irPasta = () => open(N.enderecoPasta(), '_blank', 'noopener,noreferrer'), abrirPasta = () => CD.ativo() ? CD.pedir('Digite a senha para abrir a sua pasta no Google Drive.', irPasta) : CD.criar(irPasta)
CD.ligar({ conta: () => N.cfg.conta || '', mudou: () => nuvemLogo(300) })
$('pastaNuvem').onclick = abrirPasta
const rede = () => { $('bAparelhos').hidden = !window.VozNativa?.enviarApp; $('chamada').hidden = N.ligada() || !N.podeEntrar || !N.cliente() || nativoPc || obras.some(o => !o.demo && !o.casa); $('pastaNuvem').hidden = !N.ligada(); $('rede').textContent = !navigator.onLine ? 'Sem internet, funcionando normal' : N.ligada() && N.modo() !== 'aparelho' ? N.pronta() ? 'Nuvem ligada' : 'Nuvem: entrar de novo' : 'Estante neste aparelho'; $('rede').onclick = nuvem }; addEventListener('online', rede); addEventListener('offline', rede); rede()

// ───────── início ─────────
async function carregar() {
  capas.clear(); obras = await banco.todos('obras')
  for (const o of obras) if (/espantoso/i.test(o.titulo + o.serie) && /espantoso/i.test(o.arquivo || '')) { o.titulo = nomeBr(o.titulo); o.serie = nomeBr(o.serie); banco.salvar('obras', o.id, o).catch(() => {}) }
  try { const d = await (await fetch('./demo/obra.json')).json(); const prog = await banco.ler('geral', 'demo') || {}; for (const [k, r] of Object.entries(d.roteiros)) if (!await banco.ler('roteiros', k)) await banco.salvar('roteiros', k, r); obras.push({ ...d.obra, ...prog, demo: true }) } catch (e) { console.warn('demo', e) }
  await ET.porNaEstante(obras).catch(e => console.warn('bíblia', e))
  await LIT.porNaEstante(obras).catch(e => console.warn('literatura', e))
  desenhar()
}
// arquivos compartilhados pelo Android ou por "abrir com"
window.receberArquivos = lista => { fechar(); importar(lista.map(x => ({ nome: x.nome, ler: async () => { const r = await fetch(x.url); if (!r.ok) throw Error('Arquivo indisponível'); return r.blob() } }))) }
window.voltarNativo = () => { const t = $('tribunal'); if (t?.open) { t.close(); return true } if ($('janela').open) { fechar(); return true } if (!$('bitoca').hidden) { B.fecharPainel(); return true } if (L.atual()) { history.back(); return true } return false }
window.launchQueue?.setConsumer?.(async p => { if (p.files?.length) importar(await Promise.all(p.files.map(async h => ({ nome: h.name, f: await h.getFile() })))) })
window.VozHQ = { N, B, L, A, op, importar }
const doDrive = MD.receber(), voltou = !doDrive && N.receber(), saindo = !doDrive && !voltou && N.renovar()
await carregar(); rede()
if (voltou) setTimeout(abrirPedida, 600)
await B.iniciar({ chaveia: () => chaveIA(), colarChave: t => { chaveIA(); const k = $('colarChave'); if (k) k.value = t }, aparelhos: () => aparelhos(), vozes: () => vozes(), compartilhar: () => P.compartilhar(janela), procurarNova: async () => { try { await AT.procurar(); botaoNova(); if (AT.nova) { fechar(); atualizarApp() } else recado('Você já tem a versão mais recente: ' + VERSAO) } catch { recado('Sem internet agora') } }, filtrar: (l, nome) => { if (L.atual()) L.sairLeitor(); so = { ids: new Set(l.map(o => o.id)), nome }; estante = ''; ver = 'tudo'; pasta = ''; $('busca').value = nome; desenhar(); scrollTo({ top: $('estantes').offsetTop - 80 }) }, redesenhar: () => L.atual() || desenhar(), obras: () => obras, capa: capaDe, abrir: (o, p, j) => abrirObra(o, p === undefined || !p, p, j), buscar: t => { if (L.atual()) L.sairLeitor(); $('busca').value = t; desenhar() }, estudarColecao, estante: k => { if (L.atual()) L.sairLeitor(); verEstante(k) }, ...ACOES })
setTimeout(() => B.estudar(), 4000); if (nativoPc) lerPastaPc().then(() => nuvemLogo(500)); else nuvemLogo(500)
const instalar = () => { if (!convite) return false; convite.prompt(); return true }
if (!P.chegouBiblia(janela, fechar, { instalar, abrir: () => biblia().catch(e => recado(e.message, 6000)) })) P.boasVindas(janela, fechar, { vazia: !obras.some(o => !o.demo && !o.casa), adicionar, instalar })
setTimeout(async () => { await datar(); separar() }, 6000); setInterval(() => { N.retomar(elo); rede() }, 15000)
addEventListener('visibilitychange', () => nuvemLogo(document.hidden ? 0 : 1500)); addEventListener('online', () => nuvemLogo())
setTimeout(() => porGuia().catch(e => console.warn('guia', e)), 5000)
const chegada = () => { const c = DI.doLink(); if (c) DI.receber(c, importar) }; chegada(); addEventListener('hashchange', chegada)
if (doDrive) setTimeout(() => meuDrive(true), 300)
if (voltou === 'nova') recado('Nuvem ligada. Sua estante está sendo enviada.', 6000)
if (navigator.serviceWorker && !nativoPc && !window.crossOriginIsolated && !sessionStorage.getItem('vozhq.recarga')) navigator.serviceWorker.addEventListener('controllerchange', () => { if (L.atual() || importando) return; sessionStorage.setItem('vozhq.recarga', '1'); location.reload() })
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !nativoPc && !window.VozNativa) navigator.serviceWorker.register('./sw.js?v=' + VERSAO).catch(e => console.warn('offline', e))
verNova(); setInterval(verNova, 36e5); addEventListener('online', verNova); addEventListener('visibilitychange', () => document.hidden || verNova())
banco.saude().then(ok => ok || semEspaco('disco', 0))
carregarMundo(); window.vozhqPronto = true; window.VozNativa?.abriu?.()

// VozHQ · Tela do modo Bíblia: continuar, livros e capítulos, busca, versículos marcados, letra e cor da página.
import { $, el, icone, recado } from './util.js'
import * as banco from './banco.js'
import { lugarBiblia } from './biblia.js'
import { RESUMOS } from './resumos.js'
import { modoTela, mudarTela } from './acesa.js'
const simples = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").toLowerCase()
const ETIOPES = /^(Jubileus|Enoque|[123] Meqabyan|4 Baruc)$/
const ABREV = { gn: 'Gênesis', gen: 'Gênesis', ex: 'Êxodo', lv: 'Levítico', nm: 'Números', dt: 'Deuteronômio', js: 'Josué', jz: 'Juízes', rt: 'Rute', '1sm': '1 Samuel', '2sm': '2 Samuel', '1rs': '1 Reis', '2rs': '2 Reis', '1cr': '1 Crônicas', '2cr': '2 Crônicas', ed: 'Esdras', ne: 'Neemias', tb: 'Tobias', jt: 'Judite', et: 'Ester', sl: 'Salmos', salmo: 'Salmos', pv: 'Provérbios de Salomão', ec: 'Eclesiastes', ct: 'Cântico dos Cânticos', sb: 'Sabedoria', eclo: 'Eclesiástico', is: 'Isaías', jr: 'Jeremias', lm: 'Lamentações', br: 'Baruc', ez: 'Ezequiel', dn: 'Daniel', os: 'Oseias', jl: 'Joel', am: 'Amós', ab: 'Abdias', jn: 'Jonas', mq: 'Miqueias', na: 'Naum', hc: 'Habacuc', sf: 'Sofonias', ag: 'Ageu', zc: 'Zacarias', ml: 'Malaquias', mt: 'Mateus', mc: 'Marcos', lc: 'Lucas', jo: 'João', at: 'Atos dos Apóstolos', rm: 'Romanos', '1cor': '1 Coríntios', '2cor': '2 Coríntios', gl: 'Gálatas', ef: 'Efésios', fl: 'Filipenses', fp: 'Filipenses', cl: 'Colossenses', '1ts': '1 Tessalonicenses', '2ts': '2 Tessalonicenses', '1tm': '1 Timóteo', '2tm': '2 Timóteo', tt: 'Tito', fm: 'Filêmon', hb: 'Hebreus', tg: 'Tiago', '1pd': '1 Pedro', '2pd': '2 Pedro', '1jo': '1 João', '2jo': '2 João', '3jo': '3 João', jd: 'Judas', ap: 'Apocalipse', en: 'Enoque', jub: 'Jubileus' }
let h, doc, obra, casa, dados = { lidos: {}, marcas: [] }, busca = 0, aberto = null
const chave = () => 'biblia:' + obra.id, guardar = () => banco.salvar('geral', chave(), dados).catch(() => recado('Não consegui guardar. O aparelho pode estar sem espaço.', 6000))
/** x = { irPagina(p, fala, tocar), pagina(), falaAtual(), parar(), dicionario(), mapa(), sair() } */
export const ligar = x => h = x
export async function comecar(d, o) {
  doc = d; obra = o; aberto = null; dados = { lidos: {}, marcas: [] }; const g = await banco.ler('geral', chave()).catch(() => null); if (g && obra === o) dados = { lidos: {}, marcas: [], ...g }; if (dados.total && dados.total !== d.paginas.length) reachar(); dados.total = d.paginas.length; vestirPagina()
}
/** O livro ganhou uma edição nova: acha de novo a página de cada versículo marcado. */
function reachar() { dados.marcas = dados.marcas.map(m => { const r = m.l && referencia(`${m.l} ${m.c},${m.v}`); return r?.b >= 0 ? { ...m, p: r.p, b: r.b } : m }) }
export function acabar() { fecharAbertura(false); visto = null; casa?.remove(); casa = null; doc = obra = null; busca++; $('leitor').removeAttribute('data-tema') }
export const aberta = () => !!casa
export function fecharCasa() { fecharAbertura(false); if (!casa) return; casa.remove(); casa = null; busca++; for (const id of ['palco', 'topo', 'base']) $(id).inert = false; $('bSumario').focus({ preventScroll: true }) }
const nome = (l, c) => c ? c.nome : l?.nome || ''

// ───────── aparência ─────────
const TEMAS = [['', 'Noite'], ['sepia', 'Papiro'], ['dia', 'Dia']]
const ap = () => { try { return { letra: 1, tema: '', ...JSON.parse(localStorage.getItem('vozhq.biblia') || '{}') } } catch { return { letra: 1, tema: '' } } }
function vestirPagina() { const a = ap(), l = $('leitor'); l.dataset.tema = a.tema; l.style.setProperty('--letra', a.letra) }
const mudar = x => { try { localStorage.setItem('vozhq.biblia', JSON.stringify({ ...ap(), ...x })) } catch {} vestirPagina() }

// ───────── capítulos lidos e versículos marcados ─────────
/** Passar da última página do capítulo para a seguinte conta como capítulo lido. */
export function passou(de, para) {
  if (!doc || para !== de + 1) return; const a = lugarBiblia(doc.sumario, de), b = lugarBiblia(doc.sumario, para)
  if (a.livro?.extra || !a.cap || a.cap === b.cap) return; const k = a.livro.nome + '|' + a.cap.n; if (!dados.lidos[k]) { dados.lidos[k] = Date.now(); guardar() }
}
const achaMarca = (p, b) => dados.marcas.findIndex(m => m.p === p && m.b === b)
export function marcado(p, b) { return achaMarca(p, b) >= 0 }
export function marcar() {
  const f = h.falaAtual(), p = h.pagina(); if (!f || f.v === undefined) return recado('Marque um versículo: espere a leitura chegar nele ou toque nele')
  const k = achaMarca(p, f.bloco), { livro, cap } = lugarBiblia(doc.sumario, p); if (k >= 0) { dados.marcas.splice(k, 1); recado('Marca tirada') } else { dados.marcas.push({ p, b: f.bloco, l: livro.nome, c: cap.n, v: f.v, ref: cap.nome + ', versículo ' + f.v, t: f.texto.slice(0, 220), em: Date.now() }); recado('Versículo marcado. Ele fica em Marcados, na tela da Bíblia') }
  guardar(); pintarMarcas(p)
}
export function pintarMarcas(p) { for (const n of $('prosa').querySelectorAll('[data-b]')) n.classList.toggle('marcado', marcado(p, +n.dataset.b)); botaoMarca() }
export function botaoMarca() { const f = h?.falaAtual(), b = $('marcarVerso'); if (!b || !doc) return; const m = !!f && marcado(h.pagina(), f.bloco); b.hidden = f?.v === undefined; b.setAttribute('aria-pressed', String(m)); b.textContent = m ? 'Marcado' : 'Marcar' }

// ───────── busca ─────────
/** “João 3,16”, “jo 3:16”, “1 Sm 17”, “salmo 22”: devolve a página e o versículo. */
export function referencia(q) {
  const m = simples(q).trim().match(/^((?:[1-4]\s*)?[a-z][a-z' ]*?)\s*(\d{1,3})?(?:\s*[,.:]\s*(\d{1,3}))?$/); if (!m || !doc) return null
  const ch = m[1].replace(/\s+/g, ' ').trim(), junto = ch.replace(/ /g, ''), ls = doc.sumario.filter(l => !l.extra), ab = ABREV[junto]
  const cru = q.trim().toLowerCase().replace(/\s*\d{1,3}(?:\s*[,.:]\s*\d{1,3})?$/, ''), l = ls.find(l => l.nome.toLowerCase() === cru) || ab && ls.find(l => l.nome === ab) || ls.find(l => simples(l.nome) === ch) || junto.length > 2 && ls.find(l => simples(l.nome).replace(/ /g, '').startsWith(junto)); if (!l) return null
  if (!m[2]) return { livro: l }; const c = l.caps.find(c => String(c.n) === m[2]); if (!c) return { livro: l, semCap: m[2] }
  if (!m[3]) return { livro: l, cap: c, p: c.p, rot: c.nome }
  for (let p = c.p; p <= doc.paginas.length && lugarBiblia(doc.sumario, p).cap === c; p++) { const b = doc.paginas[p - 1].findIndex(b => b.v && (b.v === m[3] || parseInt(b.v) === +m[3])); if (b >= 0) return { livro: l, cap: c, p, b, rot: c.nome + ', versículo ' + m[3], t: doc.paginas[p - 1][b].s } }
  return { livro: l, cap: c, p: c.p, rot: c.nome, semVerso: m[3] }
}
/** Palavra inteira primeiro; se não houver nenhuma, vale o começo da palavra. */
const padrao = (q, solta) => new RegExp('(?<![a-z])' + simples(q).replace(/\s+/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (solta ? '' : '(?![a-z])'))
/** Procura no texto todo, em fatias, sem prender a tela. */
async function procurar(q, eu, achou, solta) {
  const re = padrao(q, solta), out = []; let total = 0
  for (let p = 0; p < doc.paginas.length; p++) {
    if (p % 250 === 249) { await new Promise(r => setTimeout(r)); if (eu !== busca || !doc) return }
    for (const [b, x] of doc.paginas[p].entries()) if (x.v !== undefined && re.test(x.n ??= simples(x.s))) { total++; if (out.length < 100) out.push({ p: p + 1, b, x }) }
  }
  if (!total && !solta) return procurar(q, eu, achou, true)
  achou(out, total, re)
}
const trecho = (s, q, re) => { const k = s.length === simples(s).length ? simples(s).search(re) : -1; if (k < 0) return [s.slice(0, 180) + (s.length > 180 ? '…' : '')]; const i = Math.max(0, k - 70), f = Math.min(s.length, k + q.length + 100); return [(i ? '…' : '') + s.slice(i, k), el('mark', {}, s.slice(k, k + q.length)), s.slice(k + q.length, f) + (f < s.length ? '…' : '')] }

// ───────── abertura de cada livro ─────────
let abertura = null, visto = null
const resumoDe = l => obra?.nativa === 'biblia' && l && !l.extra ? RESUMOS[l.nome] : null
function fecharAbertura(r) { const a = abertura; if (!a) return; abertura = null; a.fim(r) }
/** A leitura contínua chegou ao começo de um livro? Mostra e lê a abertura. Devolve null se não houver, true para seguir, false se a pessoa parou. */
export async function aberturaNaLeitura(p) {
  const l = doc?.sumario && lugarBiblia(doc.sumario, p).livro; if (!l || l.p !== p || !resumoDe(l)) return null
  if (visto === l) { visto = null; return null }
  return new Promise(ok => abrirLivro(l, ok))
}
/** Página do livro: cena animada, do que trata, em que época e os capítulos. Com seguir, lê em voz alta e continua no capítulo 1. */
function abrirLivro(l, seguir, corpo, volta) {
  fecharAbertura(false); const [cena, trata, epoca] = resumoDe(l), partes = [['Do que trata', trata], ['Em que época', epoca]].map(([r, t]) => ({ r, t, ws: t.split(/\s+/).map(w => el('w', {}, w)) }))
  let vez = 0, lendo = false, parar = () => {}, vivo = true
  const tela = el('canvas', { role: 'img', 'aria-label': 'Cena animada do livro ' + l.nome }), leg = el('p', { class: 'legB', hidden: true }), bOuvir = el('button', { class: 'forteB', onclick: () => lendo ? cala() : le(0) })
  const rot = () => bOuvir.replaceChildren(icone(lendo ? 'pausa' : 'play'), lendo ? 'Parar' : 'Ouvir o resumo'), limpa = () => { parar.solta?.(); leg.hidden = true; raiz.querySelectorAll('.on').forEach(x => x.classList.remove('on')) }
  const cala = () => { vez++; lendo = false; limpa(); rot(); if (seguir) fecharAbertura(false); else h.calar() }
  const frases = p => { if (p.fr) return p.fr; p.fr = []; let a = 0, k = 0; const ws = p.t.split(/\s+/), mx = innerWidth < 700 ? 60 : 95; ws.forEach((w, j) => { k += w.length + 1; if (/[.!?:]$/.test(w) && k > 24 || /[,;]$/.test(w) && k > mx * .66 || k > mx) { p.fr.push([a, j]); a = j + 1; k = 0 } }); if (a < ws.length) p.fr.push([a, ws.length - 1]); return p.fr }
  const palavra = (p, k) => { raiz.querySelector('w.on')?.classList.remove('on'); const w = p.ws[k]; if (!w) return; w.classList.add('on'); const [a, z] = frases(p).find(f => k <= f[1]) || frases(p).at(-1); leg.hidden = false; leg.replaceChildren(...p.ws.slice(a, z + 1).flatMap((x, j) => [j ? ' ' : '', j + a === k ? el('b', {}, x.textContent) : x.textContent])) }
  async function le(j) {
    const eu = ++vez; let abriu = false; if (!seguir) h.parar(); lendo = true; rot(); limpa(); const demora = setTimeout(() => { if (eu === vez) { leg.hidden = false; leg.textContent = 'Preparando a voz' } }, 700)
    try { for (; j < partes.length; j++) { const p = partes[j], ds = j ? partes[0].ws.length : 0, ok = await h.narrar(p.t, { junto: !!seguir, depois: partes[j + 1]?.t, aoComecar: () => clearTimeout(demora), aoPalavra: k => { if (eu !== vez) return; if (!abriu) { abriu = true; parar.comeca?.() } parar.palavra?.(ds + k); palavra(p, k) } }); if (eu !== vez) return; if (!ok) return cala(); await new Promise(r => setTimeout(r, 450)); if (eu !== vez) return } }
    catch (e) { if (eu !== vez) return; recado('A voz não abriu: ' + e.message, 6000) } finally { clearTimeout(demora) }
    lendo = false; limpa(); rot(); if (seguir) fecharAbertura(true)
  }
  const c1 = l.caps[0], raiz = el('section', { id: 'aberturaLivro', 'aria-label': 'Abertura do livro ' + l.nome },
    el('header', {}, el('button', { class: 'linhaB volta', onclick: () => seguir ? cala() : (fecharAbertura(false), volta?.()) }, icone('esq'), seguir ? 'Parar' : 'Livros')),
    el('div', { class: 'cenaB' }, tela, leg), el('div', { class: 'tituloB' }, el('h2', {}, l.nome), ETIOPES.test(l.nome) ? el('i', {}, 'próprio da Bíblia etíope') : null),
    el('div', { class: 'acoesB' }, seguir ? el('button', { class: 'forteB', onclick: () => fecharAbertura(true) }, 'Pular o resumo') : bOuvir, seguir ? null : el('button', { class: 'linhaB', onclick: () => { visto = l; ir(l.p, undefined, true) } }, 'Ouvir o livro'), seguir || !c1 ? null : el('button', { class: 'linhaB', onclick: () => ir(c1.p) }, 'Ler')),
    el('div', { class: 'textoB' }, partes.map((p, j) => el('section', {}, el('h3', {}, p.r), el('p', {}, ...p.ws.flatMap((w, k) => k ? [' ', w] : [w]))))),
    corpo ? el('h3', { class: 'capsT' }, 'Capítulos') : null, corpo)
  rot(); const onde = casa || $('leitor'); if (casa) for (const x of casa.children) x.hidden = true; else for (const id of ['palco', 'topo', 'base']) $(id).inert = true
  onde.append(raiz); onde.scrollTop = 0; raiz.querySelector('.volta').focus({ preventScroll: true })
  import('./cenas.js').then(m => { if (vivo) parar = m.tocarCena(tela, cena, () => lendo || !leg.hidden, l.nome, partes.flatMap(p => p.t.split(/\s+/))) }).catch(e => { console.warn('cena', e); raiz.querySelector('.cenaB').hidden = true })
  abertura = { fim: r => { const calar = lendo && !(seguir && r); vivo = false; vez++; lendo = false; parar(); if (calar || seguir) h.calar(); raiz.remove(); if (casa) for (const x of casa.children) x.hidden = false; else for (const id of ['palco', 'topo', 'base']) $(id).inert = false; seguir?.(r) } }
  if (seguir) le(0)
}

// ───────── tela ─────────
const ir = (p, b, tocar) => { fecharCasa(); return h.irPagina(p, b, tocar) }
const cartao = (rot, corpo, p, b) => el('button', { class: 'verso', onclick: () => ir(p, b) }, el('b', {}, rot), el('span', {}, ...corpo))
export function abrirCasa(foco) {
  if (!doc?.sumario) return; h.parar(); fecharCasa(); const p = h.pagina(), aqui = lugarBiblia(doc.sumario, p), nat = obra.nativa === 'biblia', livros = doc.sumario.filter(l => !l.extra), extras = doc.sumario.filter(l => l.extra)
  const lista = el('div', { class: 'listaBiblia' }), campo = el('input', { type: 'search', id: 'buscaBiblia', placeholder: 'João 3,16 ou uma palavra', 'aria-label': 'Procurar livro, capítulo, versículo ou palavra', autocomplete: 'off' })
  const abas = [['livros', 'Livros'], ['marcas', 'Marcados'], ['pagina', 'Voz e letra']].map(([k, t]) => el('button', { 'data-k': k, onclick: () => mostrar(k) }, t))
  const titulo = t => el('h3', {}, t)
  const caps = l => el('div', { class: 'capsBiblia' + (l.caps[0]?.largo ? ' largos' : '') }, l.caps[0]?.largo ? null : resumoDe(l) ? null : el('button', { class: 'intro', onclick: () => ir(l.p) }, 'Apresentação'), ...l.caps.map(c => el('button', { 'aria-label': c.nome + (dados.lidos[l.nome + '|' + c.n] ? ', lido' : ''), class: dados.lidos[l.nome + '|' + c.n] ? 'lido' : null, 'aria-current': c === aqui.cap ? 'true' : null, onclick: () => ir(c.p) }, c.n)))
  const livro = l => { const li = l.caps.filter(c => dados.lidos[l.nome + '|' + c.n]).length, d = el('details', { name: 'livrosBiblia' }, el('summary', { 'aria-current': l === aqui.livro ? 'true' : null }, el('b', {}, l.nome), nat && ETIOPES.test(l.nome) ? el('i', {}, 'próprio da Bíblia etíope') : null, el('small', {}, l.extra ? '' : li ? `${li} de ${l.caps.length}` : l.caps.length + (l.caps.length === 1 ? ' capítulo' : ' capítulos'))))
    if (resumoDe(l)) { const s = d.firstChild; s.onclick = e => { e.preventDefault(); const y = casa.scrollTop; abrirLivro(l, null, caps(l), () => { casa.scrollTop = y; s.focus({ preventScroll: true }) }) }; return d }
    d.ontoggle = () => { if (d.open && d.children.length < 2) d.append(caps(l)) }; if (l === aberto) d.open = true; return d }
  const mostrar = k => { busca++; for (const b of abas) b.setAttribute('aria-pressed', String(b.dataset.k === k))
    if (k === 'marcas') return lista.replaceChildren(...dados.marcas.length ? [...dados.marcas].sort((a, b) => a.p - b.p || a.b - b.b).map(m => cartao(m.ref, [m.t], m.p, m.b)) : [el('p', { class: 'vazioB' }, 'Nenhum versículo marcado. Durante a leitura, toque em “Marcar” para guardar o versículo aqui.')])
    if (k === 'pagina') { const a = ap(), amostra = el('p', { class: 'amostra' }, doc.paginas[(livros[0]?.caps[0]?.p || 1) - 1].find(b => b.v)?.s || ''), gr = (rot, ops, at, f) => el('fieldset', {}, el('legend', {}, rot), ...ops.map(([v, t]) => el('button', { 'aria-pressed': String(v === at), onclick: e => { f(v); for (const b of e.currentTarget.parentNode.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === e.currentTarget)) } }, t)))
      const p = h.narrador(), voz = p ? [gr('Voz da narração', [...new Set(['seu_nilo', 'elias', 'augusto', 'otavio', 'helena', p.voz])].map(v => [v, h.nomeDaVoz(v)]), p.voz, v => h.trocarVoz({ voz: v })), gr('Ritmo da voz', [[.95, 'Calmo'], [1.05, 'Normal'], [1.18, 'Rápido']], p.ritmo, v => h.trocarVoz({ ritmo: v })), el('button', { class: 'linhaB maisVozes', onclick: () => h.vozes() }, 'Ver todas as vozes')] : []
      return lista.replaceChildren(...voz, gr('Tela durante a narração', [['', 'Sempre acesa'], ['escura', 'Preta, com a voz'], ['apaga', 'Pode apagar']], modoTela(), mudarTela), el('p', { class: 'notaTela' }, 'Preta: escurece depois de 20 segundos, e um toque mostra a página. Pode apagar: a tela apaga no tempo do aparelho e a narração dos capítulos continua, se o aparelho permitir.'), gr('Animação das cenas e do mapa', [['', 'Ligada'], ['paradas', 'Parada']], localStorage.getItem('vozhq.cenas') || '', v => localStorage.setItem('vozhq.cenas', v)), gr('Tamanho da letra', [[.85, 'Pequena'], [1, 'Normal'], [1.2, 'Grande'], [1.45, 'Muito grande']], a.letra, v => mudar({ letra: v })), gr('Cor da página', TEMAS, a.tema, v => mudar({ tema: v })), amostra) }
    const iN = livros.findIndex(l => l.nome === 'Mateus'), extra = livros.findIndex(l => /^Sinodos|^Didasc/.test(l.nome)), fim = extra < 0 ? livros.length : extra
    lista.replaceChildren(...iN > 0 ? [titulo('Antigo Testamento'), ...livros.slice(0, iN).map(livro), titulo('Novo Testamento'), ...livros.slice(iN, fim).map(livro), ...fim < livros.length ? [titulo('Livros da ordem da Igreja, fora dos 81'), ...livros.slice(fim).map(livro)] : []] : livros.map(livro), ...extras.length ? [titulo('Sobre esta edição'), ...extras.map(livro)] : [])
  }
  let espera; campo.oninput = () => { clearTimeout(espera); const q = campo.value.trim(), eu = ++busca; if (q.length < 2) return mostrar('livros'); espera = setTimeout(async () => {
    for (const b of abas) b.setAttribute('aria-pressed', 'false'); const r = referencia(q), topo = []
    if (r?.p) topo.push(cartao(r.rot, [r.t || (r.semVerso ? `O versículo ${r.semVerso} não existe neste capítulo. Abrir o começo do capítulo.` : 'Abrir o capítulo')], r.p, r.b))
    else if (r) { aberto = r.livro; topo.push(...r.semCap ? [el('p', { class: 'vazioB' }, `${r.livro.nome} não tem o capítulo ${r.semCap}.`)] : [], livro(r.livro)); aberto = null }
    lista.replaceChildren(...topo); if (/\d/.test(q) || q.length < 3) { if (!topo.length) lista.replaceChildren(el('p', { class: 'vazioB' }, 'Não achei. Escreva, por exemplo, “João 3,16” ou uma palavra.')); return }
    const st = el('p', { class: 'vazioB', role: 'status' }, 'Procurando'); lista.append(st)
    await procurar(q, eu, (o, t, re) => { if (eu !== busca) return; st.textContent = t ? `${t} ${t === 1 ? 'versículo' : 'versículos'} com “${q}”${t > o.length ? `. Aqui estão os ${o.length} primeiros` : ''}` : `Nenhum versículo com “${q}”`; lista.append(...o.map(({ p, b, x }) => cartao(lugarBiblia(doc.sumario, p).cap?.nome + ', ' + x.v, trecho(x.s, q, re), p, b))) }) }, 220) }
  const lidos = Object.keys(dados.lidos).filter(k => !/\|Prólogo/.test(k)).length, tot = livros.slice(0, livros.findIndex(l => /^Sinodos/.test(l.nome)) < 0 ? undefined : livros.findIndex(l => /^Sinodos/.test(l.nome))).reduce((s, l) => s + l.caps.filter(c => !/^Prólogo/.test(c.n)).length, 0), img = el('img', { alt: '' })
  if (doc.capa) { const u = URL.createObjectURL(doc.capa); img.onload = img.onerror = () => URL.revokeObjectURL(u); img.src = u } else img.hidden = true
  casa = el('section', { id: 'casaBiblia', 'aria-label': 'Modo Bíblia' },
    el('header', {}, el('button', { class: 'linhaB', onclick: () => h.sair() }, icone('esq'), 'Estante'), el('span', { class: 'espaco' }), el('button', { class: 'linhaB', onclick: fecharCasa }, 'Voltar à leitura')),
    el('div', { class: 'abreB' }, img, el('div', {}, el('h2', {}, obra.titulo), el('p', {}, (p > 1 ? 'Você está em ' + nome(aqui.livro, aqui.cap) + '.' : 'A leitura começa pela abertura, que explica esta Bíblia.') + (lidos ? ` ${lidos} de ${tot} capítulos lidos.` : '')),
      el('div', { class: 'acoesB' }, el('button', { class: 'forteB', onclick: () => ir(p, obra.fala || 0, true) }, icone('play'), p > 1 ? 'Continuar ouvindo' : 'Ouvir'), nat ? el('button', { class: 'linhaB', onclick: () => h.mapa() }, 'Mapa animado') : null, doc.verbetes?.length ? el('button', { class: 'linhaB', onclick: () => h.dicionario() }, 'Dicionário') : null, nat ? el('button', { class: 'linhaB', onclick: () => h.compartilhar() }, 'Compartilhar') : null))),
    el('div', { class: 'buscaB' }, campo, el('div', { class: 'abasB', role: 'group', 'aria-label': 'Partes' }, abas)), lista)
  aberto = p > 1 && !aqui.livro?.extra ? aqui.livro : null; for (const id of ['palco', 'topo', 'base']) $(id).inert = true; $('leitor').append(casa); mostrar('livros'); aberto = null
  if (foco) casa.querySelector('.forteB').focus({ preventScroll: true })
}

// VozHQ · Personagens: quem o app conhece pelo nome, com voz e personalidade, e a mesma lista em PDF.
import { el, icone, janela, recado, baixar, corDe } from './util.js'
import * as E from './elenco.js'
import { VERSAO } from './guia.js'
const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), SOLTO = /^(?:Voz \d+|Narrador)$/
let pelaArte
const arte = () => pelaArte ||= fetch('../modelos/galeria2.json').then(r => r.json()).then(j => new Set(j.nomes)).catch(() => { pelaArte = null; return new Set() })
function ficha(nome, jeitos, desenho, voz) { const f = E.reconhecer(nome), d = E.dublador(voz || f?.voz || E.escalar(nome)), meu = jeitos[nome]?.genio, g = E.GENIOS[meu ?? E.genioDe(nome)]; return { nome, outros: f?.outros || [], d, g, meu: !!meu, desenho: desenho.has(nome) } }
/** h = { obras(), jeitos(), ouvir(ficha) } */
export async function personagens(h) {
  janela('Personagens', el('p', {}, 'Abrindo a lista…')); const [desenho] = await Promise.all([arte(), E.carregarMundo()]), jt = h.jeitos()
  const todos = E.PERSONAGENS.map(f => ficha(f.nome, jt, desenho)), meus = new Map(); for (const o of h.obras()) if (!o.demo) for (const [n, p] of Object.entries(o.elenco || {})) if (!SOLTO.test(n) && !meus.has(n)) meus.set(n, ficha(n, jt, desenho, p.voz?.startsWith('sys:') ? '' : p.voz))
  const GRUPOS = { todos: ['Todos', todos], arte: ['Pelo desenho', todos.filter(f => f.desenho)], meus: ['Nas minhas revistas', [...meus.values()]] }; let qual = 'todos', mostra = []
  const busca = el('input', { type: 'search', id: 'buscaPers', placeholder: 'Procurar um personagem', 'aria-label': 'Procurar um personagem', autocomplete: 'off' }), abas = el('div', { class: 'rumo' }), lista = el('div', { class: 'pers' }), pdf = el('button', { class: 'cheio', id: 'persPdf', onclick: () => { const t = busca.value.trim(); baixar(emPdf(mostra, GRUPOS[qual][0] + (t ? `, com “${t}”` : '')), 'Personagens do VozHQ.pdf'); recado('PDF criado', 4000) } })
  const linha = f => el('li', {}, el('button', { class: 'ouvir', 'aria-label': 'Ouvir ' + f.nome, onclick: () => h.ouvir(f) }, icone('play')), el('div', {}, el('b', { style: 'color:' + corDe(f.nome) }, f.nome), f.desenho ? el('i', {}, 'desenho') : null, f.meu ? el('i', {}, 'ajuste seu') : null, el('small', {}, `Voz ${f.d.nome}: ${f.d.desc.toLowerCase()}`)))
  function desenhar() {
    const t = limpo(busca.value.trim()); mostra = GRUPOS[qual][1].filter(f => !t || limpo([f.nome, ...f.outros, f.g?.rot || ''].join(' ')).includes(t))
    if (t && qual === 'todos') { const ja = new Set(todos.map(f => f.nome)); mostra = mostra.concat(E.sugerir(t).filter(n => !ja.has(n)).map(n => ficha(n, jt, desenho))) }
    abas.replaceChildren(...Object.entries(GRUPOS).map(([k, [r, l]]) => el('button', { class: 'linha', 'aria-pressed': k === qual, onclick: () => { qual = k; desenhar() } }, `${r} (${l.length})`)))
    pdf.disabled = !mostra.length; pdf.textContent = mostra.length ? `Baixar em PDF (${mostra.length})` : 'Baixar em PDF'
    lista.replaceChildren(...(mostra.length ? grupos(mostra).map(([r, d, l]) => el('section', {}, el('h3', {}, r, ' ', el('small', {}, l.length)), el('p', { class: 'fraco' }, d), el('ul', {}, l.map(linha)))) : [el('p', { class: 'fraco' }, qual === 'meus' && !busca.value ? 'Os personagens aparecem aqui conforme você lê as suas revistas.' : 'Ninguém com esse nome nesta lista.')])); lista.scrollTop = 0
  }
  busca.oninput = desenhar
  janela('Personagens', el('p', {}, `${todos.length} principais, com voz e personalidade próprias. Outros ${E.quantos().menores.toLocaleString('pt-BR')} nomes menores aparecem quando você procura.`), busca, abas, lista, el('div', { class: 'pe fixo' }, pdf)); desenhar()
}
function grupos(l) { const m = new Map(); for (const f of l) { const k = f.g?.rot || 'Conforme a cena'; m.has(k) || m.set(k, [k, f.g ? f.g.desc[0].toUpperCase() + f.g.desc.slice(1) + '.' : 'Sem personalidade fixa: segue o clima de cada fala.', []]); m.get(k)[2].push(f) } return [...m.values()].map(g => (g[2].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), g)).sort((a, b) => b[2].length - a[2].length) }

// ───────── PDF (texto pesquisável, feito no aparelho, sem internet) ─────────
const LARG = '278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584'.split(',').map(Number)
const largura = (s, t, negrito) => { let w = 0; for (const c of s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) w += LARG[c.charCodeAt(0) - 32] || 556; return w * t / 1000 * (negrito ? 1.08 : 1) }
const WIN = { '–': '\x96', '—': '\x97', '“': '\x93', '”': '\x94', '‘': '\x91', '’': '\x92', '…': '\x85', '•': '\x95' }
const cru = s => [...s.normalize('NFC')].map(c => WIN[c] || (c.charCodeAt(0) < 256 ? c : c.normalize('NFD')[0].charCodeAt(0) < 256 ? c.normalize('NFD')[0] : '?')).join('').replace(/[\\()]/g, '\\$&')
const caber = (s, t, w, n) => { if (largura(s, t, n) <= w) return s; while (s && largura(s + '…', t, n) > w) s = s.slice(0, -1); return s.trimEnd() + '…' }
export function emPdf(l, filtro) {
  const L = 595, A = 842, M = 42, V = 22, CW = (L - 2 * M - V) / 2, pags = []; let p, y, col
  const txt = (x, yy, s, t, f = 'F1', cor = '0.1 0.1 0.12') => p.push(`BT /${f} ${t} Tf ${cor} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (${cru(s)}) Tj ET`), nova = () => { pags.push(p = []); col = 0; y = topo = A - M }, X = () => M + col * (CW + V); let topo
  const lugar = h => { if (y - h > M + 14) return; if (col) nova(); else { col = 1; y = topo } }
  nova(); p.push(`1 0.79 0.12 rg ${M} ${A - M - 24} 34 28 re f`); txt(M + 6, A - M - 16, 'HQ', 15, 'F2'); txt(M + 44, A - M - 18, 'Personagens do VozHQ', 22, 'F2')
  txt(M, A - M - 46, `${filtro}: ${l.length} ${l.length === 1 ? 'personagem' : 'personagens'}. Versão ${VERSAO}, ${new Date().toLocaleDateString('pt-BR')}.`, 10, 'F1', '0.35 0.35 0.4'); txt(M, A - M - 60, 'O nome é seguido de “desenho” quando o app também reconhece o personagem pela arte.', 10, 'F1', '0.35 0.35 0.4'); y = topo = A - M - 84
  for (const [r, d, fs] of grupos(l)) {
    lugar(66); y -= 14; txt(X(), y, `${r} (${fs.length})`, 13, 'F2', '0.62 0.42 0'); y -= 12; txt(X(), y, caber(d, 9, CW), 9, 'F1', '0.35 0.35 0.4'); y -= 6
    for (const f of fs) { lugar(26); y -= 12; const n = caber(f.nome, 10.5, CW - 48, true); txt(X(), y, n, 10.5, 'F2'); if (f.desenho) txt(X() + largura(n, 10.5, true) + 6, y, 'desenho', 8, 'F1', '0 0.42 0.5'); y -= 11; txt(X(), y, caber(`Voz ${f.d.nome}: ${f.d.desc.toLowerCase()}`, 9, CW), 9, 'F1', '0.3 0.3 0.34'); y -= 3 } y -= 8
  }
  const obj = ['<</Type/Catalog/Pages 2 0 R/Lang(pt-BR)>>', '', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>', '<</Title(Personagens do VozHQ)/Producer(VozHQ)>>'], filhos = []
  pags.forEach((c, i) => { p = c; txt(L / 2 - 24, 24, `Página ${i + 1} de ${pags.length}`, 9, 'F1', '0.45 0.45 0.5'); const s = c.join('\n'), n = obj.length + 1; filhos.push(n + ' 0 R'); obj.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${L} ${A}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${n + 1} 0 R>>`, `<</Length ${s.length}>>stream\n${s}\nendstream`) }); obj[1] = `<</Type/Pages/Count ${pags.length}/Kids[${filhos.join(' ')}]>>`
  let s = '%PDF-1.4\n'; const pos = obj.map((o, i) => { const q = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return q }), xr = s.length; s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map(q => String(q).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${obj.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${xr}\n%%EOF`
  return new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], { type: 'application/pdf' })
}

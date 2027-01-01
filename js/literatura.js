// VozHQ · Estante de Literatura: obras completas em domínio público, por escola literária, junto das HQs didáticas que a pessoa trouxer.
// Regra: livro é lido como livro (um narrador), HQ como HQ (elenco). Aqui só se decide onde cada título aparece.
import * as banco from './banco.js'
import { el, recado } from './util.js'
import { SITE } from './atualizar.js'
const VER = 1, DIC = 3, verDe = w => w.v || VER, PASTA = 'literatura/', FEITO = 'literatura'
/** A voz que narra a Literatura e preside o Tribunal. As outras estantes têm a sua. */
export const NARRADOR = 'helena'
export const ESCOLAS = [
  ['Trovadorismo e Humanismo', 'Séculos XII a XVI'], ['Classicismo', 'Século XVI'], ['Romantismo', 'Século XIX, a partir de 1836'], ['Realismo', 'A partir de 1881'], ['Naturalismo', 'A partir de 1881'], ['Pré-Modernismo', '1902 a 1922'], ['Modernismo', 'A partir de 1922'], ['Clássicos do mundo', 'Obras de outros países'], ['Outras obras', '']]
/** livro: o texto inteiro vem no app. Sem ele, a obra ainda tem direitos autorais: entra pela HQ ou pelo arquivo da própria pessoa. */
export const OBRAS = [
  { id: 'trovadorismo', t: 'Trovadorismo e Humanismo', autor: '', ano: 1198, esc: 0, k: 'trovadorismo|humanismo|barca do inferno|gil vicente' },
  { id: 'lusiadas', t: 'Os Lusíadas', autor: 'Luís de Camões', ano: 1572, esc: 1, k: 'lusiadas', livro: 1 },
  { id: 'moreninha', t: 'A Moreninha', autor: 'Joaquim Manuel de Macedo', ano: 1844, esc: 2, k: 'moreninha', livro: 1, v: 2 },
  { id: 'novico', t: 'O Noviço', autor: 'Martins Pena', ano: 1845, esc: 2, k: 'novico', livro: 1 },
  { id: 'sargento', t: 'Memórias de um Sargento de Milícias', autor: 'Manuel Antônio de Almeida', ano: 1854, esc: 2, k: 'sargento de milicias', livro: 1 },
  { id: 'guarani', t: 'O Guarani', autor: 'José de Alencar', ano: 1857, esc: 2, k: 'guarani|guarany', livro: 1 },
  { id: 'ursula', t: 'Úrsula', autor: 'Maria Firmina dos Reis', ano: 1859, esc: 2, k: 'ursula', livro: 1 },
  { id: 'luciola', t: 'Lucíola', autor: 'José de Alencar', ano: 1862, esc: 2, k: 'luciola', livro: 1 },
  { id: 'inocencia', t: 'Inocência', autor: 'Visconde de Taunay', ano: 1872, esc: 2, k: 'inocencia', livro: 1 },
  { id: 'seminarista', t: 'O Seminarista', autor: 'Bernardo Guimarães', ano: 1872, esc: 2, k: 'seminarista', livro: 1 },
  { id: 'helena', t: 'Helena', autor: 'Machado de Assis', ano: 1876, esc: 2, k: 'helena', livro: 1 },
  { id: 'padre-amaro', t: 'O Crime do Padre Amaro', autor: 'Eça de Queirós', ano: 1875, esc: 3, k: 'padre amaro', livro: 1 },
  { id: 'primo-basilio', t: 'O Primo Basílio', autor: 'Eça de Queirós', ano: 1878, esc: 3, k: 'primo basilio', livro: 1, v: 2 },
  { id: 'bras-cubas', t: 'Memórias Póstumas de Brás Cubas', autor: 'Machado de Assis', ano: 1881, esc: 3, k: 'bras cubas', livro: 1 },
  { id: 'alienista', t: 'O Alienista', autor: 'Machado de Assis', ano: 1882, esc: 3, k: 'alienista', livro: 1 },
  { id: 'maias', t: 'Os Maias', autor: 'Eça de Queirós', ano: 1888, esc: 3, k: 'os maias', livro: 1, v: 2 },
  { id: 'ateneu', t: 'O Ateneu', autor: 'Raul Pompeia', ano: 1888, esc: 3, k: 'ateneu', livro: 1 },
  { id: 'quincas-borba', t: 'Quincas Borba', autor: 'Machado de Assis', ano: 1891, esc: 3, k: 'quincas borba', livro: 1 },
  { id: 'missa-do-galo', t: 'Missa do Galo', autor: 'Machado de Assis', ano: 1894, esc: 3, k: 'missa do galo', livro: 1 },
  { id: 'pai-contra-mae', t: 'Pai contra Mãe', autor: 'Machado de Assis', ano: 1906, esc: 3, k: 'pai contra mae', livro: 1 },
  { id: 'mulato', t: 'O Mulato', autor: 'Aluísio Azevedo', ano: 1881, esc: 4, k: 'o mulato', livro: 1 },
  { id: 'sertoes', t: 'Os Sertões', autor: 'Euclides da Cunha', ano: 1902, esc: 5, k: 'os sertoes', livro: 1, v: 2 },
  { id: 'policarpo', t: 'Triste Fim de Policarpo Quaresma', autor: 'Lima Barreto', ano: 1911, esc: 5, k: 'policarpo quaresma', livro: 1 },
  { id: 'macunaima', t: 'Macunaíma', autor: 'Mário de Andrade', ano: 1928, esc: 6, k: 'macunaima', livro: 1 },
  { id: 'quinze', t: 'O Quinze', autor: 'Rachel de Queiroz', ano: 1930, esc: 6, k: 'o quinze' },
  { id: 'menino', t: 'Menino de Engenho', autor: 'José Lins do Rego', ano: 1932, esc: 6, k: 'menino de engenho' },
  { id: 'sagarana', t: 'Sagarana', autor: 'João Guimarães Rosa', ano: 1946, esc: 6, k: 'sagarana|matraga' },
  { id: 'severina', t: 'Morte e Vida Severina', autor: 'João Cabral de Melo Neto', ano: 1955, esc: 6, k: 'vida severina' },
  { id: 'antares', t: 'Incidente em Antares', autor: 'Érico Veríssimo', ano: 1971, esc: 6, k: 'antares' },
  { id: 'tereza', t: 'Tereza Batista Cansada de Guerra', autor: 'Jorge Amado', ano: 1972, esc: 6, k: 'tereza batista' },
  { id: 'dom-quixote', t: 'Dom Quixote', autor: 'Miguel de Cervantes', ano: 1605, esc: 7, k: 'quixote', livro: 1 }]
const sem = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export const ehLivroDaCasa = o => o?.nativa === 'literatura'
const obraDoId = id => OBRAS.find(x => 'casa-lit-' + x.id === id)
/** De que obra é este título? Serve para o livro, para a HQ e para um arquivo da pessoa. */
export function obraDe(o) { if (ehLivroDaCasa(o)) return obraDoId(o.id); const s = ' ' + sem([o.titulo, o.arquivo].join(' ')) + ' '; return OBRAS.find(x => x.k.split('|').some(k => s.includes(' ' + k + ' '))) }
/** Fica na estante de Literatura: o que o app traz, a pasta "Literatura" que a pessoa enviou e o que ela escolher nos três pontos. */
export const ehLiteratura = o => !!o && !o.demo && (o.lit ?? (ehLivroDaCasa(o) || /^literatura(?: \/|$)/i.test(o.pasta || '')))
export function escolaDe(o) { const w = obraDe(o); if (w) return ESCOLAS[w.esc][0]; const p = sem((o.pasta || '').split(' / ')[1]); return ESCOLAS.find(e => sem(e[0]) === p)?.[0] || (/^literatura \/ /i.test(o.pasta || '') ? o.pasta.split(' / ')[1] : 'Outras obras') }
export const anoDa = o => obraDe(o)?.ano || +(o.pub?.d || '').slice(0, 4) || 9999
/** Uma prateleira por escola, na ordem do tempo; dentro dela, por ano, e o livro antes da HQ da mesma obra. */
export function prateleiras(l, ordem) {
  const m = new Map(); for (const o of l) { const k = escolaDe(o); m.has(k) || m.set(k, []); m.get(k).push(o) }
  const lugar = k => { const i = ESCOLAS.findIndex(e => e[0] === k); return i < 0 ? ESCOLAS.length - 1.5 : i }
  return [...m].sort((a, b) => lugar(a[0]) - lugar(b[0])).map(([k, os]) => ({ nome: k, quando: ESCOLAS.find(e => e[0] === k)?.[1] || '', obras: os.sort(ordem || ((a, b) => anoDa(a) - anoDa(b) || (obraDe(a)?.t || a.titulo).localeCompare(obraDe(b)?.t || b.titulo, 'pt-BR') || ehLivroDaCasa(b) - ehLivroDaCasa(a) || a.titulo.localeCompare(b.titulo, 'pt-BR'))) }))
}
/** Põe os livros na estante uma vez. Quem tirar um deles não o recebe de novo. Livros que chegarem em versões futuras entram sozinhos. */
const falta = (w, obras) => w.livro && !obras.some(o => o.id === 'casa-lit-' + w.id)
export const faltam = obras => OBRAS.filter(w => falta(w, obras)).length
export async function porNaEstante(obras, todos) {
  const f = await banco.ler('geral', FEITO) || { postos: [] }, novos = []
  for (const w of OBRAS) {
    if (!w.livro) continue; const id = 'casa-lit-' + w.id, o = obras.find(o => o.id === id)
    if (o) { if (o.nver !== verDe(w)) { await banco.apagar('arquivos', id); await banco.apagar('capas', id); o.nver = verDe(w); await banco.salvar('obras', id, o) } continue }
    if (todos || !f.postos.includes(w.id)) novos.push(w)
  }
  if (!novos.length) return
  for (const w of novos) {
    const o = { id: 'casa-lit-' + w.id, nativa: 'literatura', nver: verDe(w), titulo: w.t, serie: '', serieFixa: true, pasta: 'Literatura / ' + ESCOLAS[w.esc][0], arquivo: w.t + '.txt', estante: 'livro', classe: 'livro', texto: true, pub: { d: String(w.ano), de: 'arquivo' }, elenco: {}, adicionada: Date.now() }
    await banco.salvar('obras', o.id, o); obras.push(o)
  }
  await banco.salvar('geral', FEITO, { ...f, postos: [...new Set([...f.postos, ...novos.map(w => w.id)])] })
}
async function buscar(nome, tipo, v = VER) {
  for (const b of ['./', SITE]) try { const r = await fetch(b + PASTA + nome + '?v=' + v); if (r.ok && !/text\/html/.test(r.headers.get('content-type') || '')) return new Blob([await r.arrayBuffer()], { type: tipo }) } catch {}
  throw Error(navigator.onLine ? 'Não consegui baixar este livro agora. Tente de novo daqui a pouco.' : 'Conecte-se à internet para baixar este livro pela primeira vez.')
}
export async function arquivo(o, diz) {
  let b = await banco.ler('arquivos', o.id)
  if (!b) { diz?.('Baixando o livro, só desta vez'); b = await buscar(obraDoId(o.id).id + '.txt', 'text/plain', verDe(obraDoId(o.id))); await banco.salvar('arquivos', o.id, b).catch(() => recado('O aparelho está sem espaço. Dá para ler agora, mas o livro não ficou guardado.', 9000)) }
  return new File([b], o.arquivo)
}
export async function capa(o) { const b = await buscar(obraDoId(o.id).id + '.webp', 'image/webp'); await banco.salvar('capas', o.id, b).catch(() => {}); return b }
/** Palavras antigas destes livros e o sentido que tinham (Cândido de Figueiredo, 1913). */
export const epoca = async () => { try { return JSON.parse(await (await buscar('epoca.json', 'application/json', DIC)).text()) } catch { throw Error('Não consegui abrir o dicionário. Confira a internet e tente de novo.') } }
/** Capítulos de um livro aberto: [{ t, p }], com a página onde cada um começa. */
export const capitulos = paginas => paginas.flatMap((pg, i) => pg.filter(b => b.t === 'h').map(b => ({ t: b.s, p: i + 1 }))).slice(1)
export const convite = jogar => el('div', { class: 'conviteTribunal' }, el('div', {}, el('b', {}, 'Tribunal Literário'), el('span', {}, 'Os personagens vão a julgamento. Você acusa ou defende, com provas do livro.')), el('button', { class: 'cheio', onclick: jogar }, 'Entrar no tribunal'))

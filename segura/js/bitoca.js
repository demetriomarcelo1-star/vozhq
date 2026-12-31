// VozHQ · Bitoca: ajudante que estuda a coleção sozinho e aprende com o uso. Tudo no aparelho.
import * as Elenco from './elenco.js'
import { $, el, icone, recado, op, guardarOp, corDe } from './util.js'
import * as banco from './banco.js'
import * as L from './leitor.js'
import * as A from './audio.js'
import * as IA from './ia.js'
import * as S from './saber.js'
import * as AG from './agente.js'
import * as O from './ordens.js'
import * as DC from './diccao.js'
import { VERSAO, NOVIDADES, GUIA, normal } from './guia.js'
import { natural } from './arquivos.js'
import { porPublicacao, publicada, porExtenso, faltando } from './cronologia.js'

const VAZIAS = new Set('a o as os um uma uns umas de do da dos das em no na nos nas e ou que se por para pra pro com sem ao aos eu ele ela eles elas voce voces me te meu minha seu sua isso isto esse essa este esta aquele aquela qual quais quem onde quando como porque foi era ser sao esta estao tem ter tinha ja nao sim mais muito la aqui ai so tambem entao mas quero queria pode poderia favor cena pagina revista hq gibi historia fala falas disse diz dizem falou parte momento app bitoca ver mostra mostre ache acha achar encontre encontrar procure procura procurar busca buscar buscando livro qualquer sobre'.split(' '))
/** Radical simples: "destruiu", "destrói" e "destruir" se encontram. */
const raiz = w => { w = w.replace(/(?:mente)$/, ''); if (w.length > 4) w = w.replace(/(?:ando|endo|indo|aram|eram|iram|aria|eria|iria|ava|avam|ou|eu|iu|ar|er|ir|oes|aes|ais|eis|oi|os|as|es|is|a|o|e|s|i|u)$/, ''); return w.slice(0, 7) }
const palavras = s => (normal(s).match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !VAZIAS.has(w)).map(raiz)

// ───────── memória ─────────
const NOVA = () => ({ fatos: [], cliques: {}, termos: {}, estudadas: 0, saber: {}, nao: {}, usos: {}, dia: '', hoje: 0 })
let mem = NOVA(), obrasDe = () => [], acoes = {}
const guardar = () => banco.salvar('geral', 'bitoca', mem).catch(e => console.warn('memória do Bitoca', e))
export const memoria = () => mem
export async function restaurar(m) { if (!m) return; const ja = new Set(mem.fatos.map(f => f.q)); mem.fatos.push(...(m.fatos || []).filter(f => f?.q && f?.r && !ja.has(f.q))); mem.cliques = { ...m.cliques, ...mem.cliques }; mem.ordens = { ...m.ordens, ...mem.ordens }; mem.saber = { ...m.saber, ...mem.saber }; mem.nao = { ...m.nao, ...mem.nao }; mem.usos = { ...m.usos, ...mem.usos }; await guardar() }

// ───────── estudo: lê os roteiros prontos e monta o índice ─────────
let docs = [], df = new Map(), juntos = new Map(), gente = new Map(), vistos = new Map(), estudando = null
function estudarPagina(k, r) {
  if (vistos.get(k) === r) return; const i = k.lastIndexOf(':'), id = k.slice(0, i), p = +k.slice(i + 1); if (vistos.has(k)) docs = docs.filter(d => d.k !== k); vistos.set(k, r)
  const naPag = new Set()
  r.falas.forEach((f, j) => {
    const t = [...new Set(palavras(f.texto))], q = palavras(f.quem); docs.push({ k, id, p, j, quem: f.quem, texto: f.texto, emocao: f.emocao, t: new Set([...t, ...q]) })
    for (const w of new Set([...t, ...q])) df.set(w, (df.get(w) || 0) + 1)
    for (const a of t.slice(0, 14)) { let m = juntos.get(a); if (!m) juntos.set(a, m = new Map()); for (const b of t) if (a !== b) m.set(b, (m.get(b) || 0) + 1) } // palavras que andam juntas
    if (!/^Voz \d+$/.test(f.quem) && f.quem !== 'Narrador') { let g = gente.get(f.quem); if (!g) gente.set(f.quem, g = { n: 0, com: new Map(), emo: new Map(), obras: new Set() }); g.n++; g.obras.add(id); if (f.emocao !== 'Natural') g.emo.set(f.emocao, (g.emo.get(f.emocao) || 0) + 1); naPag.add(f.quem) }
  })
  for (const a of naPag) for (const b of naPag) if (a !== b) { const c = gente.get(a).com; c.set(b, (c.get(b) || 0) + 1) }
}
export function estudar() {
  return estudando ||= (async () => {
    const vivas = new Set(obrasDe().map(o => o.id)); docs = docs.filter(d => vivas.has(d.id))
    let n = 0; for (const k of await banco.chaves('roteiros')) { if (vistos.has(k) && !k.startsWith((L.atual()?.id || '\u0000') + ':')) continue; if (!vivas.has(k.slice(0, k.lastIndexOf(':')))) continue; try { const r = await banco.ler('roteiros', k); if (r?.falas) estudarPagina(k, { falas: r.falas.filter(f => f?.texto).map(f => f.quem ? f : { ...f, quem: 'Narrador' }) }) } catch (e) { console.warn('estudo', k, e) }; if (++n % 40 === 0) await new Promise(r => setTimeout(r)) }
    if (mem.estudadas !== vistos.size) { mem.estudadas = vistos.size; await guardar() }
  })().catch(e => console.warn('estudo', e)).finally(() => estudando = null)
}
/** Palavras parecidas descobertas na própria coleção (associação por coocorrência). */
function parentes(w) { const m = juntos.get(w), n = df.get(w) || 1; if (!m || n < 2) return []; return [...m].filter(([, c]) => c > 1).map(([b, c]) => [b, c / Math.sqrt(n * (df.get(b) || 1))]).filter(x => x[1] > .4).sort((a, b) => b[1] - a[1]).slice(0, 3) }
function acharFalas(q, { obra, quem } = {}) {
  const ws = [...new Set(palavras(q))]; if (!ws.length) return []; const N = docs.length + 1, pesos = new Map(ws.map(w => [w, 1]))
  for (const w of ws) for (const [b, c] of parentes(w)) if (!pesos.has(b)) pesos.set(b, c * .3)
  for (const w of ws) for (const b of mem.termos[w] || []) if (!pesos.has(b)) pesos.set(b, .5)
  const idf = w => Math.log(1 + N / ((df.get(w) || 0) + .5)), pag = new Map(); for (const d of docs) { if (obra && d.id !== obra) continue; let m = pag.get(d.k); if (!m) pag.set(d.k, m = new Set()); for (const w of ws) if (d.t.has(w)) m.add(w) }
  const max = ws.reduce((s, w) => s + idf(w), 0), out = []
  for (const d of docs) {
    if (obra && d.id !== obra || quem && normal(d.quem) !== normal(quem)) continue; let s = 0; for (const [w, p] of pesos) if (d.t.has(w)) s += p * idf(w); if (!s) continue
    for (const w of pag.get(d.k)) if (!d.t.has(w)) s += idf(w) * .45 // o resto da cena pode estar no balão ao lado
    s = s / max + (mem.cliques[ws.join(' ')]?.[d.k] || 0) * .4; out.push({ d, s })
  }
  const jafoi = new Set(); return out.sort((a, b) => b.s - a.s).filter(x => x.s > .42 && !jafoi.has(x.d.k) && jafoi.add(x.d.k)).slice(0, 4)
}
const parecido = (a, b) => { const x = new Set(palavras(a)), y = new Set(palavras(b)); if (!x.size || !y.size) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.sqrt(x.size * y.size) }
function acharObras(q) { const ws = palavras(q), nums = (q.match(/\d+/g) || []); if (!ws.length && !nums.length) return []; return obrasDe().map(o => { const t = new Set(palavras([o.titulo, o.serie, o.pasta, o.ano].join(' '))); let s = 0; for (const w of ws) if (t.has(w)) s += 1; for (const n of nums) if (new RegExp('(?:^|\\D)0*' + +n + '(?:\\D|$)').test(o.titulo)) s += .8; return { o, s: s / Math.max(1, ws.length + nums.length * .4) } }).filter(x => x.s >= .5).sort((a, b) => b.s - a.s || natural(a.o.titulo, b.o.titulo)) }
function acharAjuda(q) { const ws = new Set(palavras(q)); if (!ws.size) return []; return GUIA.map(g => { const t = palavras(g.t), k = palavras(g.k || ''), p = palavras(g.p + ' ' + (g.passos || []).join(' ')); let s = 0; for (const w of ws) s += t.includes(w) ? 1 : k.includes(w) ? .85 : p.includes(w) ? .4 : 0; return { g, s: s / Math.sqrt(ws.size) + (mem.cliques[[...ws].join(' ')]?.['guia:' + g.id] || 0) * .3 } }).filter(x => x.s > .5).sort((a, b) => b.s - a.s) }

// ───────── respostas ─────────
const nomeObra = id => obrasDe().find(o => o.id === id)?.titulo || 'obra removida', pl = (n, a, b) => `${n} ${n === 1 ? a : b}`
const cartaoObra = (o, pag, ch) => ({ capa: o.id, t: o.titulo, s: pag ? 'Página ' + pag : o.visto ? `Página ${o.pagina || 1} de ${o.total}` : o.serie, fazer: () => acoes.abrir(o, pag), ch })
let ultima = null, esperandoAula = ''
let foco = null // de quem estamos falando
const chaveQ = q => [...new Set(palavras(q))].sort().join(' ')
const arrumar = s => s.replace(/(^|[^\p{L}])(vc|vcs|q|oq|pq|tb|tbm|td|blz|cmg|qm|qnd|msm)(?=[^\p{L}]|$)/giu, (_, a, w) => a + ({ vc: 'você', vcs: 'vocês', q: 'que', oq: 'o que', pq: 'por que', tb: 'também', tbm: 'também', td: 'tudo', blz: 'beleza', cmg: 'comigo', qm: 'quem', qnd: 'quando', msm: 'mesmo' })[w.toLowerCase()])
async function aprenderArtigo(e, auto) { S.guardarArtigo(e); mem.saber[e.u] = { ...e, em: Date.now(), auto: !!auto }; const k = Object.keys(mem.saber); if (k.length > 300) delete mem.saber[k.sort((a, b) => mem.saber[a].em - mem.saber[b].em)[0]]; await guardar() }
const errei = (q, e) => ['Não era isso', async () => { const k = chaveQ(q); mem.nao[k] = [...new Set([...(mem.nao[k] || []), e.u])].slice(-6); await guardar(); const r = await sobreAlgo(q, false); return r || { t: 'Certo, não uso mais essa resposta para essa pergunta. Qual é a certa?', op: [['Ensinar a resposta', () => { esperandoAula = q; return { t: 'Pode falar que eu guardo.' } }]] } }]
/** Fala de um artigo: duas ou três frases, e o resto se a pessoa pedir. */
function contarDe(e, q, de = 0, inicio = '') {
  const fs = S.frases(e.t), bl = []; let i = de, n = 0; while (i < fs.length && (bl.length < 1 || n + fs[i].length < 430 && bl.length < 4)) { bl.push(fs[i]); n += fs[i++].length }
  foco = e; const extra = de ? null : daColecao(e); return { t: inicio + bl.join(' '), li: extra, fonte: e.u, op: [...(i < fs.length ? [['Contar mais', () => contarDe(e, q, i)]] : S.ligada() && de >= 0 ? [['Ir mais fundo', () => fundo(e, q)]] : []), ...(de ? [] : [errei(q, e)])], sug: de ? null : e.f ? ['Quem dirigiu?', 'Quem está no elenco?'] : HEROI.test(e.t.slice(0, 260)) ? ['Quem criou?', 'Quais são os poderes?', 'Quais são os inimigos?'] : null }
}
const HEROI = /personagem|super-?her|vil[ãa]o?|anti-?her/i
async function fundo(e, q) { try { const t = await S.completo(e), fs = S.frases(t), j = S.frases(e.t).length, x = fs.slice(j).filter(f => f.length < 420); if (x.length) return contarDe({ ...e, t: x.slice(0, 40).join('\n') }, q, 0, '') } catch (x) { console.warn(x) } return { t: 'Não consegui ir além agora. Tente quando a internet voltar.' } }
function daColecao(e) { const o = obrasDe().filter(o => !o.demo && e.a.some(a => a.length > 3 && (' ' + S.limpo([o.titulo, o.serie, o.pasta].join(' ')) + ' ').includes(' ' + a + ' '))); return o.length ? [`Na sua estante: ${pl(o.length, 'título', 'títulos')}, começando por ${porPublicacao(o)[0].titulo}.`] : null }
/** Responde sobre o mundo: biblioteca do aparelho, depois Wikipédia, e guarda o que aprendeu. */
async function sobreAlgo(cru, web = true) {
  await S.carregar(mem.saber); const q = arrumar(cru), n = S.limpo(q), neg = mem.nao[chaveQ(cru)] || [], par = / (?:ou|x|vs|versus|contra) /.test(n) && S.dois(q)
  if (par) { foco = par[0]; const [a, b] = par; return { t: `${a.n} contra ${b.n}? Nos quadrinhos, vence quem o roteirista escolher. Olha o que cada um traz:`, li: [a, b].map(e => e.n + ': ' + (S.responder(e.t, 'poderes habilidades força', e.n) || S.frases(e.t)[0])), fonte: a.u, sug: [`Quem é ${a.n}?`, `Quem é ${b.n}?`] } }
  let m = S.achar(q, neg); const pron = /(?:^| )(?:ele|ela|eles|elas|dele|dela|deles|seu|sua|seus|suas|nele|nela|esse|essa)(?: |$)/.test(n)
  if (foco && !neg.includes(foco.u) && (!m && S.temTema(q) && n.split(' ').length < 7 || pron && !m)) m = { e: foco, resto: n, nome: S.limpo(foco.n) }
  if (m) {
    const { e } = m; if (S.temTema(m.resto) || m.resto.split(' ').length > 5) { let r = S.responder(e.t, m.resto, e.n); if (!r && web && S.ligada()) try { r = S.responder(await S.completo(e), m.resto, e.n) } catch (x) { console.warn(x) } if (r) { foco = e; return { t: r, fonte: e.u, op: [['Contar tudo sobre ' + e.n, () => contarDe(e, cru)], errei(cru, e)] } } if (S.temTema(m.resto)) return contarDe(e, cru, 0, 'Esse detalhe eu não achei, mas sei isto: ') }
    return contarDe(e, cru)
  }
  const f = S.ficha(q); if (!web || !S.ligada()) return f ? { t: f } : null
  try { const e = await S.pesquisar(q, { negados: neg }); if (e) { await aprenderArtigo(e); const r = S.temTema(q) && S.responder(e.t, q, e.n); foco = e; return r ? { t: r, fonte: e.u, op: [['Contar tudo sobre ' + e.n, () => contarDe(e, cru)], errei(cru, e)] } : contarDe(e, cru) } } catch (x) { console.warn('wiki', x) }
  return f ? { t: f } : null
}
/** Estudo por conta própria: com o app parado, pesquisa os personagens e séries da sua coleção. */
export async function estudarSozinho() {
  if (!S.ligada() || document.hidden || L.atual() || !$('envio').hidden) return; const h = new Date().toISOString().slice(0, 10); if (mem.dia !== h) { mem.dia = h; mem.hoje = 0 } if (mem.hoje >= 25) return
  await S.carregar(mem.saber); const visto = mem.procurei ||= {}, nomes = [...[...gente].sort((a, b) => b[1].n - a[1].n).filter(x => x[1].n > 2 && x[0].length > 3).map(x => x[0]), ...new Set(obrasDe().filter(o => !o.demo && !o.texto).map(o => (o.serie || o.titulo).replace(/[#(\d].*$/, '').trim()).filter(s => s.length > 4))]
  const alvo = nomes.find(n => !visto[S.limpo(n)] && !S.achar('quem é ' + n) && !/^(?:cap[ií]tulo|parte|volume|hq|quadrinhos|cole[çc][ãa]o|nova pasta|downloads?)/i.test(n)); if (!alvo) return
  visto[S.limpo(alvo)] = 1; mem.hoje++; try { const e = await S.pesquisar(alvo + ' quadrinhos', { hq: true }); if (e) { e.a.push(S.limpo(alvo)); await aprenderArtigo(e, true) } else await guardar() } catch (x) { delete visto[S.limpo(alvo)]; console.warn('estudo', x.message) }
}
// ───────── o que ele sabe fazer ─────────
const HAB = [
  { n: 'Achar e abrir', ex: ['Onde o Hulk destrói a ponte?', 'Abrir Vingadores', 'O que eu leio agora?'] },
  { n: 'Falar de heróis, vilões, filmes e autores', ex: ['Quem é Thanos?', 'Quem criou o Batman?', 'Filmes da Marvel em ordem'] },
  { n: 'Contar sobre a sua coleção', ex: ['Resuma até aqui', 'Quantas revistas eu tenho?', 'Que partes faltam?'] },
  { n: 'Comandar o app', ex: ['Abra o Thor na página 5 e fale mais devagar', 'Próxima página', 'Mais devagar', 'Ligar a trilha', 'Procurar repetidas', 'Procurar atualização'] },
  { n: 'Aprender com você', ex: ['Aprenda que meu herói favorito é o Thor', 'Blake se fala Bleique', 'O que você aprendeu?'] },
]
const oQueFaco = () => IA.disponivel()
  ? { t: 'Meu cérebro de IA está ligado. Peça do seu jeito, até várias coisas juntas, que eu planejo e faço:', li: ['Escolher por você: “quero algo curto que ainda não li”', 'Montar maratonas: “monte uma fila dos X-Men em ordem”', 'Responder sobre a história: “por que eles brigaram?”, nas páginas que já li', 'Comandar a leitura: página, volume, ritmo, trilha e vozes', 'Pesquisar heróis, filmes e autores', 'Lembrar do que você me contar', 'Não apago nada e não mexo fora do VozHQ'], sug: ['Quero algo curto que ainda não li', 'Que partes faltam?', 'O que eu leio agora?', 'O que você aprendeu?'] }
  : { t: 'Você manda e eu executo, até várias coisas de uma vez. Também converso sobre quadrinhos e cinema. Toque num exemplo:', li: HAB.map(h => h.n), sug: ['Quem é Thanos?', 'Filmes da Marvel em ordem', 'O que eu leio agora?', 'Que partes faltam?', 'O que você aprendeu?', 'Ligar o cérebro de IA'] }
const PEDE_LISTA = /^(?:o que|oque|em que|no que|como|quais|qual)\b.*(?:voce|tu|bitoca).*(?:faz|fazer|capaz|ajud|serve|consegue|sabe fazer|pode)\w*(?: fazer)?(?: agora| ja)?$|(?:suas|tuas) (?:funcoes|habilidades|capacidades)|^(?:me )?ajud[ae](?: me)?$|^o que (?:da|posso) (?:pra |para )?(?:fazer|perguntar|pedir)/
const PIADAS = ['Por que o Homem-Aranha é bom de informática? Porque vive na rede.', 'O que o Batman foi fazer na sorveteria? Pedir um Bat-shake.', 'Por que o Hulk não joga xadrez? Porque sempre quebra o tabuleiro na abertura.', 'Qual é o cúmulo do Flash? Chegar atrasado porque saiu cedo demais.']
const ACOES_FALA = [
  [/(?:proxima|avanca\w*|passa\w*|vira\w*) (?:a )?pagina/, () => L.atual() ? (L.irPagina(L.depurar().n + 1), { t: 'Virando a página.' }) : { t: 'Abra uma história primeiro.' }],
  [/pagina anterior|volta\w* (?:uma |a )?pagina/, () => L.atual() ? (L.irPagina(Math.max(1, L.depurar().n - 1)), { t: 'Voltando uma página.' }) : { t: 'Abra uma história primeiro.' }],
  [/^(?:pausa\w*|para|pare|silencio|cala\w*|parar)(?: (?:a |de )?(?:leitura|dublagem|ler|falar|dublar))?$/, () => { L.parar(); return { t: 'Pausado.' } }],
  [/^(?:continua\w*|toca\w*|dubla\w*|play|volta a ler)$/, () => L.atual() ? (L.rodar(), { t: 'Ação!' }) : null],
  [/repetid|duplicad/, () => (acoes.repetidas(), { t: 'Vou conferir a estante inteira, página por página.' }), /procur|ach|tem|tir|limp|remov|exist|quais/],
  [/atualiza|versao nova|nova versao/, () => (acoes.atualizar(), { t: 'Abri as novidades. Toque em “Procurar atualização”.' }), /procur|atualiz|instal|tem/],
  [/dicionario|pronuncia/, () => (acoes.dicionario(), { t: 'Abri o dicionário.' }), /^(?:abr|mostr|quero|ir)/], [/ajustes|configurac/, () => (acoes.ajustes(), { t: 'Abri os ajustes.' }), /^(?:abr|mostr|quero|ir)/],
  [/(?:meus|minhas|estante d[eo]s?|so os|so as|todos os|todas as) (?:hqs?|gibis|revistas|quadrinhos|livros?|documentos?)$/, q => { const k = /livro/.test(q) ? 'livro' : /document/.test(q) ? 'doc' : 'hq'; acoes.estante(k); return { t: { hq: 'Aqui está a estante de HQs.', livro: 'Aqui está a estante de livros.', doc: 'Aqui está a estante de documentos.' }[k] } }, /^(?:abr|mostr|quero|ir|ver|lista)/],
  [/historico/, () => (acoes.historico(), { t: 'Aqui está o que você andou lendo.' }), /^(?:abr|mostr|quero|ir|ver)/], [/nuvem|drive/, () => (acoes.nuvem(), { t: 'Abri a nuvem.' }), /^(?:abr|mostr|quero|ir|lig)/],
  [/(?:enviar|adicionar|trazer|mandar) (?:mais )?(?:arquivos|revistas|hqs?|livros|pasta)/, () => (acoes.adicionar(), { t: 'Escolha de onde vêm.' }), /^(?!como)/],
  [/partes? (?:que )?falta|falta\w* (?:alguma|partes|edicoes|numeros)|o que falta|incomplet/, () => { const l = [...new Map(obrasDe().filter(o => !o.demo).map(o => { const f = faltando(o, obrasDe()) || []; return f.length ? [o.serie + '|' + f.join(), `${(o.serie || o.titulo)}: ${f.slice(0, 8).join(', ')}`] : null }).filter(Boolean)).values()]; return l.length ? { t: 'Senti falta destas partes:', li: l.slice(0, 12) } : { t: 'Pelo que consigo numerar, nenhuma saga está com buraco.' } }],
]
function conversa(q) {
  const gp = q.match(/(?:personalidade|temperamento|jeito(?: de falar)?|voz) (?:e |tem )?(?:d[oae] |o |a )(.{3,40}?)\??$/), gq = gp && Elenco.reconhecer(gp[1]), gg = gp && Elenco.GENIOS[Elenco.genioDe(gp[1])]
  if (gg) return { t: `${gq?.nome || gp[1].replace(/(^|[ -])\p{L}/gu, x => x.toUpperCase())} tem o jeito ${gg.rot.toLowerCase()}: ${gg.desc}. Voz de ${Elenco.dublador(Elenco.escalar(gq?.nome || gp[1])).nome}. Para mudar, abra Elenco durante a leitura e toque no personagem.` }
  if (/quantos personagens|quais personagens (?:voce|o app) conhece/.test(q)) { const n = Elenco.quantos(); return { t: `Conheço ${n.principais} personagens com voz e personalidade próprias, e mais ${n.menores.toLocaleString('pt-BR')} da Marvel e da DC com voz escolhida pelo sexo e pelo lado, herói ou vilão.` } }
  if (PEDE_LISTA.test(q)) return oQueFaco()
  if (/quem (?:e|eh) (?:voce|vc|tu)|seu nome|como (?:voce )?se chama/.test(q)) return { t: 'Eu sou o Bitoca, o robozinho desta estante. Estudo suas revistas, leio sobre heróis e aprendo com você.', sug: ['O que você faz?', 'Conte uma curiosidade'] }
  if (/^(?:tudo (?:bem|bom|certo)|como (?:vai|voce esta|vc esta)|beleza)/.test(q)) return { t: 'Tudo certo por aqui, antena ligada e bateria cheia. E você, qual vai ser a leitura de hoje?', sug: ['O que eu leio agora?'] }
  if (/piada|me faz rir|engracad/.test(q)) return { t: PIADAS[Math.random() * PIADAS.length | 0], sug: ['Outra piada'] }
  if (/que horas|hora (?:e|sao)/.test(q)) return { t: 'São ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '.' }
  if (/que dia (?:e|eh) hoje|data de hoje/.test(q)) return { t: 'Hoje é ' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.' }
  const c = q.replace(/^(?:quanto (?:e|da|eh)|calcul\w*) /, '').replace(/ vezes | x /g, '*').replace(/ mais /g, '+').replace(/ menos /g, '-').replace(/ dividido por /g, '/').replace(/,/g, '.').replace(/ /g, ''), k = c.match(/^(-?\d+(?:\.\d+)?)([-+*/])(\d+(?:\.\d+)?)$/); if (k) { const a = +k[1], b = +k[3], v = { '+': a + b, '-': a - b, '*': a * b, '/': a / b }[k[2]]; return { t: Number.isFinite(v) ? 'Dá ' + String(Math.round(v * 1e6) / 1e6).replace('.', ',') + '.' : 'Dividir por zero nem o Doutor Estranho consegue.' } }
  if (/filmes?|mcu|cinema/.test(q) && /ordem|lista|quais|todos|sequencia|fase|cronolog/.test(q)) { const dc = /\bdc\b|dcu|superman|liga/.test(q), l = S.FILMES[dc ? 'dc' : 'mcu'], fa = q.match(/fase (\d|um|dois|tres|quatro|cinco|seis)/)?.[1], i = fa && (+fa || ['', 'um', 'dois', 'tres', 'quatro', 'cinco', 'seis'].indexOf(fa)); return { t: dc ? 'Os filmes e séries da DC, na ordem de lançamento:' : 'O cinema da Marvel, na ordem de lançamento:', li: (i && !dc ? l.filter(x => x[0].endsWith(i)) : l).map(([a, b]) => a + ': ' + b.replace(/;/g, ',') + '.'), sug: dc ? ['Quem é Superman?'] : ['Filmes da DC em ordem', 'O que é o MCU?'] } }
  return null
}
async function curiosidade() { const d = await S.carregar(mem.saber), l = d.e.filter(e => !e.f && HEROI.test(e.t.slice(0, 300)) && S.frases(e.t).length > 3), meus = l.filter(e => daColecao(e)), g = meus.length > 3 && Math.random() < .7 ? meus : l, e = g[Math.random() * g.length | 0]; if (!e) return { t: 'Minha biblioteca ainda está carregando. Pergunte de novo em instantes.' }; const fs = S.frases(e.t).slice(1).filter(f => f.length < 330); foco = e; return { t: `Você sabia? Sobre ${e.n}: ${fs[Math.random() * fs.length | 0]}`, fonte: e.u, sug: ['Outra curiosidade', `Quem é ${e.n}?`] } }
const temAlgum = s => new RegExp('(?<![a-z])(?:' + s + ')(?![a-z])')

const temIA = () => IA.disponivel() && navigator.onLine
/** O agente: primeiro as ordens diretas, na hora; depois a IA, se estiver ligada; senão, a conversa do aparelho. */
const CHAVE = /(?:AIza[\w-]{30,}|AQ\.[\w-]{25,})/
let pendente = null // a última pergunta "Qual deles?" ou os botões da última resposta
export async function responder(texto, passo) { const antes = pendente; pendente = null; const r = await decidir(texto, passo, antes); if (r && (r.cs?.length || r.op?.length)) pendente = { obras: (r.falhou ? r.cs || [] : []).map(x => obrasDe().find(o => o.id === x.capa)).filter(Boolean), pag: r.pag, op: r.op }; return r }
const executar = t => typeof t === 'function' ? t() : responder(t)
async function decidir(texto, passo, antes) {
  const cru = arrumar(texto.trim()); if (esperandoAula) return sozinho(texto); await estudar(); const q = O.limpar(cru); let m
  if (antes?.obras.length) { const o = O.resposta(q, antes.obras); if (o) return O.abrirEste(o, antes.pag) }
  if (antes?.op?.length && /^(?:sim|isso|isso mesmo|quero|pode|pode ser|claro|ok|e isso)$/.test(normal(cru).replace(/[.!]+$/, ''))) return executar(antes.op[0][1])
  if (/^(?:nao|nao era isso|errado|deixa|deixa pra la|cancela)$/.test(normal(cru).replace(/[.!]+$/, ''))) return { t: antes ? 'Certo. Me diga de outro jeito o que você quer.' : 'Tudo bem.' }
  // a chave é segredo: nunca vai para a IA, para a pesquisa nem para a memória
  if (CHAVE.test(cru)) { acoes.colarChave(cru.match(CHAVE)[0]); return { t: IA.cfg().chave ? 'Isso parece a sua chave da IA. Não guardei nem enviei. Abri o lugar dela.' : 'Isso é a sua chave da IA. Já pus no lugar certo: toque em Conectar.' } }
  if (/(?:^| )chave(?: |$)/.test(q) && !/^como .*(?:cria|consig|faz)|personagem|quem e/.test(q)) { acoes.chaveia(); return { t: IA.cfg().chave ? 'Abri a Chave da IA. Toque em Copiar a chave ou em Mostrar QR code.' : 'Abri a Chave da IA. Cole aqui a chave do outro aparelho e toque em Conectar.', feito: true } }
  if (/^(?:ligar|ativar|conectar|usar)(?: o| a)? (?:cérebro|cerebro|ia|gemini|inteligência artificial)/i.test(cru)) { acoes.cerebro(); return { t: 'Abri os ajustes no lugar certo. Crie a chave, cole e toque em Conectar.', feito: true } }
  if (/^(?:como|onde) .*(?:cérebro|cerebro|chave|gemini)|virar agente/i.test(cru)) return cerebroGuia()
  // ensinar uma ordem: "quando eu disser chega de papo, pause"
  if (m = cru.match(/^quando eu (?:disser|falar|pedir|mandar) ["“]?(.+?)["”]?\s*,\s*(?:você |é para |é pra |faça |faz )*(.+)$/i)) { const f = O.limpar(m[2]); if (O.eOrdem(f)) { (mem.ordens ||= {})[O.limpar(m[1])] = m[2]; await guardar(); return { t: `Aprendi. Quando você disser “${m[1]}”, eu faço: ${m[2]}.` } } }
  if (PEDE_LISTA.test(normal(cru).replace(/[?!.]+$/, ''))) return oQueFaco()
  const sabida = mem.ordens?.[q]; if (sabida) return um(sabida)
  const l = O.partes(cru); if (!l) { const x = await O.comando(cru, q); if (x && !(x.falhou && temIA())) return comRecuo(x, cru) }
  let aviso = ''
  if (temIA()) try { return await AG.comIA(cru, passo) } catch (e) { if (e.parado) return { t: 'Parei.', feitos: e.r.feitos }; console.warn('agente', e); if (e.r?.feitos.length) return { t: `Fiz uma parte e parei: ${e.message}.`, feitos: e.r.feitos }; aviso = e.message + '. Respondi sem ela.' }
  const r = l ? await AG.emSequencia(l, passo, um) : await um(cru); return aviso && r ? { ...r, aviso } : r
}
/** Uma ordem ou uma pergunta. Ordem que ele não conhece nunca vira pesquisa nem palpite. */
async function um(t) { const q = O.limpar(arrumar(t)), x = await O.comando(t, q); if (x) return comRecuo(x, t); if (O.eOrdem(q) && !/^(?:procur|busc|busq|ach|encontr)|memoria|ensinei/.test(q)) return naoEntendi(t); return sozinho(t) }
function naoEntendi(cru) {
  const q = O.limpar(cru), l = O.parecidas(q), usar = f => async () => { const r = await O.comando(f); if (r?.feito) { (mem.ordens ||= {})[q] = f; await guardar() } return r }
  return { t: l.length ? 'Não entendi bem, então não mexi em nada. Você quis dizer:' : 'Não entendi essa ordem, então não mexi em nada. Pode dizer de outro jeito?', falhou: true, op: [...l.map(f => [f[0].toUpperCase() + f.slice(1), usar(f)]), ['Ver o que eu faço', () => oQueFaco()]] }
}
const comRecuo = (x, cru) => x.feito && !x.op ? { ...x, op: [['Não era isso', async () => { delete mem.ordens?.[O.limpar(cru)]; await guardar(); const r = naoEntendi(cru); return { ...r, t: 'Desculpe. O que você queria era:' } }]] } : x
const cerebroGuia = () => ({ t: 'Comandos diretos eu já executo. Para entender qualquer pedido e planejar sozinho, eu uso o Gemini, do Google, com uma chave sua.', op: [['Ligar o cérebro de IA', () => { acoes.cerebro() }]] })
async function sozinho(texto) {
  const cru = arrumar(texto.trim()), q = normal(cru).replace(/[?!.]+$/, '').replace(/^(?:ei |oi |ola |e ai )?bitoca[, ]+/, ''), aberta = L.atual(); await estudar(); let m
  // ensinar
  if (esperandoAula) { const p = esperandoAula; esperandoAula = ''; if (!/^(?:nao|deixa|esquece|cancela)/.test(q)) return ensinar(p, cru); return { t: 'Tudo bem, fica para outra hora.' } }
  if (m = cru.match(/^(?:bitoca[, ]+)?(?:aprend[ae]|lembr[ae]|guard[ae]|anot[ae]|decor[ae])(?: isso)?:?(?: que)? (.{4,})/i)) { const s = m[1].match(/^(.{2,60}?) (?:é|são|significa|quer dizer|=) (.+)$/i); return s ? ensinar(s[1], m[1]) : ensinar(m[1], m[1]) }
  if (m = cru.match(/^quando eu (?:disser|falar|perguntar) ["“]?(.+?)["”]?,? (?:responda|diga|é|quer dizer|significa|quero dizer) ["“]?(.+?)["”]?$/i)) {
    if (/quer|signif|é/i.test(m[0].slice(m[0].indexOf(m[1]) + m[1].length, m[0].lastIndexOf(m[2])))) { for (const a of palavras(m[1])) mem.termos[a] = [...new Set([...(mem.termos[a] || []), ...palavras(m[2])])].slice(-8); mem.fatos.push({ q: m[1], r: m[1] + ' quer dizer ' + m[2], em: Date.now(), alias: m[2] }); await guardar(); return { t: `Entendi: “${m[1]}” é o mesmo que “${m[2]}”. Já vale nas buscas.` } }
    return ensinar(m[1], m[2])
  }
  if (m = cru.match(/^["“]?(.{2,30}?)["”]? (?:se fala|se pronuncia|se lê|pronuncia-se|fala-se) ["“]?(.{2,40}?)["”]?[.!]?$/i)) { if (!/^como/i.test(m[1])) { pronuncia(m[1], m[2]); return { t: `Anotado. Vou falar ${m[1]} assim: “${m[2]}”.` } } }
  if (m = cru.match(/^como (?:é que |que )?(?:se |você |eu )?(?:fala|falo|pronuncia|pronuncio|lê|diz|digo)(?: o nome| a palavra)?(?: d[oae])? ["“]?([\p{L}'’ .-]{2,40}?)["”]?[?!.]*$/iu)) { await L.prepararTexto(); return { t: `${m[1][0].toUpperCase() + m[1].slice(1)}. É assim que eu falo.`, op: [['Está errado, vou ensinar', () => acoes.dicionario(m[1])]] } }
  if (/(?:palavras?|o que) .*(?:errad|marquei)|(?:falou|fala|leu|pronunciou) errad/.test(q) && !/^como|^corrig/.test(q)) { const l = DC.erradas(); if (l.length) { acoes.dicionario(); return { t: `Você marcou ${pl(l.length, 'trecho', 'trechos')}. Abri o Dicionário: toque na palavra e escreva como se fala.` } } return { t: 'Nenhuma palavra marcada. Durante a leitura, toque em “Falou errado” assim que ouvir o erro. Eu guardo o trecho, e você me ensina depois.' } }
  if (/pronuncias?|diccao|fonemas?/.test(q) && /aprend|estud|sabe|melhor|duvida/.test(q)) return contarDiccao()
  if (/fonemas?/.test(q)) { acoes.fonemas(); return { t: 'Abri o Guia dos fonemas.' } }
  if (/(?:que|quanto) (?:voce |tu )?(?:ja )?(?:aprendeu|sabe|lembra)|sua memoria/.test(q) && !/sobre|fazer|quem|d[oae] /.test(q)) return contar()
  if (m = q.match(/^(?:esquec[ae]|apagu?[ae] da memoria)(?: que| de| tudo)?\s*(.*)/)) { if (/tudo/.test(q)) return { t: 'Apago tudo o que você me ensinou e o que pesquisei? O que estudei nas revistas eu reaprendo sozinho.', op: [['Apagar o que ensinei', async () => { mem = { ...NOVA(), estudadas: mem.estudadas }; await guardar(); return { t: 'Pronto, memória limpa.' } }]] }; const f = mem.fatos.map(f => [parecido(f.q + ' ' + f.r, m[1]), f]).sort((a, b) => b[0] - a[0])[0]; if (f?.[0] > .3) { mem.fatos = mem.fatos.filter(x => x !== f[1]); await guardar(); return { t: `Esqueci: “${f[1].r}”.` } } return { t: 'Não achei isso na minha memória.' } }
  if (/^(?:oi|ola|e ai|bom dia|boa tarde|boa noite|opa)(?: |$)/.test(q) && q.length < 22) return { t: saudacao(), sug: sugestoes() }
  if (/^(?:obrigad|valeu|brigad)/.test(q)) return { t: 'Disponha! Minhas antenas estão sempre ligadas.' }
  if (/curiosidade|voce sabia|me surpreenda/.test(q)) return curiosidade()
  const papo = conversa(q); if (papo) return papo
  for (const [re, f, com] of ACOES_FALA) if (re.test(q) && (!com || com.test(q)) && !/^como/.test(q)) { const x = await f(); if (x) { mem.usos[re.source.slice(0, 20)] = (mem.usos[re.source.slice(0, 20)] || 0) + 1; return x } }
  // versão
  if (temAlgum('versao|novidades?|atualizacao|o que mudou|o que ha de novo').test(q) && !/como/.test(q)) return { t: `Você está na versão ${VERSAO}. O que chegou nela:`, li: NOVIDADES[0].itens, op: [['Ver todas', () => acoes.novidades()]] }
  // comandos
  if (/volume|\bmudo\b|\b(?:tir|cort|deslig)\w* o som|mais (?:alto|baixo)|sem som|volt\w* o som/.test(q) && !/^(?:como|onde|o que|qual)/.test(q)) {
    const n = q.match(/(\d{1,3})/), v = op.volume ?? 1, novo = n ? n[1] / 100 : /mudo|sem som|(?:tir|cort|deslig)\w* o som/.test(q) ? 0 : /volt\w* o som/.test(q) ? op.volumeAntes || 1 : /aument|sub|alto|mais volume/.test(q) ? v + .2 : /baix|abaix|dimin|reduz|menos/.test(q) ? v - .2 : null
    if (novo !== null) { L.porVolume(novo); return { t: op.volume ? `Volume em ${Math.round(op.volume * 100)}%.` : 'Sem som. Diga “voltar o som” quando quiser.' } }
  }
  if (/(?:mais|fal[ae]|leia|ler|bem) (?:rapid|depress)|aceler/.test(q)) return ritmo(1.1)
  if (/mais (?:devagar|lent|calm)|desaceler|fal[ae] devagar/.test(q)) return ritmo(.9)
  if (/(?:lig|ativ|toc|coloc|poe|bot)\w* .*(?:trilha|musica)/.test(q)) { op.trilha = .5; guardarOp(); return { t: 'Trilha de cinema ligada em 50%. Ela segue o clima da cena.' } }
  if (/(?:deslig|desativ|par|tir)\w* .*(?:trilha|musica)/.test(q)) { op.trilha = 0; guardarOp(); A.tocarTrilha(null); return { t: 'Trilha desligada.' } }
  if (/^como|^o que e|^da para|^posso|ajuda|nao consigo|nao funciona|por que/.test(q)) { const g = acharAjuda(q); if (g[0]?.s > .75) return guia(g) }
  if (/resum|o que (?:ja )?aconteceu|ate aqui|relembr/.test(q)) return resumir(acharObras(q)[0]?.o || aberta || obrasDe().filter(o => o.visto && !o.demo).sort((a, b) => b.visto - a.visto)[0] || obrasDe().find(o => o.demo))
  if (/(?:quant[oa]s?|estatistic|numeros)/.test(q) && /tenho|estante|revista|hqs?|colecao|estatistic|numeros|titulos|livros|li\b/.test(q)) return numeros(q)
  if (/(?:indic|suger|recomend|proxim[ao] (?:leitura|historia|hq|revista|edicao)|o que (?:eu )?(?:leio|posso ler|ler))/.test(q)) return sugerir()
  if (m = q.match(/^(?:quem (?:e|foi|era|sao)|me fal[ae] (?:do|da|sobre)|fal[ae] sobre|o que (?:voce )?sabe sobre|conhece) (?:o |a |os |as )?(.+)/)) { const r = perfil(m[1]), w = await sobreAlgo(cru); if (w && r) return { ...w, li: [...(w.li || []), ...r.li.slice(0, 3)], cs: r.cs }; if (w || r) return w || r }
  if (m = q.match(/^(?:abr[aei]r?|ler?|leia|continuar?|retomar?|dubl[ae]r?|toc[ae]r?|quero (?:ler|ouvir))\s*(?:a |o |hq |revista |livro )*(.*)/)) { const alvo = m[1].replace(/pagina \d+/, '').trim(), pg = +q.match(/pagina (\d+)/)?.[1] || 0; if (!alvo && pg && aberta) return L.irPagina(pg), { t: 'Indo para a página ' + pg + '.' }; const r = alvo ? acharObras(alvo) : obrasDe().filter(o => o.visto && !o.lido).sort((a, b) => b.visto - a.visto).slice(0, 1).map(o => ({ o, s: 1 })); if (r.length === 1 || r[0] && r[0].s > (r[1]?.s || 0) + .2) { acoes.abrir(r[0].o, pg); return { t: `Abrindo ${r[0].o.titulo}.` } } if (r.length) return { t: 'Achei mais de uma. Qual delas?', cs: r.slice(0, 5).map(x => cartaoObra(x.o)) } }
  // o que foi ensinado
  const f = mem.fatos.filter(f => !f.alias).map(f => [parecido(f.q, q), f]).sort((a, b) => b[0] - a[0])[0]; if (f?.[0] > .7) { f[1].usos = (f[1].usos || 0) + 1; guardar(); return { t: f[1].r.replace(/^meu(?= )/i, 'Seu').replace(/^minha(?= )/i, 'Sua').replace(/^\p{Ll}/u, c => c.toUpperCase()), op: [['Não era isso', async () => { mem.fatos = mem.fatos.filter(x => x !== f[1]); await guardar(); esperandoAula = cru; return { t: 'Certo, apaguei. Qual é a resposta certa?' } }]] } }
  // cenas, revistas e ajuda disputam pela melhor pontuação
  const cena = /onde|quando|cena|pagina|quem (?:disse|diz|fal|grit|quebr|destr|mat|salv)|em que|momento|fala em que/.test(q), nesta = /nest|dest|aqui|atual/.test(q) && aberta?.id
  let quem = ''; for (const n of gente.keys()) if (new RegExp('(?:^| )' + normal(n) + ' (?:diz|disse|fala|falou|grita|gritou)').test(q)) quem = n
  const citado = cena && [...gente.keys()].some(n => n !== 'Narrador' && new RegExp('(?:^| )' + normal(n).replace(/[^a-z0-9 -]/g, '') + '(?: |$)').test(q))
  if (!cena || S.temTema(q) && !nesta && !(citado && !S.achar(q))) { await S.carregar(mem.saber); const m = S.achar(q); if ((m || foco) && (S.temTema(q) || m?.exato && !acharObras(q).length)) { const w = await sobreAlgo(cru); if (w) return w } }
  const fs = acharFalas(quem ? q.replace(normal(quem), '') : q, { obra: nesta, quem }), os = O.titulos(q).map(x => ({ o: x.o, s: 1 })), gs = /^quem (?:e|foi|era|sao) /.test(q) ? [] : acharAjuda(q)
  if (fs.length && (cena || fs[0].s > .8 && !(os[0]?.s > .8))) return cenas(fs, q)
  if (os[0]?.s > .6) return { t: os.length === 1 ? 'É esta?' : `Achei ${pl(os.length, 'título', 'títulos')}.`, cs: os.slice(0, 6).map(x => cartaoObra(x.o)), op: os.length > 6 ? [['Ver todos na estante', () => acoes.buscar(cru)]] : null }
  if (gs[0]?.s > .75) return guia(gs)
  const r = perfil(q); if (r) return r
  if (!cena) { const w = await sobreAlgo(cru); if (w) return w }
  if (fs.length) return cenas(fs, q)
  ultima = cru; const naoLidas = obrasDe().filter(o => !o.demo && !vistos.has(o.id + ':1')).length
  return { t: (S.ligada() && S.emPausa() ? 'Não tenho isso guardado, e a Wikipédia não respondeu agora. Pergunte de novo daqui a um minuto.' : navigator.onLine ? 'Essa eu ainda não sei.' : 'Essa eu ainda não sei, e sem internet não consigo pesquisar.') + (cena && naoLidas ? ` Só procuro cenas em páginas já lidas pelo app: estudei ${mem.estudadas} até agora.` : ''), op: [['Ensinar a resposta', () => { esperandoAula = cru; return { t: `Sou todo ouvidos. O que devo responder para “${cru}”?` } }], ...(naoLidas && cena ? [['Estudar a coleção', () => acoes.estudarColecao()]] : []), ['Abrir o guia', () => acoes.ajuda()]] }
}
function pronuncia(a, b) { const ps = L.minhasPronuncias().filter(p => p[0].toLowerCase() !== a.toLowerCase()); localStorage.setItem('vozhq.pron', JSON.stringify([[a, b], ...ps])); L.recarregarPronuncias() }
async function ensinar(q, r) { mem.fatos = mem.fatos.filter(f => parecido(f.q, q) < .95); mem.fatos.push({ q, r, em: Date.now() }); await guardar(); return { t: q === r ? `Aprendi: ${r}.` : `Aprendi. Quando perguntarem sobre “${q}”, eu respondo: “${r}”.` } }
function ritmo(k) { op.ritmo = Math.round(Math.min(1.3, Math.max(.8, op.ritmo * k)) * 100) / 100; guardarOp(); $('velocidade').textContent = String(op.ritmo).replace('.', ',') + '×'; return { t: `Ritmo em ${String(op.ritmo).replace('.', ',')}×. Vale a partir da próxima fala.` } }
const guia = gs => { const g = gs[0].g; return { t: g.t + '. ' + (g.p || ''), li: g.passos, op: [...(g.acao ? [['Me leva lá', () => acoes[g.acao]()]] : []), ...gs.slice(1, 3).filter(x => x.s > gs[0].s * .6).map(x => [x.g.t, () => { aprenderClique('guia:' + x.g.id); return guia([x]) }])] } }
function cenas(fs, q) { return { t: fs.length === 1 ? 'Encontrei a cena.' : 'Encontrei estas cenas, a mais provável primeiro.', cs: fs.map(({ d }) => { const o = obrasDe().find(o => o.id === d.id); return o && { capa: o.id, t: `${d.quem}: “${d.texto.length > 130 ? d.texto.slice(0, 128) + '…' : d.texto}”`, s: `${o.titulo}, página ${d.p}`, fazer: () => { aprenderClique(d.k, q); acoes.abrir(o, d.p, d.j) } } }).filter(Boolean) } }
/** O resultado escolhido sobe nas próximas buscas parecidas, e as palavras da pergunta ganham parentes novos. */
function aprenderClique(alvo, q = normal(ultima || '')) { const ws = [...new Set(palavras(q))], k = ws.join(' '); if (!k) return; const c = mem.cliques[k] ||= {}; c[alvo] = Math.min(3, (c[alvo] || 0) + 1); const d = docs.find(d => d.k === alvo); if (d) for (const w of ws) if (!df.has(w)) mem.termos[w] = [...new Set([...(mem.termos[w] || []), ...[...d.t].filter(x => df.get(x) < 12).slice(0, 3)])].slice(-8); const ks = Object.keys(mem.cliques); if (ks.length > 500) delete mem.cliques[ks[0]]; guardar() }
function perfil(nome) {
  const alvo = normal(nome).replace(/^(?:o|a|os|as) /, ''), n = [...gente.keys()].find(k => normal(k) === alvo) || [...gente.keys()].find(k => normal(k).split(/[ -]/).includes(alvo)), citado = docs.filter(d => new RegExp('(?:^|[^a-z])' + alvo.replace(/[^a-z0-9 -]/g, '') + '(?:[^a-z]|$)').test(normal(d.texto)))
  if (!n && citado.length < 1 || alvo.length < 3) return null; const g = gente.get(n), nm = n || nome.replace(/(^| )\p{L}/gu, c => c.toUpperCase()), linhas = []
  const narr = citado.filter(d => d.quem === 'Narrador').sort((a, b) => (/ (?:e|era|deus|conhecido|um|uma) /.test(normal(b.texto)) - / (?:e|era|deus|conhecido|um|uma) /.test(normal(a.texto))) || b.texto.length - a.texto.length)[0]
  if (g) { linhas.push(`Tem ${pl(g.n, 'fala', 'falas')} em ${[...g.obras].slice(0, 3).map(nomeObra).join(', ')}.`); const c = [...g.com].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); if (c.length) linhas.push('Divide cenas com ' + c.join(', ') + '.'); const e = [...g.emo].sort((a, b) => b[1] - a[1])[0]; if (e) linhas.push('Emoção mais comum: ' + e[0].toLowerCase() + '.') }
  if (narr) linhas.push(`O narrador conta: “${narr.texto}”`)
  const outros = citado.filter(d => d.quem !== nm && d.quem !== 'Narrador').slice(0, 1); if (outros[0]) linhas.push(`${/^Voz /.test(outros[0].quem) ? 'Alguém' : outros[0].quem} diz: “${outros[0].texto.slice(0, 160)}”`)
  const d = docs.find(d => d.quem === n) || citado[0]; return { t: `O que aprendi sobre ${nm} lendo a sua coleção:`, li: linhas, cs: d ? cenas([{ d }], alvo).cs : null }
}
async function resumir(o) {
  if (!o) return { t: 'Abra uma história primeiro, e eu resumo o que já foi lido.' }; const lim = o.lido ? 1e9 : o.pagina || 1, ds = docs.filter(d => d.id === o.id && d.p <= lim).sort((a, b) => a.p - b.p || a.j - b.j); if (ds.length < 3) return { t: `Ainda li pouco de ${o.titulo} para resumir.` }
  if (IA.disponivel() && navigator.onLine) try { return { t: await IA.conversar(`Resuma em até 5 frases, em português do Brasil, a história até aqui, sem inventar nada além das falas.\n\n${ds.slice(-160).map(d => d.quem + ': ' + d.texto).join('\n').slice(-14000)}`) } } catch (e) { console.warn(e) }
  const nar = ds.filter(d => d.quem === 'Narrador' && d.texto.length > 28 && d.texto.length < 320), esc = nar.length > 2 ? nar : ds.filter(d => d.texto.length > 45), pas = Math.max(1, esc.length / 6), li = []; for (let i = 0; i < esc.length && li.length < 6; i += pas) { const d = esc[i | 0]; li.push(`Pág. ${d.p}: ${d.quem === 'Narrador' ? '' : d.quem + ', '}“${d.texto}”`) }
  const c = {}; ds.forEach(d => !/^(?:Narrador|Voz )/.test(d.quem) && (c[d.quem] = (c[d.quem] || 0) + 1)); const ps = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]); return { t: `${o.titulo}, até a página ${Math.min(lim, o.total || lim)}.` + (ps.length ? ' Em cena: ' + ps.join(', ') + '.' : ''), li }
}
function numeros() { const os = obrasDe().filter(o => !o.demo), l = os.filter(o => o.lido).length, a = os.filter(o => o.visto && !o.lido).length, top = [...gente].sort((a, b) => b[1].n - a[1].n)[0]; return { t: 'Sua coleção em números:', li: [pl(os.length, 'título', 'títulos') + ' em ' + pl(new Set(os.map(o => o.serie)).size, 'série', 'séries'), pl(l, 'lido', 'lidos') + ', ' + a + ' em andamento', pl(vistos.size, 'página estudada', 'páginas estudadas') + ' e ' + pl(docs.length, 'fala', 'falas'), top && `Quem mais fala: ${top[0]}`].filter(Boolean) } }
function sugerir() { const os = porPublicacao(obrasDe().filter(o => !o.demo)), l = os.filter(o => o.visto && !o.lido).sort((a, b) => b.visto - a.visto)[0], u = os.filter(o => o.lido).sort((a, b) => b.visto - a.visto)[0], s = u && os.filter(o => o.serie === u.serie), p = s?.[s.indexOf(u) + 1], fav = {}; os.forEach(o => o.visto && (fav[o.serie] = (fav[o.serie] || 0) + 1)); const f = Object.entries(fav).sort((a, b) => b[1] - a[1])[0]?.[0], n = os.find(o => o.serie === f && !o.visto) || os.filter(o => !o.visto)[Math.random() * os.filter(o => !o.visto).length | 0], r = [...new Set([l, p, n].filter(Boolean))]; return r.length ? { t: l ? 'Eu começaria por onde você parou.' : 'Aposto nesta:', cs: r.slice(0, 3).map(o => cartaoObra(o)) } : { t: 'Sua estante ainda está vazia. Traga umas revistas e eu escolho.', op: [['Adicionar', () => acoes.adicionar()]] } }
/** O que aprendeu de pronúncia lendo as revistas. */
function contarDiccao() {
  const a = DC.aprendidas(), d = DC.duvidas(); if (!a.length && !d.length) return { t: 'Ainda não estudei pronúncias. Abra uma revista: a cada página eu anoto os nomes difíceis e como dizer cada um.' }
  return { t: `Lendo com você, aprendi a dizer ${pl(a.length, 'palavra difícil', 'palavras difíceis')}.` + (d.length ? ` Tenho dúvida em ${pl(d.length, 'outra', 'outras')}: ${d.slice(0, 4).map(x => x.w).join(', ')}.` : ''), li: a.slice(0, 6).map(x => `${x.w}: “${x.f}”`), op: [['Abrir o dicionário', () => acoes.dicionario()]] }
}
async function contar() { const n = Object.keys(mem.cliques).length, b = await S.carregar(mem.saber), w = Object.values(mem.saber); return { t: `Tenho ${b.e.length} artigos e ${b.f.length} fichas de personagens guardados` + (w.length ? `, e já pesquisei mais ${pl(w.length, 'assunto', 'assuntos')} (o último foi ${w.sort((a, c) => c.em - a.em)[0].n})` : '') + `. Estudei ${pl(vistos.size, 'página', 'páginas')} sozinho, conheço ${pl(gente.size, 'personagem', 'personagens')} e afinei ${pl(n, 'busca', 'buscas')} com as suas escolhas.` + (mem.fatos.length ? ' Você me ensinou:' : ' Você ainda não me ensinou nada: diga “aprenda que…”.'), fatos: mem.fatos } }

// ───────── painel ─────────
export const cara = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-72 -128 144 140'); s.setAttribute('class', 'bitoca'); s.innerHTML = '<path d="M0-74v-34" stroke="#17110f" stroke-width="7"/><circle cx="0" cy="-114" r="11" fill="#e6392f"/><rect x="-66" y="-76" width="132" height="82" rx="30" fill="#7cc3cf" stroke="#17110f" stroke-width="6"/><rect x="-48" y="-56" width="96" height="44" rx="21" fill="#12262c"/><g class="olhos" fill="#7cf0ff"><circle cx="-20" cy="-34" r="10"/><circle cx="20" cy="-34" r="10"/></g>'; return s }
const saudacao = () => { const h = new Date().getHours(); return (h < 5 ? 'Madrugada boa para um gibi.' : h < 12 ? 'Bom dia!' : h < 18 ? 'Boa tarde!' : 'Boa noite!') + ' O que vamos achar?' }
const sugestoes = () => { const o = L.atual(), g = [...gente].sort((a, b) => b[1].n - a[1].n)[0]?.[0]; return [o ? 'Resuma até aqui' : 'O que eu leio agora?', g ? `Quem é ${g}?` : 'O que você faz?', o ? 'Mais devagar' : 'Como troco uma voz?', IA.disponivel() ? 'O que você aprendeu?' : 'Ligar o cérebro de IA'] }
let falarAlto = localStorage.getItem('vozhq.bitocavoz') !== '0', capaDe = async () => ''
function balao(r) {
  const n = el('div', { class: 'msg dele' }, el('p', {}, r.t)); if (r.feitos?.length) n.append(el('ul', { class: 'feitos' }, r.feitos.map(x => el('li', {}, x)))); if (r.aviso) n.append(el('small', { class: 'avisoia' }, r.aviso)); if (r.li?.length) n.append(el('ul', {}, r.li.map(x => el('li', {}, x))))
  if (r.fatos?.length) n.append(el('ul', { class: 'fatos' }, r.fatos.map(f => el('li', {}, el('span', {}, f.r), el('button', { class: 'ic', 'aria-label': 'Esquecer: ' + f.r, onclick: async e => { mem.fatos = mem.fatos.filter(x => x !== f); await guardar(); e.target.closest('li').remove() } }, icone('x'))))))
  if (/^https:/.test(r.fonte)) n.append(el('a', { class: 'fonte', href: r.fonte, target: '_blank', rel: 'noopener noreferrer' }, 'Fonte: Wikipédia, CC BY-SA'))
  for (const c of r.cs || []) { const im = el('img', { alt: '' }); capaDe(c.capa).then(u => u && (im.src = u)); n.append(el('button', { class: 'achado', onclick: () => { c.fazer(); if (innerWidth < 820) fecharPainel() } }, im, el('span', {}, el('b', {}, c.t), el('small', {}, c.s || '')))) }
  if (r.op?.length) n.append(el('div', { class: 'fichas' }, r.op.map(([t, f]) => el('button', { onclick: async e => { e.target.closest('.fichas').remove(); const x = await (typeof f === 'string' ? responder(f) : f()); if (x?.t) dizer(x, !(x.feito && L.depurar().tocando)) } }, t)))); if (r.sug) n.append(el('div', { class: 'fichas' }, r.sug.map(s => el('button', { onclick: () => enviar(s) }, s)))); return n
}
// ───────── voz do Bitoca ─────────
export const vozDele = () => localStorage.getItem('vozhq.bitocaquem') || 'gael'
/** O que a tela mostra vira conversa: sem links, sem abreviação, e cada item da lista termina como frase. */
export function paraOuvir(r) {
  const fim = t => (t = String(t || '').trim()) && (/[.!?…”"]$/.test(t) ? t : t.replace(/[:;,]$/, '') + '.'), c = (r.cs || []).slice(0, 2).map(c => fim(c.t) + (c.s ? ' ' + fim(c.s) : ''))
  return [fim(r.t), ...(r.li || []).map(fim), ...(r.fatos || []).slice(0, 5).map(f => fim(f.r)), ...c].filter(Boolean).join(' ')
    .replace(/https?:\/\/\S+|\p{Extended_Pictographic}/gu, '').replace(/\bpágs?\.\s*/giu, 'página ').replace(/\bvol\.\s*/giu, 'volume ').replace(/\bn[ºo°]\.?\s*(?=\d)/giu, 'número ').replace(/#\s*(?=\d)/g, 'número ').replace(/\s*[·•|]\s*/g, ', ').replace(/\((\d{4})\)/g, ', de $1,').replace(/,\s*([.,])/g, '$1').replace(/\s+([,.])/g, '$1').replace(/\s+/g, ' ').trim()
}
/** Frases curtas em grupos: a primeira começa logo, e a próxima é gravada enquanto ele fala. */
const trechos = t => { const o = []; for (const f of t.match(/[^.!?…]+[.!?…]+["”’)]*\s*|[^.!?…]+$/g) || []) { const u = o.at(-1); if (u && o.length > 1 && u.length + f.length < 190 || u && u.length < 28) o[o.length - 1] += f; else o.push(f) } return o.map(x => x.trim()).filter(x => /[\p{L}\d]/u.test(x)) }
let vezVoz = 0
export function calar() { vezVoz++; $('caraBitoca').classList.remove('falando'); if (!L.depurar().tocando) A.parar() }
export async function falar(r) {
  L.parar(); calar(); const eu = vezVoz, fs = trechos(paraOuvir(r)).slice(0, 14).map(texto => ({ texto, quem: 'Bitoca', emocao: /!$/.test(texto) && texto.length < 90 ? 'Alegria' : /\?$/.test(texto) ? 'Dúvida' : 'Natural', forca: .45 }))
  if (!fs.length) return; A.ligar(); await L.prepararTexto(); const pr = fs.map(f => A.preparar(f, { voz: vozDele() }, { ...op, atuacao: 1, leitura: 'bitoca' })); $('caraBitoca').classList.add('falando')
  try { for (let k = 0; k < fs.length; k++) { const g = pr[k].gravar(0); if (pr[k + 1]) g.then(() => pr[k + 1].gravar(0)).catch(() => {}); await g; if (eu !== vezVoz || !await A.dublar(pr[k], fs[k])) break; if (k + 1 < fs.length) await new Promise(ok => setTimeout(ok, 210)); if (eu !== vezVoz) break } }
  catch (e) { console.warn('voz do Bitoca', e); const v = window.speechSynthesis?.getVoices().find(v => /^pt[-_]BR/i.test(v.lang)); if (v && eu === vezVoz) { const u = new SpeechSynthesisUtterance(paraOuvir(r)); u.voice = v; u.lang = v.lang; u.volume = Math.min(1, op.volume ?? 1); speechSynthesis.speak(u) } else recado('A voz ainda está sendo preparada. Toque em Ouvir daqui a pouco.') }
  if (eu === vezVoz) $('caraBitoca').classList.remove('falando')
}
/** Durante a dublagem, um comando curto ("mais devagar") não interrompe a história. */
function dizer(r, falada = true) { const c = $('conversa'), n = balao(r); if (r.t) n.append(el('button', { class: 'ouvir', onclick: () => falar(r) }, icone('som'), 'Ouvir')); c.append(n); n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (falada && falarAlto && r.t && !(L.depurar().tocando && r.t.length < 90 && !r.li && !r.cs)) falar(r) }
let nesta = 0
export async function enviar(t) {
  t = t.trim(); if (!t) return; const eu = ++nesta; AG.interromper(); calar(); A.ligar(); ultima = CHAVE.test(t) ? '' : t; $('conversa').append(el('div', { class: 'msg eu' }, t.replace(CHAVE, '••••••••'))); $('pergunta').value = ''
  const txt = el('span', {}, 'Pensando'), p = el('div', { class: 'msg dele pensando' }, txt, el('button', { class: 'pararia', onclick: () => AG.interromper() }, 'Parar')); $('conversa').append(p); p.scrollIntoView({ block: 'nearest' }); let r
  const andou = s => { txt.textContent = s; p.scrollIntoView({ block: 'nearest' }) }; AG.aoAndar(andou)
  try { r = await responder(t, andou) } catch (e) { console.error(e); r = { t: 'Dei um curto aqui. Tenta perguntar de outro jeito?' } }
  p.remove(); if (!r) return; const agiu = r.feito || r.feitos?.length, tocando = L.depurar().tocando; dizer(r, eu === nesta && !(agiu && tocando)); if (agiu && L.atual() && innerWidth < 820 && !r.cs?.length) { recado(r.feitos?.length ? r.feitos.join('. ') + '.' : r.t, 4500); fecharPainel() }
}
export function abrirPainel() { $('bitoca').hidden = false; if (falarAlto && !A.estado.vozPronta) A.aquecer().catch(() => {}); document.body.classList.add('combitoca'); if (!$('conversa').children.length) estudar().then(() => { const nova = localStorage.getItem('vozhq.bitocaversao') !== VERSAO; dizer({ t: nova ? `Oi, eu sou o Bitoca! Acho revistas e cenas, executo os seus comandos e converso sobre Marvel, DC e cinema. Pode mandar mais de um de uma vez: “abra o Thor e fale mais devagar”. Já li o guia da versão ${VERSAO}.` : saudacao(), sug: sugestoes() }, false); localStorage.setItem('vozhq.bitocaversao', VERSAO) }); if (innerWidth > 820) $('pergunta').focus() }
export function fecharPainel() { calar(); $('bitoca').hidden = true; document.body.classList.remove('combitoca') }
export async function iniciar({ obras, capa, ...a }) {
  obrasDe = obras; capaDe = async id => { const o = obras().find(o => o.id === id); return o ? capa(o) : '' }; acoes = { ...a, bitoca: () => dizer({ t: 'Estou aqui! Pode perguntar.', sug: sugestoes() }) }; mem = { ...NOVA(), ...await banco.ler('geral', 'bitoca') }
  AG.ligar({ obras, acoes, acharObras: q => acharObras(normal(q)), acharFalas: (q, o) => acharFalas(normal(q), o), docs: () => docs, sobre: q => sobreAlgo(q), ajuda: q => acharAjuda(normal(q)), fatos: () => mem.fatos, ensinar, cartao: cartaoObra, pronuncia, resumir, sugerir })
  mem.saber ||= {}; setTimeout(() => S.carregar(mem.saber), 3000); setInterval(() => estudarSozinho().catch(e => console.warn(e)), 9e4); $('versaoBitoca').textContent = 'Guia da versão ' + VERSAO; $('caraBitoca').append(cara()); $('abrirBitoca').prepend(cara()); $('bBitoca').prepend(cara())
  $('abrirBitoca').onclick = $('bBitoca').onclick = () => $('bitoca').hidden ? abrirPainel() : fecharPainel(); $('fecharBitoca').onclick = fecharPainel
  $('formBitoca').onsubmit = e => { e.preventDefault(); enviar($('pergunta').value) }
  const v = $('vozBitoca'), pintar = () => v.setAttribute('aria-pressed', falarAlto); pintar(); v.onclick = () => { falarAlto = !falarAlto; localStorage.setItem('vozhq.bitocavoz', falarAlto ? '1' : '0'); pintar(); if (!falarAlto) calar(); recado(falarAlto ? 'Bitoca responde em voz alta' : 'Bitoca em silêncio') }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (R && !window.VozNativa) { $('micBitoca').hidden = false; $('micBitoca').onclick = () => { const r = new R(); r.lang = 'pt-BR'; r.onresult = e => enviar(e.results[0][0].transcript); r.onerror = e => recado(e.error === 'not-allowed' ? 'O microfone está bloqueado neste navegador' : 'Não ouvi. O ditado precisa de internet.'); r.start(); recado('Pode falar', 4000) } }
}

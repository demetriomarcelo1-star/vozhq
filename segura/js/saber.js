// VozHQ · O que o Bitoca sabe do mundo: biblioteca de heróis no aparelho e estudo na Wikipédia.
import { normal } from './guia.js'
export const limpo = s => normal(s || '').replace(/[^a-z0-9]+/g, ' ').trim()
let base = null, porNome = new Map(), fichas = null
const juntar = (e, extra) => { for (const a of e.a) { const l = porNome.get(a) || []; if (!l.includes(e)) extra ? l.unshift(e) : l.push(e); porNome.set(a, l) } }
export function carregar(estudados = {}) {
  return base ||= fetch('./saber.json').then(r => { if (!r.ok) throw Error('biblioteca ausente'); return r.json() }).then(d => { d.e.forEach(e => juntar(e)); fichas = d.f; for (const e of Object.values(estudados)) juntar(e, true); return d }).catch(e => { base = null; console.warn('biblioteca', e); return { e: [], f: [] } })
}
export const guardarArtigo = e => juntar(e, true)
export const total = async () => { const d = await base; return { artigos: d?.e.length || 0, fichas: d?.f.length || 0 } }

/** Palavras comuns que também são nomes de personagem: só valem quando a pergunta é sobre elas. */
const COMUNS = new Set('coisa fera anjo vespa visao nova lider questao lobo flash robin eternos noturno vampira tempestade mistico magnum colossus venom sentinela abominavel gambit apocalipse carnificina abutre lagarto electro hidra kree marvel dc sandman ares ajax fenix wanda logan loki logan titas vision wasp rocket manga watchmen'.split(' '))
export function assunto(q) {
  return limpo(q).replace(/^(?:me )?(?:diga|diz|fala|fale|conta|conte|explica|explique|responde|sabe)(?: me)? /, '').replace(/^(?:mais )?(?:sobre|tudo sobre|a historia d[oae]s?|quem (?:e|foi|era|sao|eram)|o que (?:e|foi|sao|era|significa)|qual (?:e|foi)|quais (?:sao|foram)|voce (?:conhece|sabe quem e|sabe)|conhece|me fala d[oae]s?|fala d[oae]s?|historia d[oae]s?|origem d[oae]s?) /, '').replace(/^(?:sobre |d[oae]s? |o |a |os |as |um |uma |personagem |heroi |heroina |vilao |vila )+/, '').trim()
}
/** Acha o artigo citado na pergunta. Devolve { e, resto } ou null. */
export function achar(q, negados = []) {
  const t = limpo(q), a = assunto(q), querFilme = /filme|cinema|bilheteria|diretor|dirigi|assistir|serie/.test(t); let m = null
  for (const [nome, es] of porNome) { if (m && nome.length <= m.nome.length) continue; if (!(' ' + t + ' ').includes(' ' + nome + ' ')) continue; if ((COMUNS.has(nome) || nome.length < 4) && a !== nome && !new RegExp('(?:^| )(?:do|da|o|a|de|e) ' + nome + '(?: |$)').test(t)) continue
    const l = es.filter(e => !negados.includes(e.u)); if (l.length) m = { nome, es: l } }
  if (!m) return null; const e = m.es.find(e => !!e.f === querFilme) || m.es[0]; return { e, nome: m.nome, exato: a === m.nome, resto: (' ' + t + ' ').replace(' ' + m.nome + ' ', ' ').trim() }
}
export function dois(q) { const p = limpo(q).split(/ (?:ou|x|vs|versus|contra|e) /); if (p.length < 2) return null; const l = p.map(x => achar(x)?.e).filter(Boolean); return l.length > 1 && l[0] !== l[1] ? l.slice(0, 2) : null }
/** Ficha curta de milhares de personagens menos conhecidos. */
export function ficha(q) {
  const a = assunto(q); if (!fichas || a.length < 3) return null; let r = null
  for (const l of fichas) { const [n, real, ed, lado, ano] = l.split('|'), ns = limpo(n), rs = limpo(real); if (ns === a || rs === a) { r = { n, real, ed, lado, ano }; break } if (!r && a.length > 5 && (ns.startsWith(a + ' ') || rs.startsWith(a + ' '))) r = { n, real, ed, lado, ano } }
  if (!r) return null; return `${r.n}${r.real ? ' (' + r.real + ')' : ''} é personagem da ${r.ed === 'M' ? 'Marvel' : 'DC'}${r.lado === 'h' ? ', do lado dos heróis' : r.lado === 'v' ? ', do lado dos vilões' : ''}${r.ano ? '. Apareceu pela primeira vez em ' + r.ano : ''}.`
}
const ABREV = /(?:\b(?:Sr|Sra|Dr|Dra|St|Jr|vol|Vol|ed|nº|n|vs|etc|ex|EUA|[A-Z])\.)$/
export function frases(t) { const out = []; let b = ''; for (const p of t.replace(/==+[^=\n]+==+/g, '\n').split(/(?<=[.!?])\s+|\n+/)) { b += (b ? ' ' : '') + p.trim(); if (!b || ABREV.test(b)) continue; out.push(b); b = '' } if (b) out.push(b); return out.filter(f => f.length > 20) }
const TEMAS = [
  [/cri(?:ou|ador|ado|aram)|autor|invent/, /criad[oa]s? (?:por|pel)|criador|concebid|escritor/i], [/quando|primeira|surgi|estre(?:ou|ia)|apareceu|que ano|que dia|data/, /primeira (?:aparição|vez)|estre(?:ou|ia|ar)|surgi|apareceu|lançad|(?:19|20)\d\d/i],
  [/poder|habilidade|consegue fazer|forca|arma/, /poder(?:es)?\b|habilidade|sobre-?humana|super-?força|superforça|capaz de|agilidade|invulner|magia|armadura|martelo|escudo/i], [/nome (?:verdadeiro|real)|identidade|alter ego|quem esta por tras/, /alter[- ]ego|identidade|nome verdadeiro|nome real|nascid|pseudônimo/i],
  [/inimig|vila(?:o|oes)|arqui|rival/, /inimig|vil(?:ão|ões|ã)|arqui|rival|nêmes/i], [/ator|atriz|interpret|elenco|faz o papel|vive o/, /interpretad|interpreta|vivid[oa] por|estrelad|elenco|ator|atriz|protagoniz/i], [/morr|morte|matou/, /morr|morte|mort[oa]|assassin|sacrif/i],
  [/famil|filh|pai|mae|irma|espos|casad|namor/, /filh[oa]|pai|mãe|irm[ãa]|espos|casad|casament|namor|famíli/i], [/equipe|grupo|time|membro|faz parte/, /membro|equipe|grupo|integrante|fundador|formação/i], [/diret|dirigi/, /dirigid|diretor|direção/i], [/bilheteria|arrecad|rendeu/, /arrecad|bilheteria|milhões|bilh/i],
  [/origem|como (?:ganhou|virou|surgiu|se tornou)|historia/, /origem|picad|radiação|torn(?:ou|ar)|transform|experiment|órfã|nasceu|cresceu/i], [/onde|cidade|planeta|mora|lugar/, /cidade|planeta|mora|localiza|vive em|fict[íi]ci[oa] (?:cidade|país)|reino/i], [/premio|oscar|critica/, /prêmio|Oscar|crítica|indicad|indicaç/i],
].map(([p, a]) => [new RegExp('\\b(?:' + p.source + ')'), a])
export const temTema = q => TEMAS.some(([p]) => p.test(limpo(q)))
/** Escolhe no texto as frases que respondem à pergunta. */
export function responder(texto, q, nome = '') {
  const t = limpo(q), fs = frases(texto), alvo = TEMAS.filter(([p]) => p.test(t)).map(x => x[1]), ws = t.split(' ').filter(w => w.length > 3 && !limpo(nome).includes(w) && !/^(?:quem|qual|quais|quando|onde|como|para|porque|sobre|dele|dela|deles|voce|foram|fala|conta)$/.test(w))
  if (!alvo.length && !ws.length) return null
  const l = fs.map((f, i) => { const n = limpo(f); let s = 0; for (const a of alvo) { const k = f.match(new RegExp(a.source, 'gi')); if (k) s += 2 + Math.min(2, k.length) * .6 } for (const w of ws) if (n.includes(w.slice(0, 6))) s += 1; return { f, i, s: s ? s + Math.max(0, 1 - i * .04) - Math.max(0, f.length - 420) / 300 : 0 } }).filter(x => x.s > 1.6).sort((a, b) => b.s - a.s).slice(0, 2)
  return l.length ? l.sort((a, b) => a.i - b.i).map(x => x.f).join(' ') : null
}

// ───────── Wikipédia ao vivo ─────────
const API = 'https://pt.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&', cheios = new Map()
let espera = 0
async function wiki(p) { if (Date.now() < espera) throw Error('A Wikipédia pediu uma pausa'); const r = await fetch(API + new URLSearchParams(p), { credentials: 'omit' }).catch(e => { espera = Date.now() + 45000; throw e }); if (r.status === 429) { espera = Date.now() + 1000 * (+r.headers.get('Retry-After') || 60); throw Error('A Wikipédia pediu uma pausa') } if (!r.ok) throw Error('Wikipédia ' + r.status); return r.json() }
export const emPausa = () => Date.now() < espera
export const ligada = () => localStorage.getItem('vozhq.bitocaweb') !== '0' && navigator.onLine
const HQ = /marvel|dc comics|quadrinho|banda desenhada|super-her|personagem|mang[áa]|filme|série/i
/** Procura um assunto. `hq` exige que o artigo seja do mundo das histórias. */
export async function pesquisar(q, { hq = false, negados = [] } = {}) {
  const a = assunto(q); if (a.length < 2) return null; const d = await wiki({ action: 'query', generator: 'search', gsrsearch: a, gsrlimit: 5, prop: 'extracts|info|pageprops', ppprop: 'disambiguation', exintro: 1, explaintext: 1, exlimit: 5, inprop: 'url' })
  const ws = a.split(' ').filter(w => w.length > 2), l = (d.query?.pages || []).filter(p => !p.pageprops?.disambiguation && (p.extract || '').length > 80 && !negados.includes(p.fullurl)).map(p => { const t = limpo(p.title.replace(/\([^)]*\)/, '')), c = limpo(p.extract.slice(0, 400)); return { p, s: (t === a ? 4 : 0) + ws.filter(w => t.includes(w)).length / Math.max(1, ws.length) * 3 + ws.filter(w => c.includes(w)).length / Math.max(1, ws.length) + (HQ.test(p.extract.slice(0, 300)) ? 1.2 : 0) - p.index * .15 } }).filter(x => x.s > 2 && (!hq || HQ.test(x.p.extract.slice(0, 400)))).sort((x, y) => y.s - x.s)
  if (!l.length) return null; const p = l[0].p; return { n: p.title.replace(/ \([^)]*\)$/, ''), a: [...new Set([a, limpo(p.title.replace(/\([^)]*\)/, ''))])], t: p.extract.slice(0, 1800).replace(/[^.]*$/, '') || p.extract.slice(0, 1800), u: p.fullurl, w: 1 }
}
/** Texto completo, só quando a introdução não responde. */
export async function completo(e) { if (cheios.has(e.u)) return cheios.get(e.u); if (!/^http/.test(e.u)) { const x = await pesquisar(e.n + (e.f ? ' filme' : ' quadrinhos'), { hq: true }); if (!x) return ''; const t = await completo(x); cheios.set(e.u, t); return t } const d = await wiki({ action: 'query', titles: decodeURIComponent(e.u.split('/wiki/')[1]).replace(/_/g, ' '), prop: 'extracts', explaintext: 1, redirects: 1 }), t = d.query?.pages?.[0]?.extract || ''; if (cheios.size > 12) cheios.delete(cheios.keys().next().value); cheios.set(e.u, t); return t }

// ───────── cinema ─────────
export const FILMES = {
  mcu: [['Fase 1', 'Homem de Ferro (2008); O Incrível Hulk (2008); Homem de Ferro 2 (2010); Thor (2011); Capitão América: O Primeiro Vingador (2011); Os Vingadores (2012)'], ['Fase 2', 'Homem de Ferro 3 (2013); Thor: O Mundo Sombrio (2013); Capitão América: O Soldado Invernal (2014); Guardiões da Galáxia (2014); Vingadores: Era de Ultron (2015); Homem-Formiga (2015)'], ['Fase 3', 'Capitão América: Guerra Civil (2016); Doutor Estranho (2016); Guardiões da Galáxia Vol. 2 (2017); Homem-Aranha: De Volta ao Lar (2017); Thor: Ragnarok (2017); Pantera Negra (2018); Vingadores: Guerra Infinita (2018); Homem-Formiga e a Vespa (2018); Capitã Marvel (2019); Vingadores: Ultimato (2019); Homem-Aranha: Longe de Casa (2019)'], ['Fase 4', 'Viúva Negra (2021); Shang-Chi e a Lenda dos Dez Anéis (2021); Eternos (2021); Homem-Aranha: Sem Volta para Casa (2021); Doutor Estranho no Multiverso da Loucura (2022); Thor: Amor e Trovão (2022); Pantera Negra: Wakanda para Sempre (2022)'], ['Fase 5', 'Homem-Formiga e a Vespa: Quantumania (2023); Guardiões da Galáxia Vol. 3 (2023); As Marvels (2023); Deadpool & Wolverine (2024); Capitão América: Admirável Mundo Novo (2025); Thunderbolts* (2025)'], ['Fase 6', 'Quarteto Fantástico: Primeiros Passos (2025); Homem-Aranha: Um Novo Dia (2026); Vingadores: Doutor Destino (2026); Vingadores: Guerras Secretas (previsto para 2027)']],
  dc: [['Universo Estendido', 'O Homem de Aço (2013); Batman vs Superman: A Origem da Justiça (2016); Esquadrão Suicida (2016); Mulher-Maravilha (2017); Liga da Justiça (2017); Aquaman (2018); Shazam! (2019); Aves de Rapina (2020); Mulher-Maravilha 1984 (2020); O Esquadrão Suicida (2021); Adão Negro (2022); Shazam! Fúria dos Deuses (2023); The Flash (2023); Besouro Azul (2023); Aquaman 2: O Reino Perdido (2023)'], ['Novo Universo DC', 'Comando das Criaturas, série (2024); Superman (2025); Pacificador, 2ª temporada (2025); Supergirl (2026); Lanternas, série (2026); Cara-de-Barro (2026)']],
}

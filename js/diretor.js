// VozHQ · Diretor de dublagem: descobre quem fala, com que emoção, e como isso soa.
import { chave, conhecida } from './texto.js'
import { dublador, reconhecer, generoDoTexto, todosNomes } from './elenco.js'
import { semelhanca } from './visao.js'
import { decidirJuntos } from './juntos.js'

// ritmo × tom × volume; canto = quanto a voz sobe e desce; silencio = maior pausa dentro da fala (ms); pausa antes da próxima fala (ms); reverberação extra
export const EMOCOES = {
  Natural: { ritmo: 1, tom: 1, canto: 1.15, silencio: 270, vol: 1, pausa: 260, cor: '#cfd3da' },
  Alegria: { ritmo: 1.1, tom: 1.06, canto: 1.45, silencio: 250, vol: 1.05, pausa: 230, cor: '#ffd23f' },
  Entusiasmo: { ritmo: 1.13, tom: 1.07, canto: 1.5, silencio: 240, vol: 1.12, pausa: 220, cor: '#ff9f1c' },
  Ternura: { ritmo: 0.93, tom: 1.02, canto: 1.1, silencio: 290, vol: .84, pausa: 340, cor: '#ff9ebb' },
  Tristeza: { ritmo: 0.84, tom: 0.96, canto: 0.9, silencio: 340, vol: .8, pausa: 430, cor: '#6fa8dc' },
  Raiva: { ritmo: 1.12, tom: 1.0, canto: 1.4, silencio: 240, vol: 1.22, pausa: 230, cor: '#ff4d3d', gas: .35 },
  Grito: { ritmo: 1.08, tom: 1.1, canto: 1.45, silencio: 240, vol: 1.32, pausa: 260, cor: '#ff2e2e', gas: .5, sala: .12 },
  Medo: { ritmo: 1.14, tom: 1.08, canto: 1.4, silencio: 250, vol: .9, pausa: 250, cor: '#a78bfa', tremor: .012 },
  Urgência: { ritmo: 1.2, tom: 1.05, canto: 1.35, silencio: 210, vol: 1.12, pausa: 160, cor: '#ff7a45' },
  Surpresa: { ritmo: 1.12, tom: 1.1, canto: 1.6, silencio: 250, vol: 1.08, pausa: 260, cor: '#5eead4' },
  Suspense: { ritmo: 0.88, tom: 0.965, canto: 1.05, silencio: 360, vol: .86, pausa: 450, cor: '#8b93ff', sala: .1 },
  Ameaça: { ritmo: 0.88, tom: 0.93, canto: 1.1, silencio: 320, vol: 1.02, pausa: 360, cor: '#c2413a', gas: .15 },
  Ironia: { ritmo: 0.96, tom: 1.02, canto: 1.5, silencio: 280, vol: .96, pausa: 310, cor: '#c4e538' },
  Solene: { ritmo: 0.92, tom: 0.97, canto: 1.1, silencio: 310, vol: 1.06, pausa: 360, cor: '#e7c77b', sala: .14 },
  Determinação: { ritmo: 1.05, tom: 1, canto: 1.25, silencio: 260, vol: 1.12, pausa: 260, cor: '#7bd88f' },
  Dúvida: { ritmo: 0.99, tom: 1.04, canto: 1.45, silencio: 280, vol: .95, pausa: 310, cor: '#93c5fd' },
  Cansaço: { ritmo: 0.83, tom: 0.96, canto: 0.75, silencio: 340, vol: .78, pausa: 400, cor: '#9aa3af' },
  Dor: { ritmo: 0.92, tom: 1.04, canto: 1.3, silencio: 300, vol: 1, pausa: 360, cor: '#e06666', gas: .2 },
  Pensamento: { ritmo: 0.95, tom: 0.99, canto: 1.05, silencio: 300, vol: .8, pausa: 360, cor: '#b8c0ff', sala: .22, filtro: 'pensamento' },
  Sussurro: { ritmo: 0.92, tom: 1, canto: 1, silencio: 300, vol: .55, pausa: 360, cor: '#94a3b8', filtro: 'sussurro' },
}
const R = (s, i = 'iu') => new RegExp('(?<!\\p{L})(?:' + s + ')(?!\\p{L})', i)
const PISTAS = [
  ['Sussurro', R('psiu|xiu|shh+|fale baixo|sil[êe]ncio, |bem baixinho|n[ãa]o fa[çc]a barulho|ningu[ée]m pode (?:nos )?ouvir'), 4],
  ['Urgência', R('corr[ae]m?|depressa|r[áa]pido|cuidado|fujam?|abaixe(?:m|-se)?|socorro|n[ãa]o h[áa] tempo|agora mesmo|sai(?:a|am) da[íi]|vamos embora|pare(?:m)?|segure(?:m)?(?:-se)?|atr[áa]s de voc[êe]'), 3],
  ['Raiva', R('maldit[oa]s?|idiotas?|imbecil|covardes?|desgra[çc]ad[oa]s?|canalhas?|insolentes?|como ousa|cale-se|cala a boca|chega|basta|odeio|[óo]dio|f[úu]ria|esmaga|verme|traidor(?:es)?|inferno|droga|raios'), 3],
  ['Ameaça', R('vai pagar|v[ãa]o pagar|destruir(?:ei)?|vingan[çc]a|acabar com voc[êe]s?|seu fim|implore|ajoelh[ea]|n[ãa]o sair[áa]|tremam|curvem-se|ser[áa] meu|dominarei|conquistarei|última chance|morrer[áa]s?'), 3],
  ['Medo', R('medo|apavorad[oa]|terr[íi]vel|n[ãa]o quero morrer|assustad[oa]|tremendo|deus me livre|monstro|me solte|por favor, n[ãa]o'), 2.5],
  ['Tristeza', R('sinto muito|adeus|saudades?|morreu|morto|perdi|perdemos|triste|chorand?o?|l[áa]grimas|sozinh[oa]|nunca mais|lamento|me perdoe|funeral|luto'), 2.6],
  ['Dor', R('argh+|aa+i+|ugh+|d[óo]i|minha cabe[çc]a|meu bra[çc]o|estou ferid[oa]|unf+|ai'), 2.6],
  ['Alegria', R('ha ?ha(?: ?ha)*|he ?he(?: ?he)*|viva|oba|conseguimos|que bom|maravilh(?:a|oso|osa)|feliz|parab[ée]ns|[óo]timo|adorei|legal|incr[íi]vel|uhu+|k{3,}'), 2.2],
  ['Ternura', R('meu amor|querid[oa]s?|te amo|amo voc[êe]|meu filho|minha filha|meu bem|carinho|obrigad[oa]|vai ficar tudo bem'), 2.6],
  ['Surpresa', R('(?:o )?quê|(?:o )?que(?= ?[?!])|n[ãa]o acredito|imposs[íi]vel(?= ?[?!…])|meu deus|c[ée]us(?= ?[!,])|nossa(?= ?[!,])|uau|como pode|n[ãa]o pode ser|veja[m]?(?= ?[!,])|olhe[m]?(?= ?[!,])|santo deus|essa n[ãa]o'), 2.1],
  ['Ironia', R('ah, claro|claro, claro|que gracinha|muito engra[çc]ado|velho reclam[ãa]o|s[óo] (?:me )?faltava|que surpresa|retocar a maquiagem|g[êe]nio|grande coisa|tolinh[oa]'), 2.4],
  ['Suspense', R('algo (?:est[áa]|estranho)|estranho|quem est[áa] a[íi]|escurid[ãa]o|sombras?|sil[êe]ncio|de repente|mist[ée]rio(?:so|sa)?|enquanto isso|sem saber|mal sabe[m]?|n[ãa]o faz id[ée]ia|algu[ée]m nos observa|pressinto'), 1.8],
  ['Solene', R('por odin|por asgard|em nome d[aeo]|juro|juramento|honra|eu sou (?:o|a)|deus d[oae]|poderos[oa]|destino|profecia|reino|mortais|eterno|gl[óo]ria'), 2],
  ['Determinação', R('vamos|preciso|precisamos|devo|devemos|lutar|venceremos|n[ãa]o vou desistir|avante|chegou (?:o momento|a hora)|conte comigo|deixe comigo|eu vou|assumo'), 1.6],
  ['Cansaço', R('cansad[oa]|exaust[oa]|sem for[çc]as|n[ãa]o aguento|ufa|preciso descansar'), 2.2],
]
/** Emoção + intensidade (0–1) a partir do texto, da forma do balão e da cena. */
export function sentir(texto, { tipo = 'balao', narrador = false, anterior = null, tamanho = 1 } = {}) {
  const p = {}; const soma = (k, v) => p[k] = (p[k] || 0) + v
  for (const [e, r, peso] of PISTAS) if (r.test(texto)) soma(e, peso)
  if (tipo === 'nuvem') soma('Pensamento', 1.35)
  const ex = (texto.match(/!/g) || []).length, it = (texto.match(/\?/g) || []).length, ret = /…/.test(texto), curto = texto.length < 26
  if (tipo === 'pensamento') return { emocao: 'Pensamento', forca: .7 }
  if (tipo === 'sussurro') return { emocao: 'Sussurro', forca: .8 }
  if (tipo === 'grito') { soma('Grito', 2.6); if (p.Raiva) soma('Raiva', 1.5); if (p.Urgência) soma('Urgência', 1) }
  if (ex && curto) { soma('Grito', 1.1); soma('Surpresa', it ? 1.4 : .3) }
  if (tamanho > 1.45 && ex) soma('Grito', 1.4)
  if (it && ex) soma('Surpresa', 1.6); else if (it) soma('Dúvida', 1.5)
  if (ex > 1) soma('Entusiasmo', 1.1); else if (ex) soma('Entusiasmo', .9)
  if (ret && !ex) { soma('Suspense', 1.1); soma('Tristeza', p.Tristeza ? .6 : 0) }
  if (anterior && ['Raiva', 'Urgência', 'Medo', 'Tristeza', 'Ameaça'].includes(anterior.emocao)) soma(anterior.emocao, .55)
  if (narrador) { // o narrador colore, mas não interpreta como personagem
    for (const k of ['Raiva', 'Medo', 'Dor', 'Grito', 'Ironia', 'Sussurro', 'Dúvida', 'Ternura', 'Alegria', 'Cansaço']) delete p[k]
    if (p.Urgência) p.Urgência *= .5; if (p.Entusiasmo) p.Entusiasmo *= .8; if (p.Ameaça) { soma('Suspense', p.Ameaça); delete p.Ameaça }
  }
  const [m] = Object.entries(p).sort((a, b) => b[1] - a[1])
  if (!m || m[1] < .85) return { emocao: 'Natural', forca: .5 }
  return { emocao: m[0], forca: Math.min(1, .4 + m[1] * .14 + (ex > 1 ? .1 : 0)) * (narrador ? .6 : 1) }
}

/** Receita final de interpretação. */
export function interpretar(fala, voz, { ritmo = 1, atuacao = 1 } = {}) {
  const e = EMOCOES[fala.emocao] || EMOCOES.Natural, f = (fala.forca ?? .6) * atuacao, k = x => 1 + (x - 1) * f * 1.25
  const n = fala.texto.length
  return {
    canto: Math.min(2.2, Math.max(.4, k(e.canto) * (voz.canto || 1) * (fala.cantoF || 1) * (voz.efeito === 'robo' ? .6 : 1))), silencio: Math.round(e.silencio / Math.max(.8, ritmo)), // ponto final, em ms
    ritmo: Math.min(1.6, Math.max(.6, voz.ritmo * k(e.ritmo) * (fala.ritmoF || 1) * ritmo * (n > 170 ? 1.02 : n < 18 ? .95 : 1))),
    tom: Math.min(1.32, Math.max(.7, voz.tom)), desvio: Math.min(1.045, Math.max(.96, 1 + (k(e.tom) - 1) * .4)), // o timbre é do personagem; a emoção só inclina a melodia
    volume: e.filtro === 'sussurro' ? .72 : Math.min(1.14, Math.max(.9, 1 + (k(e.vol) - 1) * .4)), gas: (e.gas || 0) * f * .3, sala: fala.tipo === 'nuvem' ? .2 : e.sala || 0, filtro: e.filtro || '', tremor: (e.tremor || 0) * f,
    pausa: Math.round(e.pausa * (/…$/.test(fala.texto) ? 1.45 : /[,;]$/.test(fala.texto) ? .5 : 1) / Math.max(.7, ritmo)), efeito: voz.efeito,
  }
}

// ───────── o jeito de cada um ─────────
/** Aprende com a correção: emoção trocada, velocidade e entonação daquele personagem naquela emoção. */
export function aprenderJeito(j, { de, para, ritmo, canto, forca, sempre }) {
  j.por ||= {}; j.troca ||= {}
  if (de && para && de !== para) { const t = j.troca[de] ||= {}; t[para] = (t[para] || 0) + 1; for (const k in t) if (k !== para) t[k] = Math.max(0, t[k] - 1) }
  else if (de && j.troca[de]) for (const k in j.troca[de]) j.troca[de][k] = Math.max(0, j.troca[de][k] - 1)
  if (sempre) j.por[para] = { ritmo, canto, forca }
  return j
}
/** Devolve a fala do jeito aprendido. O que foi marcado à mão na própria fala sempre vence. */
export function comJeito(f, j, g) {
  if (f.emocaoFixa || !j && !g) return f
  if (g) { // temperamento: colore as falas neutras e dá o andamento da pessoa
    const x = { ...f, ritmoF: g.ritmo, cantoF: g.canto }; if (g.base && f.emocao === 'Natural' && f.tipo !== 'nuvem') { x.emocao = g.base; x.forca = g.forca }
    if (!j?.por && !j?.troca) return x; f = x
  }
  const [t] = Object.entries(j.troca?.[f.emocao] || {}).sort((a, b) => b[1] - a[1]), emocao = t && t[1] >= 2 && EMOCOES[t[0]] ? t[0] : f.emocao
  const v = Object.values(j.por || {}), med = k => v.length ? v.reduce((s, x) => s + (x[k] || 1), 0) / v.length : 1, p = j.por?.[emocao]
  return { ...f, emocao, forca: p?.forca ?? f.forca, ritmoF: p?.ritmo ?? (v.length ? med('ritmo') : f.ritmoF || 1), cantoF: p?.canto ?? (v.length ? med('canto') : f.cantoF || 1) }
}

// ───────── quem fala ─────────
let nomesRe
const jaAchado = new Map(), acharNome = s => { if (jaAchado.has(s)) return jaAchado.get(s); if (jaAchado.size > 3000) jaAchado.clear(); const n = acharNome1(s); jaAchado.set(s, n); return n }
const acharNome1 = s => { nomesRe ||= new RegExp('^(?:(?:ei|oi|olá|o|a|meu|minha|caro|cara|grande|velho|poderoso) )?(' + todosNomes().sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')$', 'iu'); const m = s.trim().match(nomesRe); return m && reconhecer(m[1])?.nome }
/** Primeiro personagem citado numa narração. */
let achaPrimeiro
function primeiroNome(t, extras) { const escapa = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); achaPrimeiro ||= new RegExp('(?<!\\p{L})(?:' + todosNomes().sort((a, b) => b.length - a.length).map(escapa).join('|') + ')(?!\\p{L})', 'u'); const p0 = t.match(achaPrimeiro); let m = p0 && [p0.index, p0[0]]; for (const n of extras) { const i = t.search(new RegExp('(?<!\\p{L})' + escapa(n) + '(?!\\p{L})', 'u')); if (i >= 0 && (!m || i < m[0] || i === m[0] && n.length > m[1].length)) m = [i, n] } if (!m) return ''; const r = reconhecer(m[1]); return /^(?:Brigada|Vingadores|Quarteto|X-Men|Liga|Jovens|Guardiões)/.test(r?.nome || m[1]) ? '' : r?.nome || m[1] }
const maius = s => s.toLowerCase().replace(/(^|[ -])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
/** Nome chamado no vocativo: "Achei que não viria, Jan!" → Vespa (é com quem se fala, não quem fala). */
export function vocativo(t, extras = []) {
  const partes = [...t.matchAll(/(?:^|[,.!?…]\s*)([^,.!?…]{2,28})(?=[,!?…]|\.$)/gu)].map(m => m[1])
  for (const m of t.matchAll(/,\s*([^,.!?…]{2,28})[.!?…]/gu)) partes.push(m[1])
  const out = []
  for (const p of partes) { const c = p.trim(), n = acharNome(c) || extras.find(x => chave(x) === chave(c)); if (n && !out.includes(n)) out.push(n) }
  return out
}
// Frases que entregam quem fala, mesmo sem o nome. Só valem para quem já é esperado na história.
const ENTREGA = [
  ['Hulk', /(?<!\p{L})(?:ningu[ée]m|nada|nenhum\p{L}*)(?!\p{L})[^.!?]{0,60}(?:det[ée]m|deter|prende\p{L}*|escapa\p{L}*|machuca\p{L}*|feri\p{L}*|para\p{L}*|vence\p{L}*|derrota\p{L}*)[^.!?]{0,12}(?<!\p{L})(?:o|do|no) hulk(?!\p{L})|hulk (?:[ée]|vai) (?:o )?(?:mais forte|esmagar|destruir)/iu],
  ['Thor', /sou o deus do trov[ãa]o|meu (?:poderoso |encantado )?martelo|filho de odin,? (?:n[ãa]o|jamais|te)|loki,? meu (?:arqui-?inimigo|irm[ãa]o)|(?:maligno|maldito|amaldi[çc]oado) irm[ãa]o|(?:nobre|poderoso) odin/iu],
  ['Loki', /(?:meu|minha|meus) (?:meio-irm[ãa]o|proje[çc][ãa]o mental|feiti[çc]os?|poderes m[áa]gicos)|sou o deus da (?:trapa[çc]a|mentira)|gra[çc]as a loki|(?:maldito|tolo) thor|loki (?:[ée] p[áa]reo|vencer[áa]|triunfar[áa])|tocar[áa] loki/iu],
  ['Homem de Ferro', /(?:minha|da minha) armadura|meus? (?:transist?ores|propulsores?|raios? repulsor\p{L}*|botas a jato|sistemas? de propuls[ãa]o)|minhas baterias/iu],
  ['Homem-Formiga', /minhas (?:pequenas )?formigas|meu capacete cibern[ée]tico|ordens? [àa]s formigas/iu],
  ['Vespa', /meus ferr[õo]es|minhas (?:pr[óo]prias )?asas|(?:maravilhoso|lindo) thor/iu],
  ['Capitão América', /meu escudo|vingadores,? avante/iu], ['Homem-Aranha', /minha teia|minhas teias|meu lan[çc]ador de teias?|(?:amigo da|amig[ãa]o da) vizinhan[çc]a/iu],
  ['Wolverine', /minhas garras|meu fator de cura/iu], ['Tocha Humana', /minhas chamas|minha chama/iu], ['Surfista Prateado', /minha prancha/iu], ['Demolidor', /meu (?:sentido de )?radar/iu],
  ['Doutor Octopus', /meus (?:bra[çc]os mec[âa]nicos|tent[áa]culos)/iu], ['Magneto', /meu magnetismo|irmandade de mutantes/iu], ['Lanterna Verde', /meu anel|no dia mais claro/iu], ['Mulher-Maravilha', /meu la[çc]o|meus braceletes/iu], ['Batman', /meu batarangue|minha batcaverna/iu], ['Flash', /for[çc]a de acelera[çc][ãa]o/iu], ['Namor', /imperius rex|sou (?:o )?namor|meu reino submarino/iu],
]
export function apresentacao(t, extras = []) {
  const rad = t.match(/(?:^|[.!?…,] *)(?:aqui (?:é |fala )?(?:o |a )?)?(\p{L}[\p{L} -]{2,24}) (?:desligando|falando|na escuta|na linha)(?=[.!…]|$)/iu) // rádio: "Vespa desligando"
  if (rad) { const n = acharNome(rad[1]) || extras.find(x => chave(x) === chave(rad[1])); if (n) return n }
  const m = t.match(/(?:^|[.!?…,]\s*)(?:eu sou|sou eu,|aqui (?:é|fala)|meu nome é|pode me chamar de|me chamo)\s+(?:o |a )?([^,.!?…]{2,30})/iu)
  if (m) { const n = acharNome(m[1]) || reconhecer(m[1].trim())?.nome || extras.find(x => chave(x) === chave(m[1].trim())); if (n) return n; if (/^\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?$/u.test(m[1].trim())) return m[1].trim(); const tt = m[1].trim().match(/^(?:(?:bar[ãa]o|baronesa|doutora?|dr|dra|capit[ãa]o?|rei|rainha|pr[íi]ncipe|princesa|professora?|coronel|general|sargento|lorde|lady|conde|condessa|mestre|madame|senhora?|homem|mulher|garot[oa]) \p{L}{3,}(?:-\p{L}+)?)$/iu); if (tt) return maius(tt[0]); if (/meu nome|me chamo|chamar de/i.test(m[0]) && /^\p{L}{3,}(?: \p{L}{3,})?$/u.test(m[1].trim())) return maius(m[1].trim()) }
  if (/(?:^|[.!…] ?)hulk (?:esmaga|quer|odeia|vai|n[ãa]o|é o)(?!\p{L})/iu.test(t)) return 'Hulk'
  if (/(?:estou|fiquei|estou mesmo|t[ôo]) (?:mesmo |completamente |totalmente |toda )?invis[íi]vel/iu.test(t)) return 'Mulher Invisível'
  if (/(?<!\p{L})em chamas!/iu.test(t) && t.length < 40) return 'Tocha Humana'
  if (/hora do pau/iu.test(t)) return 'Coisa'
  if (/meu sentido (?:de )?aranha/iu.test(t)) return 'Homem-Aranha'
  if (/por odin|pelo martelo|meu martelo|meu mjolnir/iu.test(t) && !/thor/iu.test(t)) return 'Thor'
  return ''
}

const TERCEIRA = new Set(['Hulk', 'Doutor Destino', 'Thor', 'Namor', 'Groot', 'Coisa', 'Bizarro']) // falam de si pelo nome
/**
 * Atribui personagens às falas de uma página.
 * memoria = { rostos:[{nome, v:[16], n}], proximo } — aprende com correções e com textos seguros.
 */
const EQUIPES = { 'Quarteto Fantástico': ['Senhor Fantástico', 'Mulher Invisível', 'Tocha Humana', 'Coisa'], Vingadores: ['Thor', 'Hulk', 'Homem de Ferro', 'Homem-Formiga', 'Vespa', 'Capitão América'], 'X-Men': ['Ciclope', 'Jean Grey', 'Fera', 'Wolverine', 'Tempestade', 'Professor X', 'Magneto', 'Noturno', 'Vampira'], 'Liga da Justiça': ['Batman', 'Superman', 'Mulher-Maravilha', 'Flash', 'Aquaman', 'Lanterna Verde', 'Ciborgue'], 'Guerra dos Reinos': ['Thor', 'Odin', 'Loki', 'Freya', 'Malekith', 'Valquíria', 'Lady Sif', 'Homem-Aranha', 'Capitão América', 'Wolverine'] }
for (const [en, pt] of [['Fantastic Four', 'Quarteto Fantástico'], ['Avengers', 'Vingadores'], ['Uncanny X-Men', 'X-Men'], ['Justice League', 'Liga da Justiça'], ['War of the Realms', 'Guerra dos Reinos']]) EQUIPES[en] = EQUIPES[pt]
const DUPLAS = [['Thor', 'Don Blake'], ['Hulk', 'Bruce Banner'], ['Homem de Ferro', 'Tony Stark']]
// Tão marcantes que valem mesmo sem terem sido citados na história.
const MARCANTES = new Set('Hulk,Thor,Homem-Aranha,Coisa,Batman,Superman,Coringa,Wolverine,Venom,Deadpool,Goku,Vegeta,Naruto,Asterix,Obelix,Tintim,Mulher-Maravilha,Arlequina,Capitão América,Hellboy,Doutor Destino,Surfista Prateado,Demolidor'.split(','))
// De que mundo é cada um que o desenho sabe reconhecer (quem não está aqui é da Marvel). Tintim não visita os Vingadores.
const MUNDOS = { dc: 'Batman,Superman,Mulher-Maravilha,Coringa,Arlequina,Robin,Asa Noturna,Capuz Vermelho,Alfred,Comissário Gordon,Mulher-Gato,Lex Luthor,Lois Lane,Flash,Lanterna Verde,Aquaman,Ciborgue,Caçador de Marte,Arqueiro Verde,Canário Negro,Supergirl,Batgirl,Shazam,Zatanna,John Constantine,Monstro do Pântano,Estelar,Ravena,Mutano,Exterminador,Darkseid,Brainiac,Doomsday,Pinguim,Charada,Duas-Caras,Espantalho,Hera Venenosa,Bane,Senhor Frio,Killer Croc,Adão Negro', dragon: 'Goku,Vegeta,Gohan,Bulma,Piccolo,Freeza', naruto: 'Naruto,Sasuke,Sakura,Kakashi', piece: 'Luffy,Zoro,Nami,Sanji', gaules: 'Asterix,Obelix', tintim: 'Tintim,Capitão Haddock', turma: 'Mônica,Cebolinha,Cascão,Magali,Chico Bento', disney: 'Mickey,Pato Donald,Tio Patinhas,Pateta', garfield: 'Garfield', spawn: 'Spawn', hellboy: 'Hellboy', dredd: 'Juiz Dredd', conan: 'Conan' }
const mundoDe = new Map(Object.entries(MUNDOS).flatMap(([m, l]) => l.split(',').map(n => [n, m])))
const mundo = n => mundoDe.get(n) || 'marvel'
/** O mundo da revista, pelos nomes citados nela; '' enquanto não há prova bastante. */
function mundoDaRevista(memoria) {
  const c = {}; let t = 0; for (const [n, e] of Object.entries(memoria.elenco || {})) { const k = mundo(n), v = Math.min(3, e.n); if (k === 'marvel' && !DESENHADOS.has(n)) continue; c[k] = (c[k] || 0) + v; t += v }
  const [m, v] = Object.entries(c).sort((a, b) => b[1] - a[1])[0] || ['', 0]; return v >= 2 && v / t > .65 ? m : ''
}
// Marvel com desenho conhecido: só estes contam como prova de que a revista é da Marvel
const DESENHADOS = new Set('Thor,Don Blake,Hulk,Bruce Banner,Loki,Odin,Homem de Ferro,Tony Stark,Capitão América,Steve Rogers,Homem-Formiga,Gigante,Vespa,Namor,Kang,Gavião Arqueiro,Viúva Negra,Homem-Aranha,Tia May,J. Jonah Jameson,Mary Jane,Gwen Stacy,Duende Verde,Doutor Octopus,Venom,Demolidor,Elektra,Luke Cage,Punho de Ferro,Feiticeira Escarlate,Mercúrio,Visão,Ultron,Capitã Marvel,Mulher-Hulk,Rick Jones,Doutor Estranho,Pantera Negra,Thanos,Nick Fury,Wolverine,Ciclope,Jean Grey,Tempestade,Professor X,Magneto,Vampira,Noturno,Fera,Gambit,Colossus,Deadpool,Justiceiro,Senhor Fantástico,Mulher Invisível,Tocha Humana,Coisa,Doutor Destino,Galactus,Surfista Prateado'.split(','))
/** Quanto este nome é esperado nesta página: visto há pouco soma, citado há muito (ou só no sumário) não vale. null = não conta. */
function esperado(memoria, n) {
  const e = memoria.elenco?.[n], pg = memoria.folha || 0; if (!e) return null
  const v = e.v === undefined ? 99 : Math.abs(pg - e.v), c = e.c === undefined ? 99 : Math.abs(pg - e.c), k = e.t === undefined ? 99 : Math.abs(pg - e.t)
  if (v <= PESO.visto) return PESO.bv; if (c <= PESO.citado) return e.n > 1 ? PESO.bc : 0; if (k <= PESO.equipe) return PESO.bt; return null
}
// calibrado com testes/grade.sh em 3 coleções rotuladas à mão
export const PESO = { visto: 4, citado: 6, equipe: 2, bv: .02, bc: .015, bt: -.01, nuvem: .85, balao: .8, memo: .68, t: 100 }
let achaNomes
/** Personagens conhecidos citados num texto (com equipes e identidades secretas). */
const jaCitados = new Map()
export function citados(t) {
  if (jaCitados.has(t)) return new Set(jaCitados.get(t)); if (jaCitados.size > 3000) jaCitados.clear()
  achaNomes ||= new RegExp('(?<!\\p{L})(' + [...todosNomes(), ...Object.keys(EQUIPES)].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?!\\p{L})', 'giu')
  const out = new Set(); for (const m of t.matchAll(achaNomes)) { if (!/^\p{Lu}/u.test(m[1])) continue; const e = Object.keys(EQUIPES).find(k => chave(k) === chave(m[1])); if (e) EQUIPES[e].forEach(n => out.add(n)); else { const n = reconhecer(m[1])?.nome; if (n) out.add(n) } }
  jaCitados.set(t, [...out]); return out
}
// Quem se espanta com o gigante não é o gigante.
const ESPANTO = /(?<!\p{L})(?:ele est[áa] viv|(?:n[ãa]o [ée]|isso [ée]) humano|marciano|monstro|criatura|aberra[çc][ãa]o|socorro|que [ée] isso na minha frente|fujam|parad[oa],? (?:ou|sen[ãa]o)|ou eu atiro|voc[êe] viu aquilo|ele (?:arrancou|levantou|quebrou|destruiu)|essa coisa|aquela coisa|corram)/iu
const brutal = n => /monstro|rocha|titan|abismo/.test(dublador(reconhecer(n)?.voz)?.efeito || '')
/** Cruza o que a arte mostra com quem já foi citado: devolve { nome, p }. */
function olharRosto(f, cita, alheios, memoria = {}) {
  if (!f.rosto?.sim || f.rosto.vazio > .35) return null
  const deste = mundoDaRevista(memoria), sim = Object.fromEntries(Object.entries(f.rosto.sim).filter(([n]) => n[0] === '~' || !deste || mundo(n) === deste || cita.has(n))), achados = new Set()
  if (f.rosto.e) { // quem já apareceu nesta revista é reconhecido também pela lembrança do próprio desenho
    const piso = Math.max(...Object.entries(sim).filter(x => x[0][0] === '~').map(x => x[1])) - .01, soma = {}
    for (const r of memoria.rostos || []) { if (!r.e || !r.ok || /^Voz \d+$/.test(r.nome)) continue; for (const e of [r.e, ...(r.es || [])]) { const g = .15 * Math.max(0, cosseno(e, f.rosto.e) - .35); if (g > (soma[r.nome] || 0)) soma[r.nome] = g } }
    for (const n in soma) { achados.add(n); sim[n] = (sim[n] ?? piso) + soma[n] }
  }
  for (const n in sim) if (n[0] !== '~') sim[n] += esperado(memoria, n) || 0
  const fora = new Set([...(f.chama || []), ...citados(f.texto), ...(f.fora || []), ...(f.tipo === 'nuvem' ? alheios : [])]), s = Object.entries(sim).filter(([n]) => { const r = f.rosto.mulher, v = n[0] !== '~' && reconhecer(n); if (!v || r === undefined) return true; const g = dublador(v.voz).genero; return !(g === 'f' && r < .12 || g === 'm' && r > .8 && !/monstro|rocha/.test(dublador(v.voz).efeito)) }), soft = l => { const m = Math.max(...l.map(x => x[1])), e = l.map(x => [x[0], Math.exp(PESO.t * (x[1] - m))]), t = e.reduce((a, x) => a + x[1], 0); return e.map(x => [x[0], x[1] / t]).sort((a, b) => b[1] - a[1]) }
  const soDesenho = n => { const m = Math.max(...Object.values(f.rosto.sim)); return Math.exp(100 * ((f.rosto.sim[n] ?? -9) - m)) } // 1 = o desenho sozinho já aponta para ele
  const pavor = ESPANTO.test(f.texto), serve = n => !(pavor && brutal(n))
  const perto = soft(s.filter(x => x[0][0] === '~' || (esperado(memoria, x[0]) !== null || achados.has(x[0])) && !fora.has(x[0])))[0], longe = soft(s)[0]
  if (perto[0][0] !== '~' && serve(perto[0]) && perto[1] > (MARCANTES.has(perto[0]) || /Homem de Ferro|Loki|Homem-Formiga|Mulher Invisível/.test(perto[0]) ? .5 : .74)) return { nome: perto[0], p: perto[1], so: Math.min(1, soDesenho(perto[0])) }
  if (MARCANTES.has(longe[0]) && !fora.has(longe[0]) && serve(longe[0]) && longe[1] > .85) return { nome: longe[0], p: longe[1] * .95 }
  return null
}

// ───────── sexo, idade e porte ─────────
const PX = s => new RegExp('(?<!\\p{L})(?:' + s + ')(?!\\p{L})', 'iu')
const T_CRI = PX('papai|mam[ãa]e|paizinho|m[ãa]ezinha|manh[êe]|titio|titia|meu brinquedo|t[ôo] com medo|professorinha|quando eu crescer|sou crian[çc]a|tenho (?:cinco|seis|sete|oito|nove|dez|onze) anos'), T_JOV = PX('meus pais|minha professora|(?:na|da|pra) escola|col[ée]gio|dever de casa|prova de (?:matem[áa]tica|qu[íi]mica|f[íi]sica|hist[óo]ria)|irado|maneiro|tipo assim|galera|sou adolescente|baile da escola'), T_IDO = PX('meu (?:jovem|rapaz)|minha jovem|no meu tempo|na minha idade|nos meus tempos|meus netos|meu neto|minha neta|quando eu era (?:jovem|mo[çc][oa])|meus velhos ossos|sou (?:um |uma )?velh[oa]|estou velh[oa]'), T_BRU = PX('man[ée]|ot[áa]rio|seus? moleques?|mermão|quebrar (?:a|sua|tua) cara|arrebentar|esmagar|te parto|vou te amassar|p[ôo]rra|baita|fracotes?|cambada|chefe'), T_FIN = PX('por gentileza|encantador|ador[áa]vel|perdoe a intromiss[ãa]o|que indelicadeza|queridinh[oa]|com licen[çc]a|sinto muito, senhora?|lamento, senhora?|fino gosto|divino')
/** Junta as provas de cada fala (desenho e palavras) para descrever o personagem. */
function somarPerfil(m, f) {
  const p = (m.perfis ||= {})[f.quem] ||= { n: 0, g: 0, crianca: 0, jovem: 0, idoso: 0, bruto: 0, criatura: 0, robo: 0, fino: 0 }, r = f.rosto, t = f.texto
  if (r?.classes && r.vazio < .35) { const k = 1 - r.vazio, c = r.classes, l = Math.max(-3, Math.min(3, Math.log((r.mulher + .02) / (1.02 - r.mulher)))); p.n += k; p.g += l * k; for (const x of ['crianca', 'jovem', 'idoso', 'bruto', 'criatura', 'robo']) p[x] += c[x] * k }
  if (f.genero) p.g += f.genero === 'f' ? 5 : -5
  if (T_CRI.test(t)) p.tc = (p.tc || 0) + 1; if (T_JOV.test(t)) p.tj = (p.tj || 0) + 1; if (T_IDO.test(t)) p.ti = (p.ti || 0) + 1; if (T_BRU.test(t)) p.tb = (p.tb || 0) + 1; if (T_FIN.test(t)) p.fino++
}
/** Conclusão sobre o personagem; `certo` diz se já há prova bastante para trocar uma voz escolhida antes. */
export function perfilDe(m, quem) {
  const p = m?.perfis?.[quem]; if (!p) return null
  const n = Math.max(1, p.n), md = k => p[k] / n, tem = p.n > .5, o = { genero: p.g > .8 ? 'f' : p.g < -.35 ? 'm' : '', idade: '', tipo: '', porte: '', certo: Math.abs(p.g) > 2 }
  if (tem && md('robo') > .75) o.tipo = 'robo'; else if (tem && (md('criatura') > .6 || md('bruto') > .75 || md('bruto') + md('criatura') > .8)) o.tipo = 'monstro'
  if (p.tc && !(tem && md('idoso') > .5) || tem && md('crianca') > .62) o.idade = 'crianca'; else if (p.ti || tem && md('idoso') > .6) o.idade = 'idoso'; else if (p.tj || tem && md('jovem') > .6) o.idade = 'jovem'
  if (!o.tipo && !o.idade && o.genero !== 'f') { if (p.tb && p.tb >= p.fino || tem && md('bruto') > .4) o.porte = 'bruto'; else if (p.fino) o.porte = 'fino' }
  return o
}

// Narração escrita numa caixa clara, que parece balão: quem conta a história abre com tempo ou lugar, fala dos outros e nunca de si nem com alguém.
const ABRE = /^(?:(?:mas|e|assim),? )?(?:por onde andar[áa] [oa] |neste instante el[ea] |enquanto(?: isso)?(?!\p{L})|(?:segundos|minutos|horas|dias|semanas|meses|anos|momentos|instantes) (?:depois|mais tarde|antes)|(?:pouco|logo|muito) (?:depois|antes)|mais tarde|em (?:seguida|minutos|segundos|instantes|breve)|s[úu]bit[oa](?:mente)?|de repente|(?:e|mas) ent[ãa]o,|naquel[ea] (?:momento|instante|noite|dia|manh[ãa]|tarde)|ness[ea] (?:momento|instante|noite)|na (?:manh[ãa]|noite) seguinte|no dia seguinte|de volta (?:a|à|ao|às|aos)(?!\p{L})|(?:n[ao]|em) [^,.!?…]{3,40}, (?:um|uma|o|a|os|as|dentro) |o lugar:|a [ée]poca:|longe dali|em outr[oa] |n[ãa]o muito longe|s?sim que |quando [oa] |totalmente )/iu
const PESSOA = /(?<!\p{L})(?:eu|me|mim|comigo|meus?|minhas?|voc[êe]s?|te|ti|teus?|tuas?|n[óo]s|nos|noss[oa]s?|a gente|estou|estamos|sou|somos|vou|vamos|posso|podemos|tenho|temos|preciso|precisamos|quero|queremos|sei|sabemos|devo|devemos|acho|creio|fui|vi|veja[m]?|olhe[m]?|ei|hah?|bah|ah|oh|uau|droga|senhor(?:a|es)?|aqui|(?:\p{L}{2,})(?:arei|erei|irei|aremos|eremos|iremos))(?!\p{L})/iu
const CONTA = /(?<!\p{L})(?:um indiv[íi]duo|uma (?:figura|voz|estranha|gigantesca|enorme|pequena|poderosa)|(?:seu|seus|sua|suas) (?:poderos|incr[íi]ve|perseguidor|pr[óo]pri)\p{L}*|como (?:um raio|se|em resposta)|come[çc]a a|se abre|atravessando|deixando|observa|assiste|acredita que)(?!\p{L})/iu
export function ehNarracao(t) { return t.split(/\s+/).length >= 5 && !PESSOA.test(t) && !/^["“]/.test(t) && !/\?!|!!/.test(t) && ABRE.test(t) && (/(?:…|\.)$/.test(t) || t.length > 60 || CONTA.test(t)) }

/** Confere o que a IA respondeu: narração é do Narrador, e quem é chamado pelo nome não é quem fala. */
export function conferirIA(falas) {
  for (const f of falas) if (f.quem !== 'Narrador') {
    if (ehNarracao(f.texto)) { f.quem = 'Narrador'; f.perfil = {}; continue }
    const n = reconhecer(f.quem)?.nome
    if (n && vocativo(f.texto).includes(n) && !new RegExp('(?:sou|chamo|aqui [ée]|eu,) (?:[oa] )?(?:\\p{L}+ )?' + n, 'iu').test(f.texto)) f.suspeita = n
  }
  falas.forEach((f, i) => { // só troca quando a conversa do mesmo quadro mostra com quem ele fala
    if (!f.suspeita) return; const v = [falas[i - 1], falas[i + 1]].filter(g => g && g.quem !== 'Narrador' && g.quem !== f.suspeita && !g.suspeita && String(g.quadro) === String(f.quadro))
    if (v.length === 1) { f.quem = v[0].quem; f.perfil = v[0].perfil } delete f.suspeita
  })
  return falas
}

export function atribuir(falas, memoria, extras = [], titulo = '', pagina = 0) {
  memoria.rostos ||= []; memoria.proximo ||= 1
  for (const f of falas) if (f.rosto?.vazio > .5) f.visual = null // não há ninguém no recorte: não serve de lembrança
  const usados = new Map()
  memoria.pares ||= {}
  // 1. narrador × personagem
  const comCor = falas.some(f => f.tipo === 'legenda' && f.sat > 24)
  for (const f of falas) {
    if (f.travado) continue
    if (f.tipo === 'legenda' && comCor && f.sat < 12 && /!/.test(f.texto)) f.tipo = 'nuvem' // branco e exclamando, numa página de legendas coloridas: é pensamento cortado pela moldura
    const cor = f.sat > 34, t = f.texto
    const pessoal = /(?<!\p{L})(?:eu|meu|minha|voc[êe]s?|vamos|me|n[óo]s|estou|sou|preciso)(?!\p{L})/iu.test(t)
    const recorda = /^(?:enquanto|naquel[ea]|mais tarde|logo|horas|minutos|dias|em outr[oa]|longe|a seguir|e assim|de repente|h[áa] muito|era uma vez|no dia|na manh[ãa]|pr[óo]xim|continua|fim|capítulo|parte|mas )/iu.test(t)
    f.narra = f.tipo === 'legenda' && (cor || !pessoal || recorda) || f.tipo === 'titulo' || f.tipo === 'solto' && (f.claro < 150 || cor || recorda || !f.noQuadro)
    if (!f.narra && /^(?:balao|nuvem|legenda|solto)$/.test(f.tipo) && ehNarracao(t)) f.narra = f.contada = true
    if (f.narra) { f.quem = 'Narrador'; f.certeza = f.tipo === 'legenda' || f.contada ? .9 : .6 }
  }
  falas.forEach((f, i) => { // a narração termina em "…" e continua na caixa seguinte
    const a = falas[i - 1]; if (!f.narra && !f.travado && a?.narra && a.tipo !== 'titulo' && /(?:…|\.\.\.)$/.test(a.texto) && /^(?:…|\.\.\.)\s*\p{Ll}/u.test(f.texto) && f.texto.split(/\s+/).length > 4 && !PESSOA.test(f.texto)) { f.narra = f.contada = true; f.quem = 'Narrador'; f.certeza = .9 }
  })
  for (const f of falas) if (f.tipo === 'nuvem' && /^(?:chamando|al[ôo]|aten[çc][ãa]o)|c[âa]mbio!?$/iu.test(f.texto)) f.tipo = 'balao' // rádio, não pensamento
  // 2. pistas no texto (nome próprio desconhecido chamado duas vezes na obra também entra no elenco)
  memoria.chamados ||= {}
  for (const f of falas) if (!f.narra) for (const m of f.texto.matchAll(/(?:^|[.!?…,] *)(\p{L}{4,14})(?=,|[!?.…]*$)/gu)) { const w = m[1]; if (conhecida(w) || acharNome(w) || (f.conf ?? 1) < .93) continue; const n = maius(w); memoria.chamados[n] = (memoria.chamados[n] || 0) + 1 }
  extras = [...extras, ...Object.keys(memoria.chamados).filter(n => memoria.chamados[n] > 1)]
  for (const f of falas) if (f.narra && f.tipo === 'solto' && /\p{L}+ (?:desligando|na escuta)[.!…]?$/iu.test(f.texto)) { f.narra = false; f.tipo = 'balao' }
  for (const f of falas) if (!f.narra && !f.travado) {
    f.quem = apresentacao(f.texto, extras); f.certeza = f.quem ? .95 : 0; f.chama = vocativo(f.texto, extras); f.genero = generoDoTexto(f.texto)
    f.pista = f.quem ? '' : ENTREGA.find(([n, x]) => x.test(f.texto) && !f.chama.includes(n))?.[0] || ''
    if (f.quem) f.chama = f.chama.filter(n => n !== f.quem)
  }
  // 2b. quem aparece na arte, no ponto para onde o balão aponta
  const cita = new Set(memoria.cita ||= []); for (const t of [titulo, ...falas.map(f => f.texto)]) for (const n of citados(t)) cita.add(n)
  for (const e of extras) { const n = reconhecer(e)?.nome; if (n) cita.add(n) }
  // "Capitão!" sozinho pode ser qualquer oficial: só é o América se a história falar dele
  memoria.america ||= [titulo, ...(falas.some(f => !f.narra) ? falas.map(f => f.texto) : [])].some(t => /capit[ãa]o américa|capit[ãa]o america|steve rogers|sentinela da liberdade/iu.test(t)) // o sumário não conta
  if (!memoria.america) { cita.delete('Capitão América'); for (const f of falas) if (f.chama) f.chama = f.chama.filter(n => n !== 'Capitão América') }
  for (const [a, b] of DUPLAS) { if (cita.has(b)) cita.add(a) }
  // quem diz "o Dr. Banner" ou "você era o Banner" não é o Banner
  for (const f of falas) if (!f.narra && !f.travado) {
    f.fora = new Set()
    for (const m of f.texto.matchAll(/(?<!\p{L})(voc[êe] (?:[ée]|era|foi) (?:mesmo )?o|voc[êe] (?:[ée]|era|foi) (?:mesmo )?a|era o|era a|o|a|do|da|ao|no|na|pelo|pela|como|com o|contra) (?:dr\.? |dra\.? |doutora? |senhora? |madame )?(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)?)/gu)) {
      if (/(?:sou|chamo|chamam|chamem|nome [ée]) (?:de )?$/iu.test(f.texto.slice(0, m.index))) continue
      const com = /voc[êe]/iu.test(m[1]) || /^era/iu.test(m[1]) && /voc[êe]/iu.test(f.texto.slice(0, m.index))
      for (const n of citados(m[2])) if (!TERCEIRA.has(n) || com) { f.fora.add(n); if (com) for (const p of DUPLAS) if (p.includes(n)) p.forEach(x => f.fora.add(x)) }
    }
    if (f.quem && f.certeza >= .93) f.fora.delete(f.quem)
  }
  memoria.cita = [...cita]
  // presença: página só de prosa (sumário, introdução) não põe ninguém em cena
  memoria.elenco ||= {}; memoria.folha = pagina || (memoria.folha || 0) + 1
  const prosa = !falas.some(f => !f.narra), anotar = (n, k) => { const e = memoria.elenco[n] ||= { n: 0 }; if (k) { e[k] = memoria.folha; if (k === 'c') e.n++ } else e.n ||= 1 }
  const equipe = t => Object.keys(EQUIPES).filter(k => new RegExp('(?<!\\p{L})' + k + '(?!\\p{L})', 'iu').test(t))
  for (const f of falas) { const eq = new Set(equipe(f.texto).flatMap(k => EQUIPES[k])), so = f.texto.replace(new RegExp(Object.keys(EQUIPES).join('|'), 'giu'), ' '); for (const n of citados(so)) anotar(n, prosa ? '' : 'c'); if (!prosa) for (const n of eq) anotar(n, 't') }
  for (const n of citados(titulo)) anotar(n, 'c'); for (const f of falas) for (const n of f.chama || []) if (reconhecer(n)) anotar(n, 'c'); if (!prosa) for (const [a, b] of DUPLAS) if (memoria.elenco[b]?.c === memoria.folha) anotar(a, 'c')
  for (const f of falas) if (f.pista && !f.quem && !f.narra && (esperado(memoria, f.pista) !== null || cita.has(f.pista) && MARCANTES.has(f.pista))) { f.quem = f.pista; f.certeza = .93; f.fora.delete(f.quem) }
  const alheios = new Set(); for (const f of falas) if (f.tipo === 'nuvem' && !f.narra) for (const m of f.texto.matchAll(/(?<!\p{L})(?:o|a|do|da|ao|no|na|pelo|pela|como|contra|derrotar) (?:dr\.? |doutor |senhor )?(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)?)/giu)) for (const n of citados(m[1])) alheios.add(n) // quem pensa não fala de si em terceira pessoa
  for (const f of falas) if (!f.narra && !f.travado) { f.visto = olharRosto(f, cita, alheios, memoria); if (f.visto && !f.quem && f.visto.p > (f.tipo === 'nuvem' ? PESO.nuvem : PESO.balao)) { f.quem = f.visto.nome; f.certeza = .55 + .35 * f.visto.p } }
  // 2c. corpo só de pontilhado: é a Mulher Invisível, e ela não tem rosto para reconhecer
  if (esperado(memoria, 'Mulher Invisível') !== null) {
    const some = falas.filter(f => !f.narra && f.tipo !== 'nuvem' && !f.travado && f.tracinhos?.n >= 10 && !f.chama?.includes('Mulher Invisível') && f.certeza < .93 && f.genero !== 'm' && !(f.visto && f.visto.nome !== 'Mulher Invisível' && f.visto.p > .7))
    for (const f of some) { f.quem = 'Mulher Invisível'; f.certeza = .88; f.foco = f.tracinhos.foco; f.lado = f.tracinhos.lado; f.visual = null; f.rosto = null; f.visto = null }
    if (some.length) for (const f of falas) if (!f.narra && !f.travado && !f.quem && f.genero === 'f' && !f.chama?.includes('Mulher Invisível') && !(f.rosto?.vazio < .1 && f.rosto.mulher > .8)) { f.quem = 'Mulher Invisível'; f.certeza = .6; f.visual = null }
  }
  const longe = (f, g) => f.foco && g.foco && f.lado && Math.hypot(f.foco[0] - g.foco[0], (f.foco[1] - g.foco[1]) * 1.5) > Math.max(f.lado, g.lado || 0) * .75
  falas.forEach((f, i) => falas.slice(i + 1).forEach(g => { if (f.narra || g.narra || !f.visto || !g.visto || f.visto.nome !== g.visto.nome || String(f.quadro) !== String(g.quadro) || !longe(f, g)) return; const x = f.visto.p < g.visto.p ? f : g; if (x.certeza < .93) { if (x.quem === x.visto.nome) { x.quem = ''; x.certeza = 0 } x.visto = null } }))
  // 3. diálogo dentro do quadro: quem é chamado costuma ser quem fala antes/depois
  for (let volta = 0; volta < 2; volta++) falas.forEach((f, i) => {
    if (f.narra || f.travado || f.deu || !f.chama?.length) return
    for (const d of [-1, 1]) {
      const g = falas[i + d]
      if (!g || g.narra || g.travado || g.tipo === 'nuvem' || g.quem && !(g.visto?.nome === g.quem && g.certeza < .87 && g.quem !== f.chama[0]) || String(g.quadro) !== String(f.quadro)) continue
      const alvo = f.chama[0]
      if (g.fora?.has(alvo)) continue
      if (!g.chama?.includes(alvo) && (g.chama?.length || d === -1 || !usados.has(g))) { g.quem = alvo; g.certeza = g.chama?.length ? .8 : .62; usados.set(g, 1); f.deu = true; break }
    }
  })
  // 3b. conversa a dois: quem chama A costuma ser o par habitual de A
  falas.forEach((f, i) => {
    const g = falas[i + 1]
    if (g && f.quem && g.quem && f.quem !== g.quem && !f.narra && !g.narra && f.certeza >= .8 && g.certeza >= .8 && String(f.quadro) === String(g.quadro)) { memoria.pares[f.quem] = g.quem; memoria.pares[g.quem] = f.quem }
  })
  for (const f of falas) if (f.narra && f.tipo === 'legenda') { const m = f.texto.match(/(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)?) e (?:o |a )?(\p{Lu}[\p{L}-]+)/u), a = m && reconhecer(m[1])?.nome, b = m && reconhecer(m[2])?.nome; if (a && b) { memoria.pares[a] = b; memoria.pares[b] = a } }
  for (const f of falas) if (!f.narra && !f.quem && !f.travado && f.chama?.length && memoria.pares[f.chama[0]]) { f.quem = memoria.pares[f.chama[0]]; f.certeza = .7 }
  // 3c. a narração apresenta quem vem a seguir: "Loki encontra…" → o próximo balão é do Loki
  let citado = memoria.citado || '', monologo = null
  for (const f of falas) {
    if (f.narra) { if (f.tipo !== 'legenda') continue
      const outros = /outr[ao]s (?!planos?|ideias?|idéias?)|entre el[ea]s|não faz id[ée]ia|sem saber/iu.test(f.texto)
      const n = !outros && primeiroNome(f.texto, extras); if (outros) citado = ''; if (n) { citado = n; monologo = null } continue }
    if (!f.quem && !f.travado && citado && !f.chama?.includes(citado) && !new RegExp(citado, 'iu').test(f.texto)) { f.quem = citado; f.certeza = .58; f.pelaNarracao = true }
    citado = ''
    // reticências que continuam, ou "Mas…", "E…" no mesmo quadro: ainda é a mesma pessoa
    const a = falas[falas.indexOf(f) - 1]
    if (!f.quem && !f.travado && a?.quem && !a.narra && (/^(?:…|\.\.)/.test(f.texto) && /…$/.test(a.texto) || String(a.quadro) === String(f.quadro) && !a.chama?.length && !f.chama?.length && /^(?:mas|e|então|agora|somente|usando|por isso|assim|também|além disso)(?!\p{L})/iu.test(f.texto) && !/\?$/.test(a.texto))) { f.quem = a.quem; f.certeza = Math.min(.6, a.certeza) }
    // pensamentos em sequência são de uma pessoa só
    if (f.tipo === 'nuvem') { if (!f.quem && !f.travado && monologo) { f.quem = monologo; f.certeza = .55 } if (f.quem) monologo = f.quem }
    else if (f.quem && f.quem !== monologo) monologo = null
  }
  memoria.citado = citado
  // 3c'. um só personagem apresentado e falando de si: a cena continua dele até a próxima apresentação
  let cena = ''
  for (const f of falas) {
    if (f.narra) { if (f.tipo === 'legenda' && [...citados(f.texto)].length) cena = ''; continue }
    if (f.pelaNarracao) { cena = f.quem; continue } if (f.tipo === 'nuvem') continue
    const so = /(?<!\p{L})(?:eu|me|meus?|minhas?|vou|estou|terei|sou|tenho|preciso)(?!\p{L})/iu.test(f.texto) && !/(?<!\p{L})(?:voc[êe]s?|pessoal|rapazes|senhor|cara|gente|n[óo]s)(?!\p{L})/iu.test(f.texto) && !f.chama?.length
    if (f.quem && f.quem !== cena && f.certeza > .6) { if (!DUPLAS.some(p => p.includes(cena) && p.includes(f.quem))) cena = ''; else cena = f.quem }
    else if (!f.quem && !f.travado && cena && so) { f.quem = cena; f.certeza = .52 } else if (!so) cena = ''
  }
  // 3d. sinais mais fracos da arte ainda valem mais que um palpite
  for (const f of falas) if (!f.narra && !f.quem && !f.travado && f.visto && f.tipo !== 'nuvem') { f.quem = f.visto.nome; f.certeza = .35 + .4 * f.visto.p }
  // 3e. os pensamentos de uma página costumam ser de um só: quando ele é reconhecido, todos ganham o nome
  memoria.pensa ||= { nome: '', n: 0 }
  let dono = alheios.has(memoria.pensador) ? '' : memoria.pensador || ''; const nuv = falas.filter(f => f.tipo === 'nuvem' && !f.narra).length
  for (const f of falas) {
    if (f.narra) { const n = f.tipo === 'legenda' && primeiroNome(f.texto, extras); if (n && !/^Voz /.test(dono)) dono = ''; else if (n && dono && !falas.slice(falas.indexOf(f) + 1).some(g => g.pelaNarracao && g.quem === n)) dono = ''; continue }
    const pensa = f.tipo === 'nuvem' || f.pelaNarracao && nuv > 1 && falas.slice(Math.max(0, falas.indexOf(f) - 2), falas.indexOf(f) + 2).filter(g => g.tipo === 'nuvem' && !g.narra).length > 1
    if (!pensa) continue; if (f.tipo !== 'nuvem') f.tipo = 'nuvem'
    if (f.quem) { if (/^Voz /.test(dono) && !/^Voz /.test(f.quem) && (f.pelaNarracao || f.certeza >= .84)) { (memoria.fusoes ||= []).push([dono, f.quem]); renomear(memoria, dono, f.quem); for (const g of falas) if (g.quem === dono) { g.quem = f.quem; g.certeza = .5 } } dono = f.quem }
    else if (!f.travado) { if (!dono || f.chama?.includes(dono)) dono = memoria.pensa.nome && !alheios.has(memoria.pensa.nome) && !f.chama?.includes(memoria.pensa.nome) && !falas.slice(0, falas.indexOf(f)).reverse().find(g => g.narra && g.tipo === 'legenda')?.texto.match(/consult[óo]rio|enquanto isso|em outr[oa]/iu) ? memoria.pensa.nome : 'Voz ' + memoria.proximo++; f.quem = dono; f.certeza = .42 }
  }
  for (const f of falas) if (f.tipo === 'nuvem' && !f.narra && !/^Voz /.test(f.quem)) { if (f.quem === memoria.pensa.nome) memoria.pensa.n++; else if (--memoria.pensa.n < 0) memoria.pensa = { nome: f.quem, n: 1 } }
  memoria.pensador = falas.some(f => f.tipo === 'nuvem' && !f.narra) ? dono : ''
  // 3f. a página inteira de uma vez
  if (falas.some(f => !f.narra && f.rosto?.sim)) {
    const deste = mundoDaRevista(memoria), cand = new Set(Object.keys(memoria.elenco).filter(n => reconhecer(n) && esperado(memoria, n) !== null && (!deste || mundo(n) === deste || cita.has(n))))
    for (const f of falas) if (!f.narra) { if (f.quem && !/^Voz /.test(f.quem)) cand.add(f.quem); for (const n of f.chama || []) cand.add(n) }
    for (const f of falas) if (!f.narra && f.rosto?.e && f.rosto.vazio < .35) { f.lembra = {}; for (const r of memoria.rostos) if (r.e && r.ok && !/^Voz /.test(r.nome)) for (const e of [r.e, ...(r.es || [])]) { const x = Math.max(0, cosseno(e, f.rosto.e) - .35); if (x > (f.lembra[r.nome] || 0)) f.lembra[r.nome] = x } }
    decidirJuntos(falas, { candidatos: [...cand], sims: f => f.rosto?.sim && f.rosto.vazio < .35 ? f.rosto.sim : null, esperado: n => { const e = memoria.elenco[n]; return !e ? null : e.v !== undefined && Math.abs(memoria.folha - e.v) <= PESO.visto ? 'v' : e.c !== undefined && Math.abs(memoria.folha - e.c) <= PESO.citado ? 'c' : 't' }, generoDe: n => { const c = reconhecer(n); return c && dublador(c.voz).genero }, citados, terceira: TERCEIRA, longe, memoria })
  }
  // 4. memória visual do figurino
  for (const f of falas) if (!f.narra && !f.travado && f.visual) {
    const banidos = new Set([...f.chama || [], ...f.fora || []]); for (const g of falas) if (g !== f && g.quem && !g.narra && String(g.quadro) === String(f.quadro) && longe(f, g)) banidos.add(g.quem)
    const sx = f.rosto?.vazio < .35 && Math.abs(f.rosto.mulher - .5) > .4 ? f.rosto.mulher > .5 ? 'f' : 'm' : '', combina = n => { const c = reconhecer(n), q = c ? dublador(c.voz).genero : perfilDe(memoria, n)?.certo && perfilDe(memoria, n).genero; return !sx || !q || q === sx }
    let m = null, s = 0; const pavor = ESPANTO.test(f.texto)
    for (const r of memoria.rostos) { if (banidos.has(r.nome) || pavor && brutal(r.nome) || !combina(r.nome)) continue; const x = parecidos(r, f) + Math.min(.05, r.n * .008); if (x > s) { s = x; m = r } }
    f.sim = s
    if (!f.quem && m && s > (f.rosto?.e ? PESO.memo : .66)) { f.quem = m.nome; f.certeza = Math.min(.7, s - .05) }
  }
  // 5. quem sobrou vira "Voz n", estável pela aparência ou pela alternância
  const talvez = new Map()
  falas.forEach((f, i) => {
    if (f.narra || f.quem) return
    const ant = falas[i - 1], ant2 = falas[i - 2]
    if (ant2 && !ant2.narra && ant && !ant.narra && String(ant2.quadro) === String(f.quadro) && !f.visual && ant.quem !== ant2.quem) { f.quem = ant2.quem; f.certeza = .4; return }
    if (f.tipo === 'nuvem') { const p = falas.slice(0, i).reverse().find(g => !g.narra); if (p?.tipo === 'nuvem' && p.quem) { f.quem = p.quem; f.certeza = .4; if (f.visual) aprender(memoria, p.quem, f.visual, f.rosto?.e); return } }
    const palpite = f.prob?.find(x => x[1] !== '?')?.[1], igual = palpite && f.prob[0][0] > .3 && talvez.get(palpite)
    if (igual) { f.quem = igual; f.certeza = .3; return } // mesmo palpite na página: mesma voz, ainda sem nome
    let n = 'Voz ' + memoria.proximo
    if (!f.visual) { const na = new Set(falas.filter(g => String(g.quadro) === String(f.quadro)).map(g => g.quem)); let k = 1; while (na.has('Voz ' + k)) k++; n = 'Voz ' + k; memoria.proximo = Math.max(memoria.proximo, k + 1) } else memoria.proximo++
    f.quem = n; f.certeza = .3; if (palpite && f.prob[0][1] === palpite && f.prob[0][0] > .3) talvez.set(palpite, n)
    if (f.visual) aprender(memoria, n, f.visual, f.rosto?.e)
  })
  for (const f of falas) if (f.certeza >= .93 && f.visual && !f.narra) { // quem era "Voz n" acabou de se apresentar
    const r = memoria.rostos.filter(r => /^Voz \d+$/.test(r.nome)).map(r => [semelhanca(r.v, f.visual), r]).sort((a, b) => b[0] - a[0])[0]
    if (r?.[0] > .78) { const de = r[1].nome; (memoria.fusoes ||= []).push([de, f.quem]); renomear(memoria, de, f.quem); for (const g of falas) if (g.quem === de) g.quem = f.quem }
  }
  for (const f of falas) if (f.certeza >= .8 && f.visual && !f.narra && !f.travado) aprender(memoria, f.quem, f.visual, f.rosto?.e, f.certeza >= .93 || f.visto?.nome === f.quem && f.visto.p > .85 && f.visto.so > .9)
  for (const f of falas) if (!f.narra && f.certeza >= .8 && reconhecer(f.quem)) anotar(f.quem, 'v')
  for (const f of falas) if (f.quem && f.quem !== 'Narrador') { somarPerfil(memoria, f) }
  // 6. emoção em sequência
  let ant = null
  for (const f of falas) {
    if (!f.emocaoFixa) { const e = sentir(f.texto, { tipo: f.tipo, narrador: f.narra || f.quem === 'Narrador', anterior: ant && ant.quem === f.quem ? ant : null, tamanho: f.tamanho }); f.emocao = e.emocao; f.forca = e.forca }
    if (f.quem !== 'Narrador') ant = f
  }
  return falas
}
const cosseno = (a, b) => { let s = 0; for (let i = 0; i < 128; i++) s += a[i] * b[i]; return s / 90000 }
/** Mesma pessoa? Junta as cores do figurino e o vetor da arte. */
const parecidos = (r, f) => { const c = semelhanca(r.v, f.visual); if (!r.e || !f.rosto?.e) return c; const s = cosseno(r.e, f.rosto.e); return c * .35 + .65 * Math.max(0, Math.min(1, s / .8)) }
/** ok = prova segura (o texto disse quem é, você corrigiu, ou o desenho sozinho bastou): só essas ajudam a reconhecer. */
export function aprender(m, nome, v, e, ok = false) {
  m.rostos ||= []
  const r = m.rostos.filter(r => r.nome === nome).map(r => [semelhanca(r.v, v), r]).sort((a, b) => b[0] - a[0])[0]
  if (r && r[0] > .72) { const n = Math.min(r[1].n, 8); r[1].v = r[1].v.map((x, i) => (x * n + v[i]) / (n + 1)); r[1].n++; if (e && (ok || !r[1].ok)) { if (ok && r[1].ok && r[1].e) r[1].es = [r[1].e, ...(r[1].es || [])].slice(0, 3); r[1].e = [...e]; if (ok) r[1].ok = 1 } }
  else { m.rostos.push({ nome, v: [...v], n: 1, ...(e ? { e: [...e] } : {}), ...(e && ok ? { ok: 1 } : {}) }); if (m.rostos.length > 90) m.rostos.splice(Math.max(0, m.rostos.findIndex(r => !r.ok)), 1) }
}
export function renomear(m, de, para) { const a = m.perfis?.[de]; if (a) { const b = m.perfis[para]; if (b) for (const k in a) b[k] = (b[k] || 0) + a[k]; else m.perfis[para] = a; delete m.perfis[de] } for (const r of m.rostos || []) if (r.nome === de) r.nome = para }

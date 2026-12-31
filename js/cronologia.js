// VozHQ · Cronologia: quando cada história foi publicada pela primeira vez (não a data da reedição digital).
import { natural } from './arquivos.js'
import { dataDaSerie } from './series.js'
const semAc = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
// história | data de capa da primeira parte. As partes seguintes são contadas mês a mês. Vale a primeira linha que combinar.
const SAGAS = `dinastia (de )?kang|kang dynasty|2001-06
guerra dos reinos|war of the realms|2019-06*
graphic novels marvel [0-9]+ guerras secretas|1984-05
guerras secretas|secret wars|1984-05
guerras secretas|secret wars|2015-07
guerra civil ii|guerra civil 2|civil war ii|2016-07
guerra civil|civil war|2006-07
invasao secreta|secret invasion|2008-06
reinado sombrio|dark reign|2009-02
dinastia m|house of m|2005-08
vingadores a queda|avengers disassembled|2004-09
planeta hulk|planet hulk|2006-04
hulk contra o mundo|world war hulk|2007-08
desafio infinito|infinity gauntlet|1991-07
infinito 2013|2013-10
guerra infinita|infinity war|1992-06
cruzada infinita|infinity crusade|1993-06
aniquilacao (a )?conquista|annihilation conquest|2008-01
aniquilacao|annihilation|2006-10
o cerco|siege|2010-03
essencia do medo|a essencia do medo|fear itself|2011-06
vingadores (?:vs|versus) x men consequencias|avx consequences|2012-12*
vingadores (?:vs|versus) x men|avengers vs x men|2012-06
era de ultron|age of ultron|2013-05
pecado original|original sin|2014-07
imperio secreto|secret empire|2017-06*
absolute carnage|carnificina absoluta|2019-10
rei das trevas|king in black|2021-02
operacao tempestade galactica|galactic storm|1992-03
guerra kree skrull|kree skrull war|1971-06
saga da fenix negra|fenix negra|dark phoenix|1980-01
dias de um futuro esquecido|days of future past|1981-01
massacre de mutantes|mutant massacre|1986-10
queda dos mutantes|fall of the mutants|1988-01
inferno|1989-01
inferno|2021-11
programa de exterminio|x tinction agenda|1990-11
era do apocalipse|age of apocalypse|1995-03
massacre marvel|onslaught|1996-08
heroes reborn|herois renascem|1996-11
complexo de messias|messiah complex|2007-12
dinastia x|house of x|2019-09
potencias de x|powers of x|2019-10
arma x|weapon x|1991-03
velho logan|old man logan|2008-08
eu wolverine|1982-09
marvel zumbis|marvel zombies|2006-02
marvels|1994-01
universo x|universe x|2000-09
terra x|earth x|1999-04
1602|2003-11
demolidor (a )?queda de murdock|born again|1986-02
demolidor o homem sem medo|man without fear|1993-10
ultima cacada de kraven|kraven s last hunt|1987-10
noite em que gwen stacy morreu|1973-06
saga do clone|clone saga|1994-10
fim do aranhaverso|spider geddon|2018-12
homem aranha (azul|blue)|spider man blue|2002-07
aranhaverso|spider verse|2015-01*
um dia a mais|one more day|2007-11
homem aranha superior|superior spider man|2013-03
(ultimate )?homem aranha ultimate|ultimate (homem aranha|spider man)|ultimate marvel homem aranha|2000-10
ultimate x men|x men ultimate|2001-02
os supremos|the ultimates|2002-03
demonio na garrafa|demon in a bottle|1979-03
guerra das armaduras|armor wars|1987-12
extremis|2005-01
soldado invernal|winter soldier|2005-01
vingadores para sempre|avengers forever|1998-12
vingadores eternamente|avengers forever|1998-12
vingadores eternamente|avengers forever|2022-02
novos vingadores|new avengers|2005-01v1
novos vingadores|new avengers|2010-08v2
novos vingadores|new avengers|2013-03v3
novos vingadores|new avengers|2015-10v4
eixo|axis|2014-12*
invencivel homem de ferro|invincible iron man|2008-07v1
invencivel homem de ferro|invincible iron man|2015-12v2
liga da justica vingadores|vingadores liga da justica|jla avengers|2003-09
deuses e homens|2005-01
crise nas infinitas terras|crisis on infinite earths|1985-04
crise de identidade|identity crisis|2004-08
crise infinita|infinite crisis|2005-12
crise final|final crisis|2008-07
zero hora|zero hour|1994-09
noite mais densa|blackest night|2009-09
dia mais claro|brightest day|2010-06
ponto de ignicao|flashpoint|2011-07
noites de trevas metal|dark nights metal|2017-10
reino do amanha|kingdom come|1996-05
lendas do universo dc|legends dc|1986-11
batman (o )?cavaleiro das trevas ii|dark knight strikes again|2001-12
cavaleiro das trevas (iii|3)|master race|raca superior|2016-01
cavaleiro das trevas|dark knight returns|1986-06
batman ano um|batman year one|1987-02
piada mortal|killing joke|1988-07
morte em familia|death in the family|1988-12
batman (a )?queda do morcego|knightfall|1993-04
terra de ninguem|no man s land|1999-01
longo dia das bruxas|long halloween|1996-12
vitoria sombria|dark victory|1999-12
batman silencio|batman hush|2002-12
corte das corujas|court of owls|2011-11
asilo arkham|arkham asylum|1989-10
morte do superman|death of superman|1992-12
superman as quatro estacoes|superman for all seasons|1998-09
grandes astros superman|all star superman|2006-01
entre a foice e o martelo|red son|2003-06
injustica 2|injustice 2|2017-07
injustica|injustice|2013-03
watchmen|1986-09
v de vinganca|v for vendetta|1982-03
sandman|1989-01
preacher|1995-04
hellboy sementes|seed of destruction|1994-03
sin city|1991-04
300 de esparta|1998-05
the walking dead|mortos vivos|2003-10
the boys|2006-10
invencivel(?! homem)|invincible(?! iron)|2003-01
spawn|1992-05
akira|1982-12*
dragon ball|1984-12*
naruto|1999-11*
one piece|1997-08*
death note|2004-01*`.split('\n').map(l => { const p = l.split('|'), d = p.pop(), v = d.match(/v(\d)$/)?.[1]; return [new RegExp('(?:^| )(?:' + p.join('|') + ')(?: |$)'), d.replace(/v\d$/, ''), p[0], +v || 0] })

const somar = (d, n) => { const [a, m] = d.split('-').map(Number); if (!m) return d; const t = a * 12 + m - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0') }
const semExt = o => (o.arquivo || o.titulo || '').replace(/\.(?:pdf|cb.|zip|rar|7z|epub|fb2|docx|txt|md|html?|jpe?g|png|webp)$/i, '').replace(/_/g, ' ').trim()
/** "Capítulo 04", "07", "FCBD": o nome do arquivo não diz qual é a história. */
export const generico = o => /^(?:(?:cap[íi]?t?u?l?o?|parte|ed(?:i[çc][ãa]o)?|vol(?:ume)?|n[ºo°.]?|#|p[áa]g(?:ina)?|scan|doc(?:umento)?)?[\s.#-]*\d{0,4}|fcbd|[ôo]mega|alfa|alpha|pr[óo]logo|ep[íi]logo|especial|anual|final|sem t[íi]tulo|untitled)$/i.test(semExt(o))
/** Capítulos numerados dentro de uma pasta: a pasta é a saga e o número é a ordem de leitura escolhida. */
const daPasta = o => !!o.pasta && generico(o)
const ROM = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 }
/** Lê o título gravado dentro do arquivo: "O Invencível Homem de Ferro V2 008 (04-2016) HQBR [site]" → título, volume, número, data. */
export function identidade(t) {
  t = (t || '').normalize('NFC').replace(/_/g, ' ').replace(/\[[^\]]*\]|https?:\S+|\S+\.(?:com|net|org|blog)\S*/gi, ' ').replace(/_/g, ' ').replace(/\b(?:HQBR|HQ BR|Digital|Scan|c2c)\b/gi, ' ').replace(/\s+/g, ' ').trim(); const r = {}
  let m = t.match(/\(?(?<![\d-])(0?[1-9]|1[0-2])[-/]((?:19[3-9]|20[0-4])\d)\b\)?/) || t.match(/\((0?[1-9]|1[0-2])[ .]((?:19[3-9]|20[0-4])\d)\)/); if (m) { r.data = m[2] + '-' + m[1].padStart(2, '0'); t = t.replace(m[0], ' ') } else if (m = t.match(/\(((?:19[3-9]|20[0-4])\d)\)/) || t.match(/(?<=\d )((?:19[3-9]|20[0-4])\d)$/)) { r.data = m[1]; t = t.replace(m[0], ' ') }
  t = t.replace(/(\d) (?:de|of) \d{1,3}\b/i, '$1').replace(/\s+/g, ' ').trim(); if (/\bFCBD\b/i.test(t)) { r.numero = 0; r.especial = 'Edição gratuita'; t = t.replace(/\bFCBD\b/i, ' ').trim() }
  if (m = t.match(/\b(?:v|vol\.?|volume) ?(\d{1,2})\b(?=.*\d|$)/i)) { if (r.numero === 0 || /\d/.test(t.slice(m.index + m[0].length))) { r.vol = +m[1]; t = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim() } }
  if (m = t.match(/^(\d{2,3})[ .-]+(\p{L}.*\d)$/u)) { r.leitura = +m[1]; t = m[2] }
  if (m = t.match(/^(.*?)[\s,–-]*\b(?:parte|cap[íi]tulo|part)\s+([ivx]+|\d{1,3})\b[\s:–-]*(.*)$/i)) { const n = ROM[m[2].toLowerCase()] ?? +m[2]; if (n >= 0) { r.numero ??= n; if (m[3]) r.sub = m[3]; t = m[1] } }
  else if (m = t.match(/^(.*\p{L}\S*)[\s#–-]+(?:n[ºo°.] ?|ed\.? ?|vol\.? ?)?(\d{1,4})$/iu)) { r.numero ??= +m[2]; t = m[1] }
  else if (m = t.match(/^(.*\p{L}\S*?)[\s–-]+#?(\d{2,4})\s*[–:-]\s*(\p{L}.*)$/u)) { r.numero ??= +m[2]; r.sub = m[3].trim(); t = m[1] }
  r.titulo = t.replace(/^[\s–-]+|[\s–:-]+$/g, '').replace(/\?/g, '')
  return (r.titulo.match(/\p{L}/gu) || []).length < 4 || /^[0-9a-f]{12,}$/i.test(r.titulo) || /\.(jpe?g|png|indd|docx?|cdr|psd)|^(?:microsoft|untitled|sem t[íi]tulo|documento?|cap[íi]tulo|scan|slide|apresenta)/i.test(r.titulo) ? null : r
}
/** Aplica a identidade à obra: dá nome a quem só se chamava "Capítulo 04". */
export function identificar(o, i, de = 'arquivo') {
  if (!i || o.interno) return false; const meu = semAc(semExt(o)), gen = generico(o); const completa = i.numero != null && i.data && (de === 'nome' || meu.match(/(\d+)$/)?.[1] - i.numero === 0); if (!gen && !completa && !(meu.includes(semAc(i.titulo)) || semAc(i.titulo).includes(meu.replace(/ ?\d+.*$/, '') || '#'))) return false
  o.interno = i; if (/-/.test(i.data || '') && !o.pub) o.pub = { d: i.data, de }; else if (i.data) o.ano = de === 'nome' && o.ano || i.data.slice(0, 4)
  if (gen || completa || de === 'nome') { const t = i.titulo + (i.especial ? ' · ' + i.especial : i.numero != null ? ' ' + String(i.numero).padStart(2, '0') : '') + (i.sub ? ' · ' + i.sub : '') + (/^[\p{L}]+$/u.test(semExt(o)) && !i.especial ? ' · ' + semExt(o) : ''); if (daPasta(o)) o.titulo = semExt(o) + ' · ' + t; else { o.titulo = t; o.serie = i.titulo } }
  return true
}
const perto = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q } return p[b.length] }
const NOMES = { 'novos vingadores': 'Os Novos Vingadores', eixo: 'EIXO' }
const capitular = s => NOMES[s] || s.split(' ').map((w, i) => i && /^(?:de|do|da|dos|das|e|o|a|vs|of|the)$/.test(w) ? w : /^[ivx]+$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)).join(' ')
/** Logotipos desenhados confundem a leitura ("EZINGADORES"): aceita letras trocadas se todas as palavras do nome estiverem lá. */
function parecida(t) { const ts = t.split(' ').filter(w => w.length > 3); return SAGAS.find(x => { if (/[^a-z ]/.test(x[2])) return false; const ws = x[2].split(' ').filter(w => w.length > 3); return ws.length > 1 && ws.join('').length > 12 && ws.every(w => ts.some(z => w.length > 4 && z.includes(w) || perto(w, z) <= (w.length > 7 ? 2 : w.length > 5 ? 1 : 0))) }) }
/** Procura na capa o nome de uma história conhecida e devolve a identidade com a grafia impressa. */
export function identidadeDaCapa(txt, o, ano) {
  const raso = [...txt.normalize('NFC')].map(c => c.normalize('NFD')[0].toLowerCase()).map(c => /[a-z0-9]/.test(c) ? c : ' ').join('').replace(/ (?= )/g, '\u0001'), limpo = raso.replace(/\u0001/g, '')
  const s = SAGAS.map(x => [x, limpo.match(x[0])]).find(x => x[1]) || [parecida(semAc(txt))]; if (!s[0]) return null
  const nome = !s[1] ? capitular(s[0][2]) : NOMES[s[0][2]] || s[1][0].trim().split(' ').map((w, i) => { const cru = [...txt.normalize('NFC').matchAll(/[\p{L}\d]+/gu)].map(m => m[0]).find(z => semAc(z) === w) || w; return i && /^(?:de|do|da|dos|das|e|o|a|os|as|of|the)$/.test(w) ? cru.toLowerCase() : /^[ivx]+$/.test(w) ? w.toUpperCase() : cru[0].toUpperCase() + cru.slice(1).toLowerCase() }).join(' ')
  const iguais = SAGAS.filter(x => x[2] === s[0][2]), certo = iguais.length > 1 && ano ? iguais.map(x => [Math.abs(x[1].slice(0, 4) - ano), x]).sort((a, b) => a[0] - b[0])[0][1] : null // o © desempata séries homônimas
  return { titulo: nome, numero: parte(o) ?? undefined, ...(certo ? { vol: certo[3] || undefined, data: certo[1].slice(0, 4) } : iguais.length > 1 ? { incerta: true } : {}) }
}
/** Número da parte: "Kang 05", "Capítulo 3", "#46". Zero vale; sem número, null. */
export function parte(o) {
  if (o.interno?.numero != null && !daPasta(o)) return o.interno.numero
  const n = semExt(o).replace(/\(?(?:19[3-9]\d|20[0-4]\d)\)?/g, ' ').replace(/(\d)\s*\(?(?:de|of)\s+\d{1,3}\)?(?!\d)/i, '$1 '), m = n.match(/(?:#|\bn[ºo°.])\s*(\d{1,4})/i) || n.match(/(?:cap[íi]tulo|cap|parte|vol(?:ume)?|ed(?:i[çc][ãa]o)?|n[ºo°])[\s._-]*(\d{1,4})/i) || n.match(/(\d{1,4})(?!.*\d)/); return m ? +m[1] : /^(?:fcbd|alfa|alpha|pr[óo]logo)$/i.test(n.trim()) ? 0 : null
}
/** Saga conhecida. Com nomes iguais (Guerras Secretas de 1984 e de 2015), o ano no nome ou na pasta decide. */
const memo = new Map()
/** "Os anos 2000" é uma década, não o ano da revista. */
export const decada = o => { const m = semAc(o.pasta).match(/(?:^| )anos (19|20)?(\d0)(?: |$)/); return m ? +((m[1] || (+m[2] >= 30 ? '19' : '20')) + m[2]) : 0 }
const anoNoNome = o => semExt(o).match(/(?:^|\D)(19[3-9]\d|20[0-4]\d)(?!\d)/)?.[1] || ''
/** Ano exato da obra: o do nome do arquivo vale mais que o da pasta, e década não conta. */
const anoCerto = o => { const x = decada(o); if (!x) return o.ano || ''; const n = anoNoNome(o); return n || (o.ano && +o.ano !== x ? o.ano : '') }
export function saga(o) {
  const k = [o.pasta, o.serie, o.titulo, o.arquivo, o.ano, o.pub?.d, o.interno?.vol, o.interno?.titulo].join('|'); if (memo.has(k)) return memo.get(k)
  const t = semAc((daPasta(o) ? [o.pasta] : o.interno ? [o.interno.titulo] : [o.titulo, semExt(o), o.serie, o.pasta]).join(' ')), ano = +(o.pub?.d || anoCerto(o)).slice(0, 4), dec = ano ? 0 : decada(o), longe = x => ano ? Math.abs(+x[1].slice(0, 4) - ano) : Math.max(0, dec - +x[1].slice(0, 4), +x[1].slice(0, 4) - dec - 9), l = SAGAS.map((x, i) => [i, x]).filter(([, x]) => x[0].test(t))
  const vol = !daPasta(o) && o.interno?.vol; let r = l[0] || null; const dv = r && vol && l.find(([, x]) => x[3] === vol && x[2] === r[1][2]); if (dv) r = dv; else if (r && (ano || dec)) r = l.filter(([, x]) => x[2] === r[1][2] || x[0].source === r[1][0].source).map(x => [longe(x[1]), x]).filter(x => dec || x[0] <= 3).sort((a, b) => a[0] - b[0])[0]?.[1] || null
  r = r && { id: r[0], d: r[1][1].replace('*', ''), mensal: !r[1][1].endsWith('*'), vol: r[1][3] }; if (memo.size > 9000) memo.clear(); memo.set(k, r); return r
}
/** Data da publicação original { d: 'AAAA' ou 'AAAA-MM', de }. */
const serieLonga = o => { const nome = semAc([semExt(o), o.titulo].join(' ')); const d = dataDaSerie(nome, semAc([semExt(o), o.titulo, o.serie, o.pasta].join(' ')), parte(o)); return d ? { d, de: 'saga' } : null }
export function publicada(o) {
  const h = !o.pub?.d && soltas.get(o.id); if (h) o = { ...o, id: '', serie: h, pasta: h }
  if (o.pub?.d) return o.pub
  const a = serieLonga(o); if (a) return a
  const s = !(o.interno?.incerta && !daPasta(o)) && saga(o); if (s) { const n = parte(o); return { d: s.mensal ? somar(s.d, n > 0 && n < 80 ? n - 1 : 0) : s.d, de: 'saga' } }
  const c = anoCerto(o), x = decada(o); return c ? { d: c, de: 'nome' } : x ? { d: String(x), de: 'decada' } : null
}
export const porExtenso = d => { if (!d) return ''; const [a, m] = d.split('-'); return m ? ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'][m - 1] + ' de ' + a : a }
/** Aceita "2001", "7/2001", "07-2001", "2001-07" ou "julho de 2001". */
export function lerData(s) { const t = semAc(s), a = t.match(/(?:^| )(1[89]\d\d|20\d\d)(?: |$)/)?.[1]; if (!a) return ''; const i = MESES.findIndex(m => new RegExp('(?:^| )' + m.slice(0, 3)).test(t)), n = i >= 0 ? i + 1 : +(t.replace(a, ' ').match(/\d{1,2}/)?.[0] || 0); return n >= 1 && n <= 12 ? a + '-' + String(n).padStart(2, '0') : a }
/** Data impressa nos créditos ou no sumário: "Avengers 1, setembro de 1963", "publicada originalmente em…". © e tiragens não contam. */
export function dataImpressa(paginas) {
  const M = '(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)', out = []
  for (const p of paginas) {
    const t = p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), l = [...t.matchAll(new RegExp('[a-z][a-z\'-]+ +(?:n[o.º] ?|# ?)?[\\dil]{1,4} *[,.(–-]+ *' + M + '(?: de |[ /.]+)(19[3-9]\\d|20[0-4]\\d)', 'g'))].map(m => [m[1], m[2]])
    for (const m of t.matchAll(new RegExp('(?:publicad|lancad)\\w* original\\w*[^©]{0,120}?' + M + '(?: de |[ /.]+)(19[3-9]\\d|20[0-4]\\d)', 'g'))) l.push([m[1], m[2]])
    out.push(...l.map(([m, a]) => a + '-' + String(MESES.indexOf(m) + 1).padStart(2, '0')))
  }
  return out.sort()[0] || ''
}
const cheia = d => d.length === 4 ? d + '-00' : d
// ───────── sagas e fases ─────────
const MARVEL = /(?:^| )(marvel|fantastic four|amazing fantasy|tales of suspense|strange tales|daredevil|cerco|secret war|guerra secreta|invasao secreta|imperio secreto|guerra civil|guerra dos reinos|supremos|homens aranha|vingadores|avengers|homem aranha|spider man|x men|hulk|thor|homem de ferro|iron man|capitao america|quarteto fantastico|demolidor|wolverine|deadpool|pantera negra|doutor estranho|justiceiro|motoqueiro fantasma|guardioes da galaxia|surfista prateado|venom)(?: |$)/, DC = /(?:^| )(dc|batman|superman|super homem|mulher maravilha|liga da justica|flash|lanterna verde|aquaman|asa noturna|arlequina|coringa|jovens titas|novos titas|arqueiro verde|esquadrao suicida)(?: |$)/
const ERAS_M = [['1961-08', 'Era de Prata'], ['1970-01', 'Era de Bronze'], ['1985-01', 'Era Moderna'], ['1996-11', 'Heróis Renascem'], ['1998-01', 'Heróis Retornam'], ['2004-09', 'Grandes eventos'], ['2012-11', 'Nova Marvel'], ['2015-10', 'Totalmente Nova Marvel'], ['2017-11', 'Legado'], ['2018-05', 'Novo Começo']]
const ERAS_D = [['1956-10', 'Era de Prata'], ['1970-01', 'Era de Bronze'], ['1986-06', 'Pós-Crise'], ['2011-09', 'Os Novos 52'], ['2016-06', 'Renascimento'], ['2021-03', 'Fronteira Infinita']]
/** Fase editorial em que a obra saiu, ou a que a pessoa escreveu. */
export function fase(o) { if (o.fase) return o.fase; const d = publicada(o)?.d; if (!d) return ''; const t = semAc([o.titulo, o.serie, o.pasta].join(' ')), l = MARVEL.test(t) || saga(o)?.id < SAGAS.findIndex(x => x[2].startsWith('crise nas')) ? ERAS_M : DC.test(t) ? ERAS_D : null; return l?.filter(e => e[0] <= (d.length === 4 ? d + '-06' : d)).at(-1)?.[1] || '' }
const volume = o => { if (o.interno?.vol && !daPasta(o)) return o.interno.vol; const sv = saga(o)?.vol; if (sv) return sv; const m = semExt(o).match(/(?:\bv|vol(?:ume)?)\.?\s*(\d{1,2})\b[\s\S]*?(?:#|n[ºo°.]|ed)[\s.]*\d+/i); return m ? +m[1] : 0 } // "vol. 3 nº 45": aqui o volume é a fase
const base = o => sem1(baseDe(o)), sem1 = s => s.replace(/^(?:os?|as?|the) /, ''), baseDe = o => { const sg = saga(o); if (sg?.vol) return SAGAS[sg.id][2]; if (o.interno && !daPasta(o)) return semAc(o.interno.titulo); if (generico(o)) return o.pasta ? semAc(o.pasta) : '#' + o.id; const n = semAc(semExt(o)), g = n.replace(/(?:^| )(?:19[3-9]\d|20[0-4]\d)(?= |$)/g, ' ').replace(/( \d+) (?:de|of) \d+(?= |$)/, '$1').replace(/(?:^| )(?:v|vol|volume|cap|capitulo|parte|ed|edicao|n|no|numero|livro)?\s*\d+(?!.*\d).*$/, '').trim(); return !g || /^(?:cap|capitulo|parte|ed|edicao|vol|volume)$/.test(g) ? semAc((o.pasta || '') + ' ' + (o.serie || '')) : g }
/**
 * Separa a lista em histórias. Só ficam juntas partes da mesma saga, do mesmo título e da mesma fase:
 * se a numeração recomeça anos depois, ou muda o volume, é outra fase.
 */
export function grupos(lista) {
  const m = new Map(); for (const o of lista) { const s = saga(o), k = [s ? 's' + s.id : '', sem1(base(o)), volume(o), semAc(o.fase || ''), o.serieFixa ? semAc(o.serie) : ''].join('|'); if (!m.has(k)) m.set(k, []); m.get(k).push(o) }
  const out = []
  for (const [k, os] of m) {
    const x = os.map(o => ({ o, n: parte(o), d: publicada(o)?.d || '' })).sort((a, b) => a.d && b.d ? cheia(a.d).localeCompare(cheia(b.d)) || a.n - b.n : a.n - b.n), anos = [...new Set(x.map(i => i.d.slice(0, 4)).filter(Boolean))]
    let g = null, max = -1, ult = 0, i = 0
    for (const y of x) { const a = +y.d.slice(0, 4) || ult; if (!g || ult && a > ult && y.n != null && y.n <= max || ult && a - ult > 12) { g = { chave: k + '|' + i++, itens: [] }; max = -1; out.push(g) } g.itens.push(y); max = Math.max(max, y.n ?? -1); ult = a || ult }
    if (anos.length > 1) for (const h of out.slice(-i)) h.varias = i > 1
  }
  const dentro = (a, b) => (a.o.interno?.leitura && b.o.interno?.leitura ? a.o.interno.leitura - b.o.interno.leitura : 0) || (a.n ?? 9999) - (b.n ?? 9999) || natural(a.o.ordem || a.o.titulo, b.o.ordem || b.o.titulo)
  for (const g of out) { g.itens.sort(dentro); g.inicio = g.itens.map(y => y.d).filter(Boolean).map(cheia).sort()[0] || '9999'; g.fase = fase(g.itens[0].o); g.obras = g.itens.map(y => y.o) }
  return out.sort((a, b) => a.inicio.localeCompare(b.inicio) || dentro(a.itens[0], b.itens[0]))
}
/** Histórias pela data da primeira publicação; dentro de cada uma, as partes em sequência. Sem data vai para o fim. */
export const porPublicacao = lista => grupos(lista).flatMap(g => g.obras)
/** Revista por revista, pela data em que cada uma saiu. No mesmo mês, as da mesma série ficam juntas. Sem data vai para o fim, por história. */
export function porData(lista) {
  const com = [], sem = []; for (const o of lista) { const p = publicada(o); p ? com.push([p.de === 'decada' ? +p.d + 5 + '-00' : cheia(p.d), base(o), parte(o) ?? 9999, o]) : sem.push(o) }
  com.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]) || a[2] - b[2] || natural(a[3].ordem || a[3].titulo, b[3].ordem || b[3].titulo)); return [...com.map(x => x[3]), ...porPublicacao(sem)]
}
/** Capítulos que perderam a pasta ("Capítulo 01") e são exatamente os que faltam numa única história da estante. Só para mostrar e ordenar: a obra não é alterada. */
let soltas = new Map()
export const historiaDe = o => soltas.get(o.id) || ''
export function acharSoltas(lista) {
  soltas = new Map(); const avulsas = new Map(), historias = new Map(), por = (m, k, o) => { m.has(k) || m.set(k, []); m.get(k).push(o) }
  for (const o of lista) { const n = parte(o); if (n == null || !generico(o) || o.interno) continue; const d = saga(o) || dataDaSerie(semAc(semExt(o)), semAc([semExt(o), o.serie, o.pasta].join(' ')), n); por(d ? historias : avulsas, d ? o.pasta : o.pasta || '', o) }
  for (const l of avulsas.values()) {
    if (l.length < 2) continue
    const cabe = [...historias].filter(([, h]) => { if (h.length < 2) return false; const ns = [...l, ...h].map(parte); return new Set(ns).size === ns.length && Math.min(...ns) === 1 && Math.max(...ns) === ns.length })
    if (cabe.length === 1) for (const o of l) soltas.set(o.id, cabe[0][0].split(' / ').pop())
  }
}
export const grupoDe = (o, lista) => grupos(lista.filter(x => !x.demo)).find(g => g.obras.includes(o))
/** Partes que faltam entre a primeira e a última que a pessoa tem da mesma história e fase. */
export function faltando(o, lista) { const ns = [...new Set((grupoDe(o, lista)?.obras || []).map(parte).filter(n => n != null))].sort((a, b) => a - b), f = []; if (ns.length < 2 || ns.at(-1) - ns[0] > 60) return f; for (let n = ns[0]; n < ns.at(-1); n++) if (!ns.includes(n)) f.push(n); return f }
export const mesmaHistoria = (a, b, lista) => !!grupoDe(a, lista)?.obras.includes(b)
export { somar }

// VozHQ · Dicção: o que o Bitoca aprende de pronúncia enquanto a história é lida.
// fonemas.txt traz só o que foi testado: nomes que a voz errava e como escrever para ela acertar (">"), e os que ela já diz bem ("=").
import * as T from './texto.js'
const K = 'vozhq.diccao', C = T.chave
const certo = new Map(), bons = new Set(), frases = []; let abrindo, mem = null
const ler = () => { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(K) || '{}') } catch { mem = {} } return mem }
const gravar = () => { try { localStorage.setItem(K, JSON.stringify(mem)) } catch (e) { console.warn('dicção', e) } }
export const memoria = () => ler()
export function receber(x) { if (!x) return; const m = ler(); for (const [k, v] of Object.entries(x)) if (!m[k] || (v.em || 0) > (m[k].em || 0)) m[k] = v; gravar() }
export const carregar = () => abrindo ||= fetch('./fonemas.txt').then(r => { if (!r.ok) throw Error('fonemas ausentes'); return r.text() }).then(t => {
  for (const l of t.split('\n')) for (const p of l.split(';')) { if (p[0] === '=') { bons.add(C(p.slice(1))); continue } const [a, b] = p.split('>'); if (!b) continue; /[\s.\-'’]/.test(a) ? frases.push([a, b]) : certo.set(C(a), b) }
}).catch(e => { abrindo = null; console.warn('dicção', e.message) })
/** Nomes de várias palavras, para a lista de pronúncias do texto. */
export const compostos = () => frases

// ───────── palavras iguais na escrita: a ação abre a vogal, a coisa fecha ─────────
const PARES = 'gosto gósto gôsto;jogo jógo jôgo;começo coméço comêço;acordo acórdo acôrdo;choro chóro chôro;olho ólho ôlho;erro érro êrro;apoio apóio apôio;almoço almóço almôço;conserto consérto consêrto;governo govérno govêrno;troco tróco trôco;peso péso pêso;aperto apérto apêrto;esforço esfórço esfôrço;reforço refórço refôrço;gelo gélo gêlo;molho mólho môlho;sopro sópro sôpro;namoro namóro namôro;apelo apélo apêlo;controle contróle contrôle;corte córte côrte'.split(';').map(x => x.split(' '))
const VERBO = new Map(PARES.map(p => [p[0], p[1]])), NOME = new Map(PARES.map(p => [p[0], p[2]])); NOME.delete('corte'); NOME.delete('controle'); VERBO.delete('controle'); VERBO.delete('corte')
const LETRA = '(?<![\\p{L}])', FIM = '(?![\\p{L}])', alt = [...VERBO.keys()].join('|')
const ACAO = new RegExp(`${LETRA}(eu(?: (?:n[ãa]o|j[áa]|s[óo]|sempre|nunca|tamb[ée]m|me|te|se|lhe|o|a|os|as|mesmo|ainda|quase))*) (${alt})${FIM}`, 'giu')
const COISA = new RegExp(`${LETRA}((?<!eu |eu n[ãa]o |eu te |eu me )(?:o|um|meu|teu|seu|nosso|esse|este|aquele|do|no|ao|pelo|num|dum|deste|desse|nesse|neste|outro|bom|mau|grande|primeiro|[úu]ltimo|novo|algum|nenhum|qualquer|cada|todo o|sem|muito)) (${alt})${FIM}`, 'giu')
const como = (de, para) => de[0] !== de[0].toLowerCase() ? para[0].toUpperCase() + para.slice(1) : para
function pares(s) {
  s = s.replace(ACAO, (m, a, w) => a + ' ' + como(w, VERBO.get(w.toLowerCase()))).replace(COISA, (m, a, w) => a + ' ' + como(w, NOME.get(w.toLowerCase())))
  return s.replace(/(?<!\p{L})(com|de|tenho|tem|tinha|ter|sinto|que|mata[r]? a|minha|morrendo de|morto de) sede(?!\p{L})(?! d[aeo])/giu, '$1 sêde').replace(/(?<!\p{L})(uma|a|da|na|de|minha|essa|cada) colher(?!\p{L})/giu, '$1 colhér')
}

// ───────── o que você ensinou vale para a família da palavra ─────────
let meus = new Map(), casa = new Map()
/** A lista que já vem no app (elenco.js). */
export const definirCasa = ps => { casa = new Map(ps.filter(([a, b]) => a !== b).map(([a, b]) => [C(a), b])) }
export function definirMinhas(ps) { meus = new Map(ps.map(([a, b]) => [C(a), b])) }
const radical = k => k.match(/^(.{3,}?)['’]?s$/u)?.[1]
/** Como dizer a palavra: primeiro o que você ensinou, depois o que foi testado. '' = a voz já fala direito, ou não sei. */
export function comoFala(w) {
  const k = C(w).replace(/’/g, "'"); if (meus.has(k)) return meus.get(k); if (bons.has(k) || k.length < 3 && !certo.has(k)) return certo.get(k) || ''
  if (certo.has(k)) return certo.get(k); const r = radical(k), b = r && (meus.get(r) || !T.conhecida(k) && certo.get(r)); return b ? b + 's' : ''
}
/** Aplicado a todo texto antes de a voz falar, inclusive às respostas do Bitoca. */
export const naFala = s => pares(s).replace(/(?<![\p{L}\p{M}])\p{L}+(?:['’]\p{L}+)?(?![\p{L}\p{M}])/gu, w => { const f = comoFala(w); return f ? como(w, f) : w })

// ───────── estudo da página ─────────
const ESTRANHA = /[kwy]|sh|th|ph|ck|ee|oo|ll|tt|nn|ff|pp|dd|[bcdfgjkpqtvx]s?$/
/** Chamado a cada página lida: anota as pronúncias usadas e as palavras que ainda não sabe dizer com certeza. */
export async function estudar(falas, obra) {
  await carregar(); const m = ler(), agora = Date.now(); let novas = 0
  for (const f of falas) for (const w of new Set(String(f.texto || '').match(/(?<!\p{L})\p{L}{3,}(?:['’]\p{L}+)?(?!\p{L})/gu) || [])) {
    const k = C(w).replace(/’/g, "'"), ja = m[k], fala = comoFala(w) || casa.get(k) || ''; if (ja) { ja.n = (ja.n || 0) + 1; if (fala && ja.f !== fala) { ja.f = fala; delete ja.d; ja.em = agora } continue }
    if (fala) m[k] = { w, f: fala, n: 1, em: agora, o: obra }
    else if (!bons.has(k) && /^\p{Lu}/u.test(w) && ESTRANHA.test(k) && !T.conhecida(k) && (f.conf ?? 1) > .9 && !/(.)\1\1/.test(k)) m[k] = { w, d: 1, n: 1, em: agora, o: obra }
    else continue
    novas++
  }
  const ks = Object.keys(m); if (ks.length > 1500) for (const k of ks.sort((a, b) => m[a].em - m[b].em).slice(0, ks.length - 1500)) delete m[k]
  if (falas.length) gravar(); return novas
}
export const aprendidas = () => Object.entries(ler()).filter(([k, v]) => v.f && !meus.has(k)).map(([k, v]) => v).sort((a, b) => b.n - a.n)
export const duvidas = () => Object.entries(ler()).filter(([k, v]) => v.d && !meus.has(k) && !v.ok).map(([k, v]) => ({ ...v, k })).sort((a, b) => b.n - a.n)
/** "Está certo assim": a voz já fala bem, não pergunta mais. */
export function aprovar(k) { const m = ler(); if (m[k]) { m[k].ok = 1; m[k].em = Date.now(); gravar() } }

// ───────── "Falou errado": o que você marcou ouvindo ─────────
const KM = 'vozhq.erradas'; let mk = null
const lerM = () => { if (mk) return mk; try { mk = JSON.parse(localStorage.getItem(KM) || '{}') } catch { mk = {} } return mk }
const gravarM = () => { const ks = Object.keys(mk); if (ks.length > 300) for (const k of ks.sort((a, b) => mk[a].em - mk[b].em).slice(0, ks.length - 300)) delete mk[k]; try { localStorage.setItem(KM, JSON.stringify(mk)) } catch (e) { console.warn('marcas', e) } }
export const marcas = () => lerM()
export function receberMarcas(x) { if (!x) return; const m = lerM(); for (const [k, v] of Object.entries(x)) if (Array.isArray(v?.ps) && (!m[k] || (v.em || 0) > (m[k].em || 0))) m[k] = v; gravarM() }
/** ps: últimas palavras ditas; o erro está perto do fim delas. */
export function marcar(d) { const m = lerM(), em = Date.now(), v = Object.entries(m).find(([, x]) => !x.ok && em - x.em < 2500); const novas = v && v[1].obra === d.obra ? d.num - v[1].num : -1
  if (novas >= 0) Object.assign(v[1], { ps: [...v[1].ps, ...(novas ? d.ps.slice(-novas) : [])], num: d.num, em }); else m[em.toString(36)] = { ...d, em }; gravarM() } // dois toques seguidos: uma marca só, com os dois trechos
export const erradas = () => Object.entries(lerM()).filter(([, v]) => !v.ok).map(([k, v]) => ({ ...v, k })).sort((a, b) => b.em - a.em)
/** Resolvida: fica anotada para não voltar da nuvem. */
export function resolver(k, certa = '') { const m = lerM(); if (m[k]) { Object.assign(m[k], { ok: 1, certa, em: Date.now() }); gravarM() } }

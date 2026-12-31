// VozHQ · Texto: corrige o que a OCR errou, devolve caixa normal e prepara a pronúncia brasileira.
import { comoSeLe, comoSeLeDocumento, romanos } from './leitura.js'
import { textoBiblia } from './biblia.js'
export const chave = s => String(s).normalize('NFC').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ')
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const P = '(?<![\\p{L}\\p{N}])', F = '(?![\\p{L}\\p{N}])'
const re = (s, f = 'giu') => new RegExp(P + '(?:' + s + ')' + F, f)

// ───────── dicionário ─────────
const posto = new Map(), acentuadas = new Map()
export function carregarPalavras(txt) {
  posto.clear(); acentuadas.clear()
  txt.split('\n').forEach((w, i) => { posto.set(w, i); const n = semAcento(w); if (n !== w && !acentuadas.has(n)) acentuadas.set(n, w) })
}
/** Posição na lista de frequência; nomes próprios contam como comuns. */
export const postoDe = w => nomes.has(w) ? 900 : posto.get(w)
export const conhecida = w => posto.has(chave(w))

// Pares em que tirar o acento muda a palavra: só o contexto decide.
const AMBIGUAS = new Set('e esta estas as a la da de do no na nos so por para pode sabia seria pais ira ai se tem vem que porque magoa publico duvida pratica critica fabrica secretaria sai cai roi doi pe ve le de cre vo fe mas mais ha o os eu nem sera amem ca'.split(' '))
const TROCAS = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g', '|': 'i', '$': 's', '/': 'i', '€': 'e' }
const PARECIDAS = ['oq0dcg', 'il1tjf', 'mnwh', 'vyuw', 'bhrpk8', 'ecz', 's5z', 'a4', 'gq6', 'nã', 'ce', 'ju']
const letrasBR = 'abcdefghijklmnopqrstuvwxyzáàâãéêíóôõúç'

function melhorCandidata(w) {
  let m = null, mp = 1e9
  const ver = (c, custo) => { const p = posto.get(c); if (p === undefined) return; const n = p * custo + custo * 900; if (n < mp) { mp = n; m = c } }
  const s = semAcento(w); if (acentuadas.has(s)) ver(acentuadas.get(s), .4); ver(s, .5)
  for (let i = 0; i < w.length; i++) {
    const a = w.slice(0, i), b = w.slice(i + 1), base = semAcento(w[i])
    for (const l of letrasBR) {
      const lb = semAcento(l), custo = lb === base ? .5 : base + lb === 'uj' ? .4 : PARECIDAS.some(g => g.includes(base) && g.includes(lb)) ? .8 : 2.4
      ver(a + l + b, custo)
    }
    ver(a + b, 3)
  }
  for (let i = 0; i <= w.length; i++) for (const l of letrasBR) ver(w.slice(0, i) + l + w.slice(i), 3)
  return mp < 60000 ? m : null
}

// Letreiros em que o U parece LI, UI ou L: LINIFORME → uniforme, ESTOL → estou, SEL PODER → seu poder.
let provaU = false
function comU(k) {
  const ps = [...k.matchAll(/l[ij]|ui|l/g)].slice(0, 5); if (!ps.length || k.length < 3) return null
  let m = null, r = 1e9
  for (let b = 1; b < 1 << ps.length; b++) { let x = '', f = 0; ps.forEach((p, i) => { x += k.slice(f, p.index) + (b >> i & 1 ? 'u' : p[0]); f = p.index + p[0].length }); x += k.slice(f); const y = posto.has(x) ? x : acentuadas.get(semAcento(x)); if (y && posto.get(y) < r) { r = posto.get(y); m = y } }
  return m && r < 60000 ? [m, r] : null
}
const COM_U = new Set('um uma uns umas alguma meu meus seu seus teu deu sua suas tua rua ruas estou vou sou dou que quem usar usou usando tudo muito muita outro outra tentou ficou chegou'.split(' '))
const trocaU = k => { if (nomes.has(k)) return ''; const c = comU(k), r = posto.get(k) ?? 1e9; return c && (r > 90000 && c[1] < (/l[ij]|ui/.test(k) ? 60000 : 12000) || COM_U.has(c[0]) && (r > 20000 || provaU && c[1] * 8 < r)) ? c[0] : '' }
const temU = t => (String(t).toLowerCase().match(/\p{L}+/gu) || []).some(w => { const r = posto.get(w) ?? 1e9, c = !nomes.has(w) && !acentuadas.has(semAcento(w)) && r > 20000 && comU(w); return c && c[1] < (r > 90000 ? 30000 : 400) })
/** Olha a página inteira antes: um letreiro que engana numa fala engana em todas. */
export function prepararPagina(textos) { provaPagina = textos.filter(temU).length > 1 }
let provaPagina = false

// Palavras coladas: ITALIAEEUPREFIRO → itália e eu prefiro. Só aceita pedaços muito comuns.
const MIUDAS = new Set('a e o é de da do das dos eu um uma no na nos nas em se me te ou os as ao já só não que ele ela com por foi meu seu sua tá ir vai'.split(' '))
const PREFIXOS = /^(?:super|nano|micro|ciber|auto|anti|inter|contra|sobre|mega|ultra|tele|semi|foto|psico|eletro|hidro|mini|extra|infra)/
const FLEXAO = /^(.+[aei])(?:rei|rem|res|rmos|rás|rá|rão|remos|ria|riam|rias|ríamos|ndo|ram|mos|sse|ssem|r-.*)$/
function descolar(k) {
  if (k.length < 6 || k.length > 30 || PREFIXOS.test(k)) return ''
  const fl = k.match(FLEXAO); if (fl && posto.has(fl[1] + 'r')) return ''
  const n = k.length, m = Array(n + 1).fill(null); m[0] = [0, [], 0]
  for (let i = 0; i < n; i++) if (m[i]) for (let j = i + 1; j <= Math.min(n, i + 17); j++) {
    let x = k.slice(i, j); const l = j - i, a = acentuadas.get(semAcento(x)); if (a && !AMBIGUAS.has(x) && posto.get(a) * 6 < (posto.get(x) ?? 1e9)) x = a; if (!posto.has(x)) continue
    const r = posto.get(x), mi = MIUDAS.has(x); if (l < 3 ? !mi : r > (l === 3 ? 700 : l === 4 ? 4000 : 45000)) continue
    const c = m[i][0] + Math.log(r + 3) + 3.2 + (l === 1 ? 2 : 0); if (!m[j] || c < m[j][0]) m[j] = [c, [...m[i][1], x], m[i][2] + (mi ? 1 : 0)]
  }
  const r = m[n]; if (!r || r[1].length < 2 || r[1].length > 5) return ''
  const grandes = r[1].filter(x => x.length > 3); if (!grandes.length || !r[2] && (r[1].length > 2 || r[1].some(x => x.length < 4 || posto.get(x) > 6000))) return ''
  return r[1].join(' ')
}
const comCedilha = k => { let m = '', r = 45000; [...k].forEach((c, i) => { if (c !== 'g' && c !== 'c') return; const x = k.slice(0, i) + 'ç' + k.slice(i + 1), y = k.slice(0, i) + 'c' + k.slice(i + 1); for (const z of [x, c === 'g' ? y : '', acentuadas.get(semAcento(y)) || '']) if (z && posto.get(z) < r) { r = posto.get(z); m = z } }); return m }

function corrigirPalavra(w, conf) {
  if (/\d/.test(w) && /\p{L}/u.test(w)) { // letras e números misturados: quase sempre OCR
    const c = [...w.toLowerCase()].map(x => TROCAS[x] || x).join('')
    if (posto.has(c) || nomes.has(c)) return c
    const m = c.length > 3 && melhorCandidata(c); if (m) return m
    return /^\d+(?:km|cm|mm|kg|h|m|s|º|ª|o|a)$/i.test(w) ? w : c
  }
  const k = w.toLowerCase()
  if (nomes.has(k) || /^e[ao]$/.test(k)) return w
  if (!posto.has(k) && k.length > 3 && /p$/.test(k) && (posto.has(k.slice(0, -1)) || acentuadas.has(semAcento(k.slice(0, -1))))) return corrigirPalavra(k.slice(0, -1), conf) + '?' // interrogação itálica lida como P
  if (!posto.has(k) && /[aei]ra[os]?$/.test(k)) { const m = k.match(/^(.*[aei]r)a([os]?)$/); if (m && posto.has(m[1]) && m[1].length > 3) return m[1] + (m[2] === 'o' ? 'ão' : 'á' + m[2]) } // ESTRAGARA → estragará
  const u = trocaU(k); if (u) return u
  const r = posto.get(k), n = semAcento(k), ac = acentuadas.get(n)
  if (ac && ac !== k && !AMBIGUAS.has(k)) { // TAMBEM → também; ESTÃ → está
    if (r === undefined || posto.get(ac) * 6 < r) return ac
  }
  if (r !== undefined || k.length < 4) return w
  if (/[gc]/.test(k) && k.length > 4) { const c = comCedilha(k); if (c) return c }
  if (k.length < 10) { const m = melhorCandidata(k); if (m && m.length === k.length && posto.get(m) < 8000) return m }
  let solta = descolar(k); for (let i = 1; !solta && k.length > 11 && i < k.length; i++) if (k[i] === 'g') solta = descolar(k.slice(0, i) + 'c' + k.slice(i + 1)); if (solta) return solta
  if (k[0] === 'c' && k.length > 4 && posto.get(k.slice(1)) < 60000 && !posto.has(k)) return k.slice(1) // a borda do balão lida como C
  if (conf > .985 && k.length < 9 && !/ç(?:ão|ões)$/.test(k) && !/[áéíóúâêô](?!s?$)\p{L}{3,}/u.test(k)) return w // nome próprio lido com segurança
  if (/s$/.test(k) && posto.has(k.slice(0, -1))) return w
  const m = melhorCandidata(k); if (m) return m
  let sep = '', nota = 1e9 // palavras coladas: SÓMAIS → só mais
  for (let i = 1; i < k.length; i++) { const a = k.slice(0, i), b = k.slice(i), x = posto.get(a), y = posto.get(b); if (x < (i < 3 ? 60 : 3000) && y < (b.length < 3 ? 60 : 3000) && Math.max(x, y) < nota) { nota = Math.max(x, y); sep = a + ' ' + b } }
  return sep || w
}

const FUTURO = new Set('para fora vira tara vara cara hora agora era ira ora embora sara mora'.split(' '))
const CONTEXTO = [
  // o É fininho e inclinado é o que mais some
  [re('(o que|quem|qual|onde|como|que) (isso|isto|aquilo|você|ele|ela)(?= (?:na|no|aqui|aí|ali|em|perto|atrás|debaixo) |[ ]?[?!])'), (m, a, b) => /^(?:como|que)$/i.test(a) && !/^(?:isso|isto|aquilo)$/i.test(b) || /^como$/i.test(a) ? m : a + ' é ' + b],
  [re('(o que|quem|qual) e(?= (?:aquilo|aquel[ea]|isso|isto|ess[ea]|voc[êe]|el[ea])(?: |[?!]))'), '$1 é'], [re('(el[ea]|isso|isto|aquilo) e(?= (?:uma?|muito|t[ãa]o|apenas) )'), '$1 é'],
  [new RegExp('(^|[.!?…,] *)so (?=(?:que|se|quando|quero|falta|pode|um|uma|o|a|eu|n[ãa]o|assim|isso|mais) )', 'giu'), '$1só '], [re('(estou|est[áa]|t[ôo]|t[áa]|ficar|fiquei|sozinho e) so(?=[.!?,…]|$)'), '$1 só'],
  [/(^|[.!?…] *)(?:El|EL)(?=[,!]| (?:Johnny|Ben|Reed|Sue|Peter|Parker|Tony|Steve|Bruce|Clark|Logan|Scott|Jean|Voc[êe]|Garot[oa]|Rapaz|Cara|Amig[oa])\b)/gi, '$1Ei'], [re('que so(?= (?:existe|h[áa]|tem|voc[êe]|n[óo]s|faltava|restou|sobrou))'), 'que só'], [/[<(\[]\s*g[áa]s[pf?]*\s*[>)\]]/giu, '…'],
  [re('nto'), 'não'], [re('nep(?=[.!?,…]*$)'), 'né?'], [re('hlm+|hiim+'), 'hum'],
  [/(?<=\p{L})a-(?=l[oa]s?(?!\p{L}))/giu, 'á-'], [/(?<=\p{L})e-(?=l[oa]s?(?!\p{L}))/giu, 'ê-'], [re('arco-iris'), 'arco-íris'], [re('to(?= (?:bem|mal|aqui|indo|com|no|na|cansad))'), 'tô'], [re('q[l1]ie'), 'que'], [re('radio(?=[!?.,…]|$)'), 'rádio'],
  [re('sera'), 'será'], [re('hulas?'), 'hulk'], [re('(e)([ao])(?= \\p{L})'), '$1 $2'], [re('at(?=[,.!?])'), 'aí'],
  [re('\\p{L}{2,}[aei]r(?:a|ao)'), m => { const k = m.toLowerCase(), f = k.endsWith('a') ? k.slice(0, -1) + 'á' : k.slice(0, -2) + 'ão'; return !FUTURO.has(k) && posto.has(f) && (posto.get(f) < 40000 || !posto.has(k)) ? f : m }],
  [re('n[ãa]o da(?= pra| para| mais|[!?.,…]|$)'), 'não dá'], [re('de p[eé](?=[ !?.,…]|$)'), 'de pé'],
  [new RegExp('(^|[.!?…] *)esta (?=(?:feito|feita|decidido|acabado|tudo|na|no|bem|vendo|ouvindo|vindo|chegando))', 'giu'), '$1está '], [new RegExp('(^|[.!?…] *)la (?=(?:est|vem|vai|encont|vamos|em|no|na|fora|dentro|embaixo|longe))', 'giu'), '$1lá '],
  [new RegExp('(^|[.!?…] *)e (?=(?:(?:o|a) (?:incr[íi]vel )?\\p{L}+!|(?:verdade|mentira|claro|imposs[íi]vel|poss[íi]vel|melhor|hora d|culpa d|isso|sobre|tarde|cedo|preciso|uma?|muito|meu|minha|seu|sua|apenas|s[óo]|o incr[íi]vel) *))', 'giu'), '$1é '],
  [re('NÃ[0O]|NAO|N Ã O'), 'não'], [/(?<!\p{L})h[áaà](?=[?!])/giu, 'hã'], [/(^|[.!?…] *)[aá]s vezes(?!\p{L}| que)/giu, '$1às vezes'], [re('irm(?= (?:foi|est[áa]|n[ãa]o|e|mais|disse|[ée]))'), 'irmã'], [re('(algu[ée]m|isso|est[ãa]o|estou|n[ãa]o sai|sai|fica[mr]?|tem|a[ií] est[áa]) ai(?=[ .!?,…]|$)'), '$1 aí'], [re('nem ai'), 'nem aí'], [re('lima(?= (?!(?:de|do|da|e|é|ou|limão|lim[ãa]o|para|com|que|foi|no|na|em)' + F + ')\\p{L}{3,})'), 'uma'], [re('gue'), 'que'], [re('ble(?= (?:e|é|n[ãa]o|est|vai|tem|disse|foi))'), 'ele'], [re('o que ?o que'), 'o que… o que'],
  [new RegExp('(^|[.!?…] *)[áàaâ] (?=(?:muito tempo|s[ée]culos|anos|dias|meses|semanas|algo|algu[ée]m|quanto tempo)' + F + ')', 'giu'), '$1há '], [re('(que \\p{L}{3,}) e (esta|isso|este|esse|essa|aquilo)(?=[?!])'), '$1 é $2'],
  [new RegExp('(^|[.!?…] *)(bem|m[ãa]e|pai|ah|oh|ei|senhor|filho|querida?)\\. (?=\\p{L})', 'giu'), '$1$2, '], [re('voc[eê]s?|v0c[eê]'), m => /s$/i.test(m) ? 'vocês' : 'você'],
  [re('esta(?= (?:\\p{L}+(?:ando|endo|indo|ondo)|acabado|aqui|ali|lá|bem|mal|certo|certa|errado|louco|louca|morto|morta|vivo|viva|pronto|pronta|tudo|na hora|em perigo|com|de volta|preso|presa|livre|ferido|ferida|quase|sempre|chegando|muito|t[ãa]o|mais|no|na|em|ficando))'), 'está'],
  [new RegExp(P + '(ele|ela|voc[êe]|isso|isto|aquilo|quem|onde|como|que|n[ãa]o|tudo|j[áa]|ainda|algo|ningu[ée]m|algu[ée]m) esta' + F + '(?! (?:noite|manh[ãa]|tarde|hist[óo]ria|cidade|vez|casa|gente|coisa|menina|mulher|semana))', 'giu'), '$1 está'],
  [new RegExp(P + '(ele|ela|isso|isto|aquilo|qual|quem|onde|que|n[ãa]o|tudo|voc[êe]|j[áa]|agora|aqui|este|esse|esta|essa|assunto|base|nome|ou) e (?=(?:o|a|os|as|um|uma|muito|mais|t[ãa]o|meu|minha|seu|sua|verdade|mentira|claro|certo|imposs[íi]vel|poss[íi]vel|s[ée]rio|apenas|s[óo]|no|na|do|da|de|para|por|que|isso|assim)' + F + ')(?!(?:\\p{L}+ ){1,4}(?:s[ãa]o|est[ãa]o|v[ãa]o|vamos|foram|podem|devem|t[êe]m|v[êe]m|eram|estavam|ser[ãa]o|juntos)' + F + ')', 'giu'), '$1 é '],
  [new RegExp('(^|[.!?…] *)E (?=(?:verdade|mentira|claro|imposs[íi]vel|poss[íi]vel|melhor|hora|isso|sobre|tarde|cedo|preciso|uma|um|muito|meu|minha|seu|sua|apenas|s[óo]) *)', 'gu'), '$1É '],
  [re('(\\p{L}+) la(?=[.!?,…]|$)'), '$1 lá'], [re('at[ée] la'), 'até lá'], [re('(?:de|por|para|pra) la(?=[ .!?,…]|$)'), m => m.replace(/la$/i, 'lá')],
  [re('s6|so(?= (?:um|uma|eu|ele|ela|voc[êe]|isso|falta|quero|pode|posso|mais|assim|depois|agora|precisa|preciso|temos|h[áa]|n[ãa]o))'), 'só'],
  [re('nos(?= (?:somos|vamos|temos|estamos|podemos|precisamos|devemos|queremos|sabemos|fomos|iremos|dois|tr[êe]s|conseguimos|vencemos|perdemos|j[áa]|n[ãa]o))'), 'nós'],
  [re('ai(?= (?:est[áa]|vem|vai|voc[êe]))'), 'aí'], [re('(por|e|da[ií]|espere|espera|est[áa]|fique|fica|pare) ai(?=[ .!?,…]|$)'), '$1 aí'],
  [re('ha(?= (?:muito|pouco|algo|algu[ée]m|anos|dias|um|uma|tempo|tempos|dois|tr[êe]s|mais))'), 'há'],
  [re('irao'), 'irão'], [re('voce s'), 'vocês'], [re('mim esmo'), 'mim mesmo'],
  [re('sera(?= (?:que|o|a|um|uma|poss[íi]vel))'), 'será'], [re('(n[ãa]o|isso|ele|ela|voc[êe]|tudo) sera'), '$1 será'],
]

const nomes = new Map() // chave minúscula → grafia bonita
export function registrarNomes(lista) { for (const n of lista) { nomes.set(chave(n), n); for (const p of n.split(/[ -]/)) if (p.length > 2 && /^\p{Lu}/u.test(p) && !posto.has(p.toLowerCase())) nomes.set(p.toLowerCase(), p) } }
const SIGLAS = /^(?:ONU|EUA|CIA|TV|NASA|DNA|FBI|SHIELD|HQ|RG|CPF|PM|GPS|SP|RJ|UFO|OVNI|DC|AIM|II|III|IV|VI|VII|VIII|IX|XI|XII)$/

function nomeRegex() {
  if (nomeRegex.n === nomes.size) return nomeRegex.r
  const t = [...nomes.keys()].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ -]/g, '[ -]'))
  nomeRegex.n = nomes.size
  return nomeRegex.r = t.length ? new RegExp(P + '(?:' + t.join('|') + ')' + F, 'giu') : /$^/
}

/** Texto cru da OCR → frase limpa em português, com maiúsculas só onde devem estar. */
export function limparOCR(cru, conf = 1) {
  let s = String(cru).normalize('NFC').replace(/[“”«»]/g, '"').replace(/[‘’´`]/g, "'").replace(/[—–]/g, '-').replace(/…/g, '...')
  s = s.replace(/(?<=\p{Lu}{2})1(?=-|\p{Lu})/gu, 'I')
  // Hifenização no fim da linha
  s = s.replace(/(\p{L}{2,})[-–] +(?=\p{L}{2,})/gu, (m, a) => posto.has(a.toLowerCase()) ? m : a + '-\n')
  s = s.replace(/(\p{L}+)-[ ]*\n[ ]*(\p{L}+)/gu, (m, a, b) => {
    const j = (a + b).toLowerCase(), h = (a + '-' + b).toLowerCase()
    if (nomes.has(h) || posto.has(h)) return a + '-' + b
    if (posto.has(j) || melhorAc(j)) return a + b
    return posto.has(a.toLowerCase()) && posto.has(b.toLowerCase()) && a.length > 3 ? a + '-' + b : a + b
  }).replace(/\s*\n\s*/g, ' ').replace(/ +/g, ' ').trim()
  // Pontuação que a OCR solta
  s = s.replace(/ +([,.;:!?])/g, '$1').replace(/([,;:!?])(?=\p{L})/gu, '$1 ').replace(/(\p{L}{2,})\.(?=\p{Lu}\p{L}{2,})/gu, '$1. ').replace(/^\.{1,3}(?=\p{L})/u, '...')
    .replace(/(\p{L})[|\/](?=$|\s)/gu, '$1!').replace(/^[-–|*_~^.,; ]+(?=\p{L})/u, m => m.includes('...') ? '...' : '').replace(/(?<=\p{L})1(?=[ .,!?]|$)/gu, '!').replace(/!{2,}/g, '!').replace(/\?{2,}/g, '?')
  s = s.replace(/^OMO(?= )/u, 'COMO')
  s = s.replace(/^C(?=[MNRSVTFPBD]\p{Lu}{2,})/u, m => { const w = s.match(/^\p{L}+/u)[0].toLowerCase(), k = w.slice(1); return !posto.has(w) && !nomes.has(w) && (posto.has(k) || acentuadas.has(semAcento(k))) ? '' : m })
    .replace(/(\.\.\.|\p{L}) ?7$/u, (m, a) => a + '?').replace(/(^|[ (])0(?= \p{L})/gu, '$1O').replace(/(?<=\p{L}) [#&%\/|](?= \p{L})/gu, m => /[&%]/.test(m) ? m : ' É')
  s = s.replace(/(\p{L})\.(?=É(?!\p{L}))/gu, '$1. ').replace(/(?<!\p{L})É(\p{L}{2,})/gu, (m, a) => !posto.has(m.toLowerCase()) && posto.get(a.toLowerCase()) < 6000 ? 'É ' + a : m)
  s = s.replace(/¿ ?(?=\p{L})/gu, 'É ').replace(/[¿¡]/g, '')
  provaU = provaPagina || temU(s)
  s = s.replace(/(?<=(?<!\p{L})(?:QU[EF]|QUEM|ONDE|QUAL|ISSO|ISTO|ELE|ELA|VOC[ÊE]|N[ÃA]O|AQUI|TUDO|ESSE|ESSA|ESTE|ESTA) )[&%](?= )|(?:^|(?<=[.!?] ))[&%](?= \p{L})|(?<= )[&%](?= (?:ISSO|UMA?|MUITO|MEU|MINHA|HORA|TARDE|O QUE)(?!\p{L}))/giu, 'É')
  s = desfazerGotico(s)
  if (/\p{Ll}\p{Lu}/u.test(s) || /(?<!\p{L})\p{Lu}{2,}/u.test(s.replace(/(?<!\p{L})(?:ONU|EUA|CIA|TV|NASA|DNA|FBI|HQ|[IVX]+)(?!\p{L})/gu, '')) && /\p{Ll}{2}/u.test(s)) s = s.toUpperCase()
  const letras = s.match(/\p{L}/gu) || [], gritado = letras.filter(c => c !== c.toLowerCase()).length > letras.length * .72
  s = s.replace(/R\$(?= ?\d)/g, '\uE000').replace(/[\p{L}\p{N}$|/]+/gu, w => {
    if (/^\d+(?:[hH]\d{0,2})?$/.test(w) || SIGLAS.test(w)) return w
    const c = corrigirPalavra(w, conf)
    return c === w ? w : gritado ? c.toUpperCase() : w[0] !== w[0].toLowerCase() ? c[0].toUpperCase() + c.slice(1) : c
  })
  if (gritado) s = s.replace(/(?<![\p{L}\d$])\p{L}+|\d+H\d*/gu, w => SIGLAS.test(w) && !(posto.get(w.toLowerCase()) < 4000) ? w : w.toLowerCase())
  s = s.replace(/\uE000/g, 'R$')
  for (const [r, v] of CONTEXTO) s = s.replace(r, v)
  if (gritado) s = s.replace(/^(["'¿¡( -]*)(\p{L})/u, (m, a, b) => a + b.toUpperCase())  .replace(/((?:[!?]|(?<!\.\.)\.)["')]? +["'(]?)(\p{L})/gu, (m, a, b) => /(?:dr|sr|sra|dra|prof|cap)\. $/i.test(a) ? m : a + b.toUpperCase())
  s = nomear(s)
  return s.replace(/\.{3,}/g, '…').replace(/\s+/g, ' ').trim().replace(/^\p{Ll}/u, c => c.toUpperCase())
}
/** Devolve a maiúscula aos nomes próprios conhecidos. */
export function nomear(s) {
  return s.replace(nomeRegex(), m => { const n = nomes.get(chave(m)) || nomes.get(chave(m).replace(/ /g, '-')) || nomes.get(chave(m).replace(/-/g, ' ')); return n || m }).replace(/(?<!(?:^|[.!?…,] ?|(?<!\p{L})[oO] |(?<!\p{L})(?:do|ao|no|pelo) ))(Coisa|Fera|Visão|Tempestade|Flash)(?!\p{L})/gu, m => m.toLowerCase()).replace(/(?<!(?:Doutor|Dr\.?|Dr\. |^|[.!?…,]) ?)Destino(?!\p{L})/gu, 'destino')
}
const melhorAc = j => acentuadas.has(semAcento(j))

// Fontes medievais e góticas: a OCR vê C onde há T. Só desfaz quando o balão prova que é o caso.
function desfazerGotico(s) {
  const trocar = w => { const ps = [...w].map((c, i) => c === 'c' ? i : -1).filter(i => i >= 0); let m = null, r = 1e9; if (!ps.length || ps.length > 5) return null
    for (let b = 1; b < 1 << ps.length; b++) { const x = [...w]; ps.forEach((p, i) => { if (b >> i & 1) x[p] = 't' }); const k = x.join(''), a = nomes.has(k) ? 50 : Math.min(posto.get(k) ?? 1e9, posto.get(acentuadas.get(semAcento(k))) ?? 1e9); if (a < r) { r = a; m = posto.has(k) || nomes.has(k) ? k : acentuadas.get(semAcento(k)) } }
    return m && [m, r] }
  const ws = s.toLowerCase().match(/\p{L}+/gu) || [], prova = ws.filter(w => w.length > 3 && !acentuadas.has(semAcento(w)) && !posto.has(w) && !nomes.has(w) && trocar(w)).length
  if (!prova) return s
  return s.replace(/\p{L}+/gu, w => { const k = w.toLowerCase(), t = trocar(k); if (!t || acentuadas.has(semAcento(k)) && !posto.has(k)) return w; const r = nomes.has(k) ? 50 : posto.get(k) ?? 1e9; return t[1] * 8 < r ? (w === k ? t[0] : t[0].toUpperCase()) : w })
}
const SUFIXO = /(?:[aei]mos|[ai]d[ao]s?|os[ao]s?|mente|[çs][ãa]o|[çs][õo]es|[aei]ndo|[aei]r|[aei]ram|eza|ável|ível|ência|ância|ismo|ista|inhos?|inhas?)$/
/** Palavras que a justificação colou: "notequeapalavra" → note que a palavra. */
export function descosturar(w) {
  const k = w.toLowerCase(), n = k.length; if (n < 7 || posto.has(k) || nomes.has(k)) return w
  const m = Array(n + 1).fill(null); m[0] = [0, 0]
  for (let i = 0; i < n; i++) if (m[i]) for (let j = i + 1; j <= Math.min(n, i + 18); j++) { const p = k.slice(i, j), r = j - i === 1 ? 'aeoéà'.includes(p) ? 40 : undefined : nomes.has(p) ? 3000 : posto.get(p) ?? (j - i > 6 && j - i < 15 && SUFIXO.test(p) ? 1.6e5 : undefined); if (r === undefined || r > (j - i < 4 ? 900 : 1.7e5)) continue; const c = m[i][0] + Math.log10(r + 10) + 1.1; if (!m[j] || c < m[j][0]) m[j] = [c, i] }
  if (!m[n]) return w; const ps = []; for (let j = n; j; j = m[j][1]) ps.unshift(w.slice(m[j][1], j)); return ps.length > 1 && n / ps.length >= 2.6 ? ps.join(' ') : w
}
/** Texto corrido digitalizado: conserta só o que está errado e respeita maiúsculas. */
export function limparProsa(s, conf = 1) {
  s = s.normalize('NFC').replace(/[“”«»]/g, '"').replace(/[‘’´`]/g, "'").replace(/\s+/g, ' ').trim()
  if (/^(?:\p{L}{1,2} ){3,}\p{L}{1,2}$/u.test(s)) { const j = s.replace(/ /g, ''); s = descosturar(j) } // título espaçado: I N T R O
  s = s.replace(/(^| )0(?=\p{Ll}{3})/gu, '$1o ').replace(/([,;:!?])(?=\p{L})/gu, '$1 ').replace(/(\p{Ll}{2,})\.(?=\p{Lu})/gu, '$1. ').replace(/ +([,.;:!?])/g, '$1')
  s = s.replace(/\p{L}+/gu, w => { const k = w.toLowerCase(); if (w.length < 3 || posto.has(k) || nomes.has(k)) return w; const d = descosturar(w); if (d !== w) return d; if (conf > .9 && (/^\p{Lu}\p{Ll}/u.test(w) || w.length > 6 && SUFIXO.test(k))) return w; const c = corrigirPalavra(w, conf); return w === w.toUpperCase() ? c.toUpperCase() : w[0] !== w[0].toLowerCase() ? c[0].toUpperCase() + c.slice(1) : c })
  return s.replace(/\.{3,}/g, '…')
}
/** Letra medieval (T com cara de C) numa página: as trocas do dicionário atrapalham, vale a leitura crua. */
export function paginaGotica(ts) {
  let n = 0; for (const t of ts) if (t) for (const w of t.toLowerCase().match(/\p{L}{4,}/gu) || []) if (w.includes('c') && !posto.has(w) && !nomes.has(w) && !acentuadas.has(semAcento(w))) for (let i = 0; i < w.length; i++) if (w[i] === 'c' && posto.get(w.slice(0, i) + 't' + w.slice(i + 1)) < 30000) { n++; break }
  return n > 2
}
/** Descarta lixo: números de página, URLs, marcas de scan, rabiscos. */
export function ehLixo(t, conf = 1) {
  const l = (t.match(/\p{L}/gu) || []).length
  if (!l) return !/^[?!…. ]*[?!]/.test(t)
  if (/(?:https?:|www\.|\.com\b|\.net\b|@\w{3,}|scans?\b|digitaliza|tradu[çc][ãa]o e |diagrama[çc][ãa]o)/i.test(t)) return true
  if (/^(?:copyright|©|isbn|todos os direitos)/i.test(t)) return true
  if (/^(?:roteiro|desenhos?|arte(?:-final)?|cores|letras|tradu[çc][ãa]o|edi[çc][ãa]o|editora?|capas?|diagrama[çc][ãa]o|adapta[çc][ãa]o)(?: e \p{L}+)?\s*:/iu.test(t) || t.length < 60 && /(?:roteiro|desenhos|letras|arte-final|editor):$/i.test(t)) return true
  if (/^(?:marvel|dc|dc comics|marvel comics|panini|variante?|edi[çc][ãa]o variante)$/i.test(t.trim())) return true
  const unica = t.toLowerCase().match(/\p{L}+/gu); if (unica.length === 1 && l < 4 && !/[!?…]/.test(t) && !(posto.get(unica[0]) < 2500 && l > 1)) return true
  if (l < 7 && /[!?]/.test(t) === false && !posto.has(unica[0]) && !nomes.has(unica[0])) return true
  if (conf < .72 && l < 5) return true
  const ws = t.toLowerCase().match(/\p{L}+/gu) || [], boas = ws.filter(w => posto.has(w) || nomes.has(w)).length
  return posto.size > 0 && conf < .86 && boas / ws.length < .34
}

// ───────── fala ─────────
const UN = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove']
const DZ = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'], CT = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos']
export function extenso(n) {
  n = Math.floor(n); if (n < 20) return UN[n]; if (n < 100) return DZ[n / 10 | 0] + (n % 10 ? ' e ' + UN[n % 10] : ''); if (n === 100) return 'cem'
  if (n < 1000) return CT[n / 100 | 0] + (n % 100 ? ' e ' + extenso(n % 100) : '')
  const g = (v, um, mais) => (v === 1 ? um : extenso(v) + ' ' + mais)
  if (n < 1e6) { const r = n % 1000; return (n < 2000 ? 'mil' : extenso(n / 1000) + ' mil') + (r ? (r < 101 || r % 100 === 0 ? ' e ' : ' ') + extenso(r) : '') }
  if (n < 1e9) { const r = n % 1e6; return g(n / 1e6 | 0, 'um milhão', 'milhões') + (r ? ' e ' + extenso(r) : '') }
  return String(n)
}
const FEM = s => s.replace(/\bum$/, 'uma').replace(/\bdois$/, 'duas').replace(/entos\b/g, 'entas')
const ORD = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono', 'décimo']
const ABREV = { 'dr': 'doutor', 'dra': 'doutora', 'sr': 'senhor', 'sra': 'senhora', 'srta': 'senhorita', 'prof': 'professor', 'profa': 'professora', 'cap': 'capitão', 'gen': 'general', 'sgt': 'sargento', 'ten': 'tenente', 'vol': 'volume', 'pág': 'página', 'av': 'avenida', 'etc': 'etcétera', 'st': 'sêint', 'jr': 'júnior' }
const INTERJ = [[/\bh+m+\b/gi, 'hum'], [/\ba{2,}h*\b/gi, 'aah'], [/\ba+h{2,}\b/gi, 'aah'], [/\bo{2,}h*\b/gi, 'ooh'], [/\bn[ãa]{3,}o+\b/gi, 'nããão'], [/\bpsiu+\b/gi, 'psiu'], [/\bs+h{2,}\b/gi, 'xiu'], [/\bg+r{2,}\b/gi, 'grr'], [/\bargh+\b/gi, 'árg'], [/\bugh+\b/gi, 'ûg'], [/\b(?:ha){2,}h?\b/gi, 'ha ha ha'], [/\b(?:he){2,}h?\b/gi, 'he he he'], [/\bk{3,}\b/gi, 'ha ha ha']]

let pron = new Map(), pronRe = null
export function definirPronuncias(pares) {
  pron = new Map(pares.map(([a, b]) => [chave(a), b])); pronRe = null
  const t = [...pron.keys()].filter(Boolean).sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (t.length) pronRe = new RegExp(P + '(?:' + t.join('|') + ')' + F, 'giu')
}
export const pronunciaDe = w => pron.get(chave(w))

let dicao = s => s
/** Última revisão da pronúncia, vinda de diccao.js. */
export const definirDiccao = f => dicao = f
/**
 * Texto exibido → texto que a voz lê. São quatro leituras diferentes, e uma não mexe na outra:
 * 'hq' — dublagem de quadrinhos: gritos, onomatopeias, "Cap." é capitão;
 * 'livro' — um narrador só: siglas soletradas, séculos, medidas, referências, "cap. 3" é capítulo;
 * 'doc' — documento: tom neutro, CPF, telefone, leis, incisos, e-mails;
 * 'bitoca' — conversa do ajudante.
 * O dicionário de pronúncia, que é seu, vale em todas.
 */
export function paraFala(t, leitura = 'hq') {
  let s = ' ' + String(t).normalize('NFC') + ' '
  const segue = leitura === 'biblia' && /[,;:]$/.test(String(t).trim()) // a frase continua no versículo seguinte: a voz não cai
  if (leitura === 'biblia') { s = ' ' + textoBiblia(s) + ' '; leitura = 'livro' }
  if (leitura === 'hq' || leitura === 'bitoca') s = romanos(s, extenso)
  if (leitura === 'livro' || leitura === 'doc') s = s.replace(/\s*(?:[.…·_]\s?){5,}\s*(\d{1,4})(?!\d)/g, '. Página $1. ').replace(/[.…·_]{5,}/g, ', ')
  if (leitura === 'livro' || leitura === 'doc') s = (leitura === 'doc' ? comoSeLeDocumento : comoSeLe)(s, extenso, w => posto.has(w.toLowerCase()) || nomes.has(w.toLowerCase()))
  s = s.replace(/<[^>]*>/g, ' ').replace(/["“”«»*_#~^|<>{}\[\]\\]/g, ' ').replace(/[()]/g, ', ').replace(/…/g, '...').replace(/\s[-–—]+\s/g, ', ').replace(/^\s*[-–—]+\s*/, '').replace(/--+/g, ', ')
  s = s.replace(/(?<!\p{L})(\p{L}{2,4})\.(?=\s)/gu, (m, a) => ABREV[a.toLowerCase()] && a.toLowerCase() !== 'av' || a === 'Av' ? ABREV[a.toLowerCase()] : m)
  s = s.replace(/R\$ ?(\d[\d.]*)(?:,(\d\d))?/g, (m, a, c) => { const v = +a.replace(/\./g, ''); return extenso(v) + (v === 1 ? ' real' : ' reais') + (+c ? ' e ' + extenso(+c) + ' centavos' : '') })
    .replace(/(\d{1,2})[h:](\d{2})(?!\d)h?/g, (m, a, b) => +a < 25 && +b < 60 ? FEM(extenso(+a)) + ' horas' + (+b ? ' e ' + extenso(+b) : '') : m).replace(/(\d+)h(?!\p{L})/gu, (m, a) => FEM(extenso(+a)) + ' horas')
    .replace(/(\d+)[º°](?!\p{L})/gu, (m, a) => ORD[+a] || extenso(+a)).replace(/(\d+)ª/g, (m, a) => (ORD[+a] || extenso(+a)).replace(/o\b/g, 'a'))
    .replace(/(\d+),(\d+)\s?%/g, (m, a, b) => extenso(+a) + ' vírgula ' + extenso(+b) + ' por cento').replace(/(\d+)\s?%/g, (m, a) => extenso(+a) + ' por cento').replace(/n[º°]\s*/gi, 'número ').replace(/(\d+)\s?km\/h/gi, (m, a) => extenso(+a) + ' quilômetros por hora')
    .replace(/(\d+)\s?(km|kg|cm|mm)\b/gi, (m, a, u) => extenso(+a) + ' ' + { km: 'quilômetros', kg: 'quilos', cm: 'centímetros', mm: 'milímetros' }[u.toLowerCase()])
    .replace(/(\d{1,3}(?:\.\d{3})+)/g, m => m.replace(/\./g, '')).replace(/(\d+),(\d+)/g, (m, a, b) => extenso(+a) + ' vírgula ' + extenso(+b)).replace(/(\d+)(?= (?:horas|mil |mulheres|pessoas|vezes|páginas|semanas|noites|moças|meninas))/g, (m, a) => FEM(extenso(+a))).replace(/\d+/g, m => m.length < 10 ? extenso(+m) : [...m].map(d => UN[+d]).join(' '))
    .replace(/&/g, ' e ').replace(/\+/g, ' mais ').replace(/=/g, ' igual a ').replace(/@/g, ' arroba ')
  s = s.replace(/\/[^/\s]{1,12}\//g, m => /[ɐɛɔʃʒɲʎɾʁɡŋʊɪʌθðæə\u0303]|^\/[a-zãẽĩõũ]\/$/u.test(m) ? ' ' : m) // símbolo fonético: o guia explica em palavras
  if (pronRe) s = s.replace(pronRe, m => pron.get(chave(m)) || m)
  s = dicao(s)
  s = s.replace(/(?<!\p{L})\p{Lu}{2,}(?!\p{L})/gu, w => SIGLAS.test(w) || w.length < 4 && !posto.has(w.toLowerCase()) ? w : w.toLowerCase())
  for (const [r, v] of INTERJ) s = s.replace(r, v)
  s = s.replace(/(\p{L})\1{3,}/giu, '$1$1$1').replace(/[!?]{2,}/g, m => m.includes('?') ? '?' : '!').replace(/\s+([,.;:!?])/g, '$1').replace(/,(?:\s*,)+/g, ',').replace(/,+\s*([.!?;:])/g, '$1').replace(/([.!?]),/g, '$1').replace(/\s+/g, ' ').replace(/^[\s,;:.]+(?=\p{L})/u, '').trim()
  if (s && !/[.!?]$/.test(s) && !(segue && /[,;:]$/.test(s))) s = s.replace(/[,;:\-]+$/, '') + '.'
  return s
}

/** Divide falas longas em respirações naturais. */
/** `curto`: aparelho lento. Corta na primeira pausa natural, para a voz começar logo. */
export function respirar(s, max = 210, curto = false) {
  const out = []; let resto = s.trim()
  if (curto) while (resto.length > 90) { const m = [...resto.slice(0, max).matchAll(/[.!?…](?=\s)|[;:,](?=\s)/g)].find(m => m.index > (/[;:,]/.test(m[0]) ? 55 : 28)); if (!m || resto.length - m.index < 20) break; out.push(resto.slice(0, m.index + 1)); resto = resto.slice(m.index + 1).trim() }
  while (resto.length > max) {
    const p = resto.slice(0, max); let c = -1
    for (const m of p.matchAll(/[.!?…](?=\s)/g)) if (m.index > 40) c = m.index + 1
    if (c < 0) for (const m of p.matchAll(/[;:,](?=\s)/g)) if (m.index > 70) c = m.index + 1
    if (c < 0) c = p.lastIndexOf(' '); if (c < 20) c = max
    out.push(resto.slice(0, c).trim()); resto = resto.slice(c).trim()
  }
  if (resto) out.push(resto)
  return out
}

/** Une falas que a arte partiu no meio de uma palavra ("Homem-" + "Formiga!"). */
export function juntarPartidas(fs) {
  for (let i = 0; i < fs.length - 1; i++) { const a = fs[i], b = fs[i + 1]; if (!/\p{L}-$/u.test(a.texto) || String(a.quadro) !== String(b.quadro)) continue; a.texto += b.texto; if (a.linhas && b.linhas) a.linhas = [...a.linhas, ...b.linhas]; if (a.caixa && b.caixa) a.caixa = [0, 1, 2, 3].map(k => Math[k < 2 ? 'min' : 'max'](a.caixa[k], b.caixa[k])); if (!a.rosto && b.rosto) Object.assign(a, { rosto: b.rosto, visual: b.visual, foco: b.foco, rabicho: b.rabicho }); fs.splice(i + 1, 1) }
  return fs
}

/** Títulos gravados com a codificação errada: "Invenc?vel", "Imp?rio" → acha a palavra pelo dicionário. */
export function consertarAcentos(s) {
  return s.replace(/[\p{L}?\ufffd]*[?\ufffd][\p{L}?\ufffd]*/gu, w => {
    if (!/\p{L}/u.test(w)) return w; const r = new RegExp('^' + w.toLowerCase().replace(/[?\ufffd]+/g, m => '[áàâãéêíóôõúüç]'.repeat(m.length)) + '$', 'u'); let m = '', mp = 1e9
    for (const [k, p] of posto) if (k.length === w.length && p < mp && r.test(k)) { m = k; mp = p }
    if (!m) for (const k of nomes.keys()) if (k.length === w.length && r.test(k)) { m = k; break }
    return m ? [...m].map((c, i) => w[i] !== '?' && w[i] !== w[i].toLowerCase() || w === w.toUpperCase() ? c.toUpperCase() : c).join('') : w.replace(/[?\ufffd]/g, '')
  })
}

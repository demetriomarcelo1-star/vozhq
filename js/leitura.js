// VozHQ · Leitura de livros e de documentos: abreviações, siglas, medidas, séculos e números escritos → como um leitor diz em voz alta.
const MAPA = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
/** Valor do algarismo romano, só se estiver escrito na forma certa (IV, não IIII); 0 se não for um. */
const romano = s => /^(?=.)M{0,3}(?:C[MD]|D?C{0,3})(?:X[CL]|L?X{0,3})(?:I[XV]|V?I{0,3})$/.test(s) ? [...s].reduce((n, c, i, a) => n + (MAPA[c] < (MAPA[a[i + 1]] || 0) ? -MAPA[c] : MAPA[c]), 0) : 0
const O1 = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono'], O10 = ['', 'décimo', 'vigésimo', 'trigésimo', 'quadragésimo', 'quinquagésimo', 'sexagésimo', 'septuagésimo', 'octogésimo', 'nonagésimo']
const ordinal = (n, fem) => { const t = n < 100 ? [O10[n / 10 | 0], O1[n % 10]].filter(Boolean).join(' ') : ''; return fem ? t.replace(/o(?= |$)/g, 'a') : t }
// quem tem número de rei ou de papa: "Pedro II" é segundo; "Rocky II" é dois
const REIS = 'Pedro|João|Paulo|Lu[ií]s|Henrique|Henry|Carlos|Charles|Filipe|Felipe|Jorge|George|Eduardo|Edward|Ricardo|Richard|Afonso|Alfonso|Sancho|Dinis|Manuel|José|Miguel|Napoleão|Guilherme|William|Frederico|Leopoldo|Rams[eé]s|Pio|Bento|Leão|Gregório|Inocêncio|Clemente|Urbano|Alexandre|Nicolau|Ivan|Fernando|Francisco|Constantino|Xerxes|Dario|Ptolomeu|Teodósio|Justiniano|Ot[t]?o|Balduíno|Bonifácio|Sisto|Júlio|Adriano|Celestino|Calisto|Eugênio|Martinho|Estêvão|Humberto|Umberto|V[ií][c]?tor|Emanuel|Amenófis|Tutmés|Seti|Artaxerxes|Mehmed|Selim|Rodolfo|Maximiliano|Gustavo|Cristiano|Alberto|Balduino|Jaime|James|Olavo|Haroldo', RAINHAS = 'Maria|Isabel|Elizabeth|Elisabeth?|Elizabete|Catarina|Cleópatra|Mary|Margarida|Joana|Cristina|Beatriz|Guilhermina|Berenice'
const CHAVES = 'cap[íi]tulos?|caps?\\.|volumes?|vols?\\.|tomos?|livros?|partes?|atos?|cenas?|t[íi]tulos?|anexos?|ap[êe]ndices?|quadros?|tabelas?|figuras?|itens|item|incisos?|fases?|etapas?|est[áa]gios?|graus?|tipos?|classes?|grupos?|n[íi]ve(?:l|is)|se[çc](?:[ãa]o|[õo]es)|m[óo]dulos?|unidades?|li[çc](?:[ãa]o|[õo]es)|eixos?|blocos?|categorias?|n[úu]meros?|edi[çc][ãa]o|epis[óo]dios?|p[áa]ginas?|p[áa]gs?\\.|cl[áa]usulas?|diretrizes?|cantos?|salmos?'
const LIGA = '\\s*(?:,|/|[-–—]|(?<=\\s)(?:e|ou|a|ao|até|at[ée] o)(?=\\s))\\s*', EXTRA = { 'cap.': 'capítulo', 'caps.': 'capítulos', 'vol.': 'volume', 'vols.': 'volumes', 'pág.': 'página', 'pag.': 'página', 'págs.': 'páginas', 'pags.': 'páginas', 'séc.': 'século', 'sécs.': 'séculos' }
const RC = new RegExp('(?<![\\p{L}\\d])(' + CHAVES + ')(\\s*)((?:[IVXLCDM]{1,9}|[ivxl]{2,7})(?![\\p{L}\\d])(?:' + LIGA + '(?:[IVXLCDM]{1,9}|[ivxl]{2,7})(?![\\p{L}\\d]))*)', 'gu'), RC2 = new RegExp(RC.source, 'giu')
const RS = /(?<![\p{L}\d])(s[ée]culos?|s[ée]cs?\.)(\s*)((?:[IVXL]{1,6}|[ivxl]{1,6})(?![\p{L}\d])(?:\s*(?:,|\/|[-–—]|(?<=\s)(?:e|ou|a|ao|até)(?=\s))\s*(?:[IVXL]{1,6}|[ivxl]{1,6})(?![\p{L}\d]))*)/giu
// escritas iguais a palavra ou sigla: só viram número depois de "capítulo", "século"...
const NAO = new Set('MI DI LI MIX CD DC MC CC DL ML CM MM CV MD DM CI CL XL CDL DVD LCD MDC CDC MCM DCM CIC LIDI XX XXX DIX LIL'.split(' ').filter(x => x !== 'XX'))
const trocar = (t, f) => t.replace(/(?<![\p{L}])([IVXLCDM]+|[ivxl]+)(?![\p{L}])/gu, (m, x) => /^[CDLM]$/.test(m) ? m : f(m) || m).replace(/\s*[-–—]\s*/g, ' a ').replace(/\s*\/\s*/g, ' e ')
/** Algarismos romanos por extenso. `texto` = livro ou documento, onde "I." no começo da linha é número de capítulo ou de item. */
export function romanos(s, extenso, texto = false) {
  const card = x => { const n = romano(x.toUpperCase()); return n ? extenso(n) : '' }, letras = s.match(/\p{L}/gu)?.length || 0, gritado = letras > 6 && (s.match(/\p{Lu}/gu)?.length || 0) > letras * .8
  if (texto && /^\s*[IVXLC]{1,7}\s*\.?\s*$/.test(s)) return s.replace(/[IVXLC]+/, x => card(x) || x)
  if (texto) s = s.replace(/(?<![\p{L}\d])(pp?\. ?)([ivxl]{1,7})(?![\p{L}\d])/gu, (m, p, x) => { const c = card(x); return c ? 'página ' + c : m }).replace(new RegExp('(?<![\\p{L}\\d])D\\. (?=(?:' + REIS + ')|(' + RAINHAS + '))', 'gu'), (m, f) => f ? 'dona ' : 'dom ')
  if (texto && s.length < 90) s = s.replace(/^(\s*)([IVX]{1,6})(\s*[.)–—-]\s+)(?=\p{L})/u, (m, e, x) => { const c = card(x); return c && !(x.length < 2 && /et al|,|\d{4}| e \p{Lu}\./u.test(s)) ? e + c + '. ' : m })
  s = s.replace(RS, (m, k, e, l) => (EXTRA[k.toLowerCase()] || k) + ' ' + trocar(l, x => { const n = romano(x.toUpperCase()); return n && n < 11 ? ordinal(n) : n && n < 40 ? extenso(n) : '' }))
  s = s.replace(gritado ? RC2 : RC2, (m, k, e, l) => { if (/^[ivxl]+(?![\p{L}])/u.test(l) && !romano(l.match(/^[ivxl]+/)[0].toUpperCase())) return m; const r = trocar(l, card); return r === l ? m : (EXTRA[k.toLowerCase()] || k) + ' ' + r })
  s = s.replace(new RegExp('(?<!\\p{L})((?:' + REIS + ')|(' + RAINHAS + '))( )([IVX]{1,5})(?![\\p{L}\\d])', gritado ? 'giu' : 'gu'), (m, a, f, e, x) => { const n = romano(x.toUpperCase()); return !n ? m : a + ' ' + (n < 11 ? ordinal(n, !!f) : extenso(n)) })
  // "II Guerra Mundial", "VIII Conferência", "XX Congresso": número antes do nome
  s = s.replace(/(?<![\p{L}\d.])(?<!(?:\p{Lu}[\p{Ll}]+|Arma) )([IVX]{1,6}) (?=(\p{Lu}[\p{L}]{4,}))/gu, (m, x, p) => { const n = romano(x); if (!n || x.length < 2 && !/^(?:Guerra|Congresso|Confer|Encontro|Semana|Jornada|Simp|Semin|Bienal|F[óo]rum|Reich|Exército|Distrito|Regi|Marcha|Cruzada|Plano|Dinastia|Mostra|Festival|Concurso|Conc[íi]lio|Copa)/i.test(p)) return m; return ordinal(n, /(?:a|ção|são|dade|ite|agem)$/i.test(p) && !/ma$/i.test(p) || /^(?:Guerra|Confer|Semana|Jornada|Bienal|Mostra|Copa|Dinastia)/i.test(p)) + ' ' })
  return s.replace(/(?<![\p{L}\d.'’-])([IVXLCDM]{2,9})(?![\p{L}\d'’]|-\p{L})/gu, (m, x, i) => {
    if (NAO.has(x)) return m; const n = romano(x); if (!n) return m
    if (x === 'VI' && (gritado || /(?<!\p{L})(?:eu|já|nunca|não|te|o|a|os|as|que|lhe|se|só|ontem|também|quando|nem|sempre|me|e|quem|jamais|hoje)\s$/iu.test(s.slice(0, i)))) return 'vi'
    return extenso(n)
  })
}
const A = '(?<![\\p{L}\\d])'
const LETRA = { A: 'á', B: 'bê', C: 'cê', D: 'dê', E: 'é', F: 'éfe', G: 'gê', H: 'agá', I: 'i', J: 'jóta', K: 'cá', L: 'éle', M: 'ême', N: 'êne', O: 'ó', P: 'pê', Q: 'quê', R: 'érre', S: 'ésse', T: 'tê', U: 'u', V: 'vê', W: 'dáblio', X: 'xis', Y: 'ípsilon', Z: 'zê' }
const DITAS = { EUA: 'Estados Unidos', USP: 'úspi', AIDS: 'áides', ONU: 'ônu', PIB: 'píbi', ONG: 'ôngui', ONGS: 'ônguis', OTAN: 'otã', SARS: 'sars', COVID: 'covíd', SUS: 'sus' }, SOLETRA = new Set('UTI EPI CEO TI IA CPI PM PC OMS IBGE INSS UBS IDH HIV FBI RH'.split(' '))
const LE = /^(?:(?:[BCDFGJLMNPRSTVXZ]|[BCDFGPT][RL])?[AEIOU][SRLMN]?)+[BCDFGPTZX]?$/
const RUIDO = /^(?:H+M+|S+H+|P+S+T+|G+R+|Z+|B+Z+T?|P+F+T?|T+S+K*|X+)$/
export const soletrar = w => [...w].map(c => LETRA[c] || c).join(' ')
function sigla(w, conhecida) { if (DITAS[w]) return DITAS[w]; if (RUIDO.test(w)) return w; if (/[AEIOU]/.test(w) && !SOLETRA.has(w) && conhecida(w)) return w; return SOLETRA.has(w) || !LE.test(w) ? soletrar(w) : w }

const ABREV = [
  ['p\\. ?ex\\.', 'por exemplo'], ['i\\. ?e\\.', 'isto é'], ['e\\. ?g\\.', 'por exemplo'], ['et\\.? al\\.?(?=[\\s,;:)(]|$)', 'e outros'], ['a\\. ?C\\.', 'antes de Cristo'], ['d\\. ?C\\.', 'depois de Cristo'],
  ['cf\\.', 'confira'], ['obs\\.', 'observação'], ['aprox\\.', 'aproximadamente'], ['univ\\.', 'universidade'], ['org\\.(?= ?[,:)])', 'organização'], ['depto\\.', 'departamento'], ['tel\\.', 'telefone'], ['máx\\.', 'máximo'], ['mín\\.', 'mínimo'], ['Sto\\.', 'Santo'], ['Sta\\.', 'Santa'], ['Exmo\\.', 'Excelentíssimo'], ['Ilmo\\.', 'Ilustríssimo'], ['V\\. ?Ex\\.?[ªa]\\.?', 'Vossa Excelência'], ['Drs\\.', 'doutores'], ['Srs\\.', 'senhores'], ['Dras\\.', 'doutoras'], ['Profs\\.', 'professores'],
  ['caps?\\.(?= ?(?:\\d|[IVXLC]+(?!\\p{L})))', 'capítulo'], ['figs?\\.(?= ?\\d)', 'figura'], ['tabs?\\.(?= ?\\d)', 'tabela'], ['quad\\.(?= ?\\d)', 'quadro'], ['arts?\\.(?= ?\\d)', 'artigo'], ['inc\\.(?= ?[IVX\\d])', 'inciso'], ['p[áa]gs?\\.(?= ?\\d)', 'página'], ['pp\\.(?= ?\\d)', 'páginas'], ['p\\.(?= ?\\d)', 'página'], ['vol\\.(?= ?[\\dIVX])', 'volume'], ['v\\.(?= ?\\d)', 'volume'], ['n(?:úm)?\\.(?= ?\\d)', 'número'], ['ed\\.(?= ?\\d)', 'edição'], ['(?<=[ªa] )ed\\.', 'edição'], ['séc\\.', 'século'], ['sécs\\.', 'séculos'],
].map(([a, b]) => [new RegExp(A + a, 'giu'), b])
const UNI = { 'kg/m²': 'quilos por metro quadrado', 'mg/dl': 'miligramas por decilitro', 'g/dl': 'gramas por decilitro', 'mg/kg': 'miligramas por quilo', 'm/s': 'metros por segundo', 'h/dia': 'horas por dia', 'mmhg': 'milímetros de mercúrio', 'km²': 'quilômetros quadrados', 'm²': 'metros quadrados', 'cm²': 'centímetros quadrados', 'm³': 'metros cúbicos', 'cm³': 'centímetros cúbicos', 'mg': 'miligramas', 'mcg': 'microgramas', 'µg': 'microgramas', 'ml': 'mililitros', 'kcal': 'quilocalorias', '°c': 'graus', 'ºc': 'graus', 'min': 'minutos', 'g': 'gramas', 'l': 'litros', 'm': 'metros', 'km': 'quilômetros', 'kg': 'quilos', 'cm': 'centímetros', 'mm': 'milímetros' }
const RU = new RegExp('(\\d) ?(' + Object.keys(UNI).sort((a, b) => b.length - a.length).map(x => x.replace('/', '\\/')).join('|') + ')(?![\\p{L}\\d/²³])', 'giu')
const MESES = ['', 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], FR = { '1/2': 'meio', '1/3': 'um terço', '2/3': 'dois terços', '1/4': 'um quarto', '3/4': 'três quartos', '½': 'meio', '¼': 'um quarto', '¾': 'três quartos' }

/** Antes de tudo: `extenso` vem de texto.js para os números que mudam de forma. */
export function comoSeLe(s, extenso, conhecida = () => false) {
  s = s.replace(/(?<![\p{L}\d])(CO|O|H|B|D|PM|T|C|A|N)(\d{1,2})(?![\p{L}\d])/gu, (m, a, n) => soletrar(a) + ' ' + n)
  for (const [r, v] of ABREV) s = s.replace(r, (m, k) => /^\p{Lu}/u.test(m) && typeof k !== 'number' ? v : v)
  s = romanos(s, extenso, true)
  s = s.replace(/(?<!\p{L})(entre \d+)\s?[-–]\s?(?=\d)/giu, '$1 e ').replace(/(?<![\d/])(\d{1,2})\/(\d{1,2})\/(\d{4})(?![\d/])/g, (m, d, a, y) => MESES[+a] ? (+d === 1 ? 'primeiro' : d) + ' de ' + MESES[+a] + ' de ' + y : m)
    .replace(/(?<![\d/])(?:[123]\/[234])(?![\d/])|[½¼¾]/g, m => FR[m] || m)
    .replace(RU, (m, d, u) => (u === 'L' || u === 'l' || u.length > 1 || u === u.toLowerCase() ? d + ' ' + UNI[u.toLowerCase()] : m))
    .replace(/(?<![\d.,/-])(\d{1,4}(?:,\d+)?)\s?[-–]\s?(\d{1,4}(?:,\d+)?)(?![\d/-])(?!\.\d)/g, (m, a, b) => parseFloat(b.replace(',', '.')) > parseFloat(a.replace(',', '.')) || a.length === 4 && b.length === 2 ? a + ' a ' + b : m)
    .replace(/(?<![\d-])\d{4,5}-\d{4}(?![\d-])/g, m => [...m].map(c => c === '-' ? ',' : extenso(+c)).join(' '))
    .replace(/(\d+),(\d+)\s?%/g, (m, a, b) => extenso(+a) + ' vírgula ' + casas(b, extenso) + ' por cento').replace(/(?<![\d.,]|R\$ ?)(\d+),(0\d+)(?!\d)/g, (m, a, b) => extenso(+a) + ' vírgula ' + casas(b, extenso))
    .replace(/(?<![\d.])(\d{1,3})\.(\d{1,2})(?:\.(\d{1,2}))?(?![\d.]*\d)/g, (m, a, b, c) => [a, b, c].filter(Boolean).map(x => extenso(+x)).join(' ponto '))
    .replace(/(?<!\p{L})e\/ou(?!\p{L})/giu, 'e ou').replace(/§\s?/g, 'parágrafo ').replace(/±/g, ' mais ou menos ').replace(/≥/g, ' maior ou igual a ').replace(/≤/g, ' menor ou igual a ').replace(/×/g, ' vezes ')
    .replace(/(?<=(?<!\p{L})\p{Ll}{4,}[.,;]?)(\d{1,2})(?=[\s.,;)]|$)/gu, '') // número de nota colado na palavra
  const letras = s.match(/\p{L}/gu)?.length || 0, altas = s.match(/\p{Lu}/gu)?.length || 0
  return altas > letras * .6 && letras > 12 ? s : s.replace(/(?<![\p{L}\p{M}.'’-])(\p{Lu}{2,6})(s?)(?![\p{L}\p{M}'’!])/gu, (m, w, p) => /[^A-Z]/.test(w) || w === 'OK' ? m : sigla(w, conhecida) + (p && !LE.test(w) ? 's' : p))
}
const casas = (b, extenso) => { const z = b.match(/^0*/)[0].length; return 'zero '.repeat(z) + (z < b.length ? extenso(+b) : '') }

// ───────── documentos: contrato, lei, apostila, recibo. Número de registro se lê algarismo por algarismo. ─────────
const LEI = '(leis?(?: complementar| federal| estadual| municipal)?|decretos?(?:-lei)?|portarias?|resolu[çc](?:[ãa]o|[õo]es)|medidas? provis[óo]rias?|emendas?(?: constitucional)?|instru[çc][ãa]o normativa)'
export function comoSeLeDocumento(s, extenso, conhecida) {
  const digitos = m => m.replace(/\D+/g, ' ').trim().split(' ').map(g => [...g].map(c => extenso(+c)).join(' ')).join(', ')
  const rede = m => m.replace(/^https?:\/\//i, '').replace(/\/+$/, '').replace(/@/g, ' arroba ').replace(/\./g, ' ponto ').replace(/\//g, ' barra ').replace(/_/g, ' sublinhado ').replace(/-/g, ' hífen ').replace(/www/gi, 'três dáblios').replace(/\d+/g, digitos)
  s = s.replace(/(?:https?:\/\/|www\.)[^\s,;)]*[^\s,;).]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi, rede)
    .replace(/(?<!\d)\d{2}\.?\d{3}\.?\d{3}\/\d{4}-\d{2}(?!\d)|(?<!\d)\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)|(?<!\d)\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}(?!\d)|(?<!\d)\d{1,2}\.\d{3}\.\d{3}-[\dX](?!\d)|(?<![\d.-])\d{5}-\d{3}(?![\d-])/g, m => digitos(m) + (/X$/.test(m) ? ' xis' : ''))
    .replace(/\((\d{2})\)\s?(\d{4,5})-?(\d{4})(?!\d)/g, digitos)
    .replace(new RegExp(A + LEI + ',?\\s+(?:n[º°o.]*\\s*)?(\\d[\\d.]*)\\/(\\d{4}|\\d{2})(?!\\d)', 'giu'), (m, t, n, y) => t + ' número ' + extenso(+n.replace(/\./g, '')) + ', de ' + extenso(+y < 100 ? +y + (+y > 30 ? 1900 : 2000) : +y))
    .replace(/^(\s*)([IVXLC]{1,7})\s?[-–—]\s/u, (m, e, x) => { const n = romano(x); return n ? e + 'inciso ' + extenso(n) + ': ' : m })
    .replace(/^(\s*)([a-z])\)\s/u, (m, e, x) => e + 'letra ' + LETRA[x.toUpperCase()].replace('á', 'a') + ': ')
    .replace(/§§\s?/g, 'parágrafos ').replace(/(?<!\p{L})(?:c\/c)(?!\p{L})/giu, 'combinado com').replace(/(?<!\p{L})s\/n(?:[º°o])?(?!\p{L})/giu, 'sem número').replace(/(?<!\p{L})(?:ref|assin|ass)\.(?=\s?:?)/giu, m => /^ref/i.test(m) ? 'referência' : 'assinatura')
  return comoSeLe(s, extenso, conhecida)
}

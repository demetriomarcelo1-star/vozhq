// VozHQ · Leitura de livros e de documentos: abreviações, siglas, medidas, séculos e números escritos → como um leitor diz em voz alta.
const MAPA = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }, ORD = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono', 'décimo']
const romano = s => /^(?=[IVXLC])(?:X[CL]|L?X{0,3})(?:I[XV]|V?I{0,3})$/.test(s) ? [...s].reduce((n, c, i, a) => n + (MAPA[c] < (MAPA[a[i + 1]] || 0) ? -MAPA[c] : MAPA[c]), 0) : 0
const R = '([IVXLC]{1,7})(?![\\p{L}\\d])', A = '(?<![\\p{L}\\d])'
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
  s = s.replace(new RegExp(A + '(séculos?) ' + R + '(?:( e | ao? |[-–])' + R + ')?', 'giu'), (m, a, x, e, y) => { const d = r => { const n = romano(r.toUpperCase()); return !n ? r : n < 11 ? ORD[n] : extenso(n) }; return a + ' ' + d(x) + (y ? (/[-–]/.test(e) ? ' a ' : e) + d(y) : '') })
    .replace(new RegExp(A + '(cap[íi]tulo|volume|parte|tomo|livro|ato|t[íi]tulo|anexo|inciso|fase|tipo|grupo|classe|n[íi]vel) ' + R, 'giu'), (m, a, x) => { const n = x === x.toUpperCase() && romano(x); return n ? a + ' ' + extenso(n) : m })
    .replace(/(?<!\p{L})(I{1,3}) (Guerra|Conferência|Semana|Jornada)/gu, (m, x, y) => ['', 'Primeira', 'Segunda', 'Terceira'][x.length] + ' ' + y)
    .replace(new RegExp('(?<=\\p{Lu}\\p{Ll}{2,} )' + R, 'gu'), (m, x) => { const n = x.length > 1 || x === 'V' || x === 'X' ? romano(x) : 0; return n > 1 && n < 11 && x !== 'X' ? ORD[n] : n > 10 ? extenso(n) : m })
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

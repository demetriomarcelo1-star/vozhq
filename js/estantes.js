// VozHQ · As três estantes da biblioteca: HQs, livros e documentos.
export const ESTANTES = [['hq', 'HQs', 'HQ', 'HQs', 'Nenhuma HQ por aqui ainda.'], ['livro', 'Livros', 'livro', 'livros', 'Seus livros em PDF, EPUB ou FB2 aparecem aqui.'], ['doc', 'Documentos', 'documento', 'documentos', 'Textos, trabalhos, apostilas e PDFs curtos aparecem aqui.']]
const sem = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const extDe = o => (o.arquivo || o.caminho || '').match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() || ''
/** Em que estante a obra fica: a escolha da pessoa vale mais; depois, o que o app viu dentro do arquivo; por fim, o formato e o nome. */
export function estanteDe(o) {
  if (o.estante) return o.estante
  if (o.demo) return 'hq'
  const e = extDe(o), nome = sem([o.titulo, o.arquivo, o.pasta].join(' '))
  if (/^(cb[zrt7]|zip|rar|jpe?g|png|webp|gif|avif|bmp)$/.test(e)) return 'hq'
  if (/\b(contrato|recibo|curriculo|apostila|relatorio|manual|boleto|fatura|declaracao|certificado|trabalho de|tcc|edital|procuracao|ata de|oficio|orcamento)\b/.test(nome) && o.classe !== 'hq') return 'doc'
  if (/^(epub|fb2)$/.test(e)) return 'livro'
  if (o.classe === 'hq' && /^(?:meus )?(livros?|apostilas?|estudos?)(?: \/|$)/.test(sem(o.pasta))) return o.total >= 60 ? 'livro' : 'doc' // guardado na pasta Livros: papel colorido enganou o olho do app
  if (o.classe) return o.classe
  if (/^(docx?|txt|md|html?)$/.test(e) || o.texto) return o.total >= 60 ? 'livro' : 'doc'
  return 'hq'
}
/** Olha algumas páginas do PDF. Página de texto: muita letra digitada, ou papel branco e sem cor quase inteiro. */
export async function classificar(d) {
  if (d.tipo === 'texto') return d.total >= 60 ? 'livro' : 'doc'
  if (!d.texto) return 'hq'
  const n = d.total, ps = [...new Set(n < 6 ? Array.from({ length: n }, (_, i) => i + 1) : [.15, .35, .5, .65, .85].map(f => Math.max(2, Math.round(n * f))))]
  let texto = 0; const c = document.createElement('canvas')
  for (const p of ps) {
    const it = await d.texto(p).catch(() => []), letras = it.reduce((s, x) => s + x.s.trim().length, 0)
    await d.pintar(p, c, 360)
    const { data } = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height); let papel = 0, cor = 0, t = 0
    for (let i = 0; i < data.length; i += 16) { const r = data[i], g = data[i + 1], b = data[i + 2], a = Math.max(r, g, b), z = Math.min(r, g, b); t++; if (z > 205 && a - z < 34) papel++; if (a - z > 70) cor++ }
    papel /= t; cor /= t
    if (letras > 700 && papel > .5 || letras > 250 && papel > .72 || papel > .8 && cor < .02) texto++
  }
  return texto < ps.length * .6 ? 'hq' : n >= 40 ? 'livro' : 'doc'
}

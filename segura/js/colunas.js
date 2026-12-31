// VozHQ · Página de texto corrido ou sumário: acha as colunas e a ordem certa de leitura.
const meio = a => [...a].sort((x, y) => x - y)[a.length >> 1]
/**
 * linhas: [{x0,y0,x1,y1,vaos:[[a,b]]}], onde vaos são os espaços sem tinta dentro da linha · larg: largura da página na mesma unidade.
 * Devolve null quando não é página de texto (balões têm linhas centralizadas; texto corrido começa sempre no mesmo lugar).
 */
export function acharColunas(linhas, larg) {
  if (linhas.length < 12) return null
  const h = meio(linhas.map(l => l.y1 - l.y0)), corpo = l => Math.abs(l.y1 - l.y0 - h) < h * .5
  const lista = sumario(linhas, h)
  if (lista) return lista
  // 1. corredores: faixas verticais que quase nenhuma linha pisa, com texto dos dois lados na mesma altura
  const passo = h * .15, n = Math.ceil(larg / passo), pisa = new Float32Array(n), cs = linhas.filter(corpo), x0 = Math.min(...cs.map(l => l.x0)), x1 = Math.max(...cs.map(l => l.x1))
  for (const l of cs) for (let i = Math.max(0, Math.ceil(l.x0 / passo)); i < n && i * passo < l.x1; i++) if (!l.vaos?.some(v => i * passo >= v[0] && i * passo <= v[1])) pisa[i]++
  const cortes = []
  for (let i = 0, a = -1; i <= n; i++) {
    const x = i * passo, dentro = i < n && x > x0 + h * 4 && x < x1 - h * 4
    const vale = dentro && pisa[i] <= Math.max(1, cs.length * .07)
    if (vale && a < 0) a = i
    if (!vale && a >= 0) {
      const p = a * passo, q = (i - 1) * passo, m = (p + q) / 2; a = -1; if (q - p < h * .25) continue
      const esq = cs.filter(l => l.x0 < m - h * 3 && (l.x1 <= q + h * .3 || l.vaos?.some(v => v[0] <= m && v[1] >= m))), dir = cs.filter(l => l.x1 > m + h * 3 && (l.x0 >= p - h * .3 || l.vaos?.some(v => v[0] <= m && v[1] >= m)))
      const lado = esq.filter(l => dir.some(d => Math.abs(d.y0 + d.y1 - l.y0 - l.y1) < h * 1.4)).length
      if (esq.length >= 5 && dir.length >= 5 && lado >= 4) cortes.push({ p, q, m })
    }
  }
  // 2. parte as linhas emendadas
  let out = []
  const margens = [x0, ...cortes.map(c => c.q)], emenda = (l, c) => l.x0 < c.m - h * 1.5 && l.x1 > c.m + h * 1.5
  for (const l of linhas) {
    let r = l
    for (const c of cortes) if (emenda(r, c) && margens.some(m => r.x0 - m > -h * 1.2 && r.x0 - m < h * 3.2)) { // título centralizado fica inteiro
      const v = r.vaos?.find(v => v[0] <= c.m + h * .2 && v[1] >= c.m - h * .2)
      const sozinha = !v && corpo(l) && Math.abs(l.x0 - x0) < h && !linhas.some(o => o !== l && corpo(o) && emenda(o, c) && Math.abs(o.y0 - l.y0) < h * 1.6 && !o.vaos?.some(v => v[0] <= c.m && v[1] >= c.m))
      if (!v && !sozinha) continue
      const a = v ? v[0] + Math.min(h * .12, (v[1] - v[0]) / 3) : c.p, b = v ? v[1] - Math.min(h * .12, (v[1] - v[0]) / 3) : c.q
      out.push({ ...r, x1: a }); r = { ...r, x0: b }
    }
    out.push(r)
  }
  const ini = [x0, ...cortes.map(c => c.q)]
  for (const l of out) { l.larga = cortes.some(c => emenda(l, c)); l.col = l.larga ? 0 : cortes.filter(c => (l.x0 + l.x1) / 2 > c.m).length }
  // 3. é mesmo texto corrido? começa na mesma margem (ou recuo de parágrafo) e enche a coluna
  const xs = out.filter(l => corpo(l) && !l.larga); if (xs.length < 12) return null
  let bons = 0, cheias = 0
  ini.forEach((_, k) => { const ls = xs.filter(l => l.col === k); if (!ls.length) return; const e = meio(ls.map(l => l.x0)), d = [...ls.map(l => l.x1)].sort((a, b) => a - b)[ls.length * .8 | 0]; bons += ls.filter(l => Math.abs(l.x0 - e) < h * .6).length + ls.filter(l => l.x0 - e >= h * .6 && l.x0 - e < h * 3.2).length * .7; cheias += ls.filter(l => l.x1 - l.x0 > (d - e) * .8 && d - e > h * 6).length })
  if (bons < xs.length * .72 || cheias < xs.length * .5) return null
  // 4. títulos que atravessam a página separam faixas; dentro da faixa, coluna por coluna
  const largas = out.filter(l => l.larga).sort((a, b) => a.y0 - b.y0)
  for (const l of out) { const m = (l.y0 + l.y1) / 2, i = largas.indexOf(l); l.faixa = i >= 0 ? i * 2 + 1 : largas.filter(t => (t.y0 + t.y1) / 2 < m).length * 2 }
  return { linhas: ordenar(out, h), n: ini.length }
}
function ordenar(ls, h) {
  ls.sort((a, b) => a.faixa - b.faixa || a.col - b.col || a.y0 + a.y1 - b.y0 - b.y1)
  const filas = []
  for (const l of ls) { const f = filas.at(-1), a = f?.[0]; if (a && a.faixa === l.faixa && a.col === l.col && l.y0 + l.y1 - a.y0 - a.y1 < h) f.push(l); else filas.push([l]) }
  return filas.flatMap(f => f.sort((a, b) => a.x0 - b.x0))
}
/** Sumário: títulos na margem esquerda e números de página alinhados à direita. */
function sumario(linhas, h) {
  const curtas = linhas.filter(l => l.x1 - l.x0 < h * 4), dir = Math.max(...linhas.filter(l => linhas.filter(o => Math.abs(o.x1 - l.x1) < h * .5).length >= 4).map(l => l.x1), 0)
  if (!dir) return null
  const nums = curtas.filter(l => Math.abs(l.x1 - dir) < h * .6), ate = linhas.filter(l => Math.abs(l.x1 - dir) < h * .6), resto = linhas.filter(l => !nums.includes(l)); if (!resto.length) return null
  const esq = meio(resto.map(l => l.x0)), par = nums.filter(l => resto.some(o => Math.abs(o.y0 + o.y1 - l.y0 - l.y1) < h && o.x1 < l.x0 + h)).length
  if (par < 3 || ate.length < 4 || dir - esq < h * 10 || resto.filter(l => Math.abs(l.x0 - esq) < h * .8).length < resto.length * .7) return null
  if (nums.length + resto.filter(l => l.x1 < dir - h * 3).length < linhas.length * .6) return null
  return { linhas: ordenar(linhas.map(l => ({ ...l, col: 0, faixa: 0, larga: false, lista: true })), h), n: 1, lista: true }
}

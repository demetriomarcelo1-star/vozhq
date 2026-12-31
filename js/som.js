// VozHQ · Acabamento da voz: pausas, entonação, altura e volume. Só contas, sem tela: roda no som-worker.js.
/**
 * Acerta os silêncios de dentro da fala. As pausas maiores são as dos pontos finais: todas ficam perto de `ponto` ms,
 * nem arrastadas nem emendadas. As outras (vírgulas, fôlego) não passam de pouco mais da metade disso.
 */
export function pausar(a, taxa, ponto, frases = 0) {
  const h = taxa / 100 | 0, n = a.length / h | 0; let pico = 0; for (let i = 0; i < a.length; i += 5) pico = Math.max(pico, Math.abs(a[i]))
  const quieto = i => { let s = 0; for (let k = i * h; k < (i + 1) * h; k += 3) s += a[k] * a[k]; return Math.sqrt(s / (h / 3)) < pico * .02 }
  const vaos = []; let ini = 0; for (let i = 0; i <= n; i++) if (i === n || !quieto(i)) { if (i - ini > 5 && ini > 0 && i < n) vaos.push([ini, i]); ini = i + 1 }
  const pontos = new Set([...vaos].sort((x, y) => y[1] - y[0] - x[1] + x[0]).slice(0, frases)), novos = []
  for (const v of vaos) { const c = (v[1] - v[0]) * 10, q = pontos.has(v) ? Math.max(ponto * .85, Math.min(ponto * 1.05, c)) : Math.min(ponto * .6, c); if (Math.abs(q - c) >= 10) novos.push([v[0] * h, v[1] * h, Math.round(q / 1000 * taxa)]) }
  if (!novos.length) return a
  const out = new Float32Array(a.length + novos.reduce((s, [x, y, q]) => s + q - (y - x), 0)); let o = 0, p = 0
  for (const [x, y, q] of novos) { // metade do silêncio de cada lado, com as pontas suavizadas: o fôlego natural continua lá
    const m = Math.min(q, y - x) >> 1, e = Math.min(300, m); out.set(a.subarray(p, x + m), o); o += x + m - p; for (let k = 0; k < e; k++) out[o - 1 - k] *= k / e
    o += q - 2 * m; p = y - m; const de = o; out.set(a.subarray(p, y), o); o += m; for (let k = 0; k < e; k++) out[de + k] *= k / e; p = y
  }
  out.set(a.subarray(p), o); return out
}
/** Quantas frases terminam dentro do texto (sem contar o fim). */
const pontosDe = t => (t.trim().match(/[.!?…]+["”’)]*\s+(?=\S)/g) || []).length
/** Melodia da voz a cada 10 ms (Hz; 0 onde não há voz). */
export function melodia(a, taxa) {
  const D = 4, t = taxa / D, m = a.length / D | 0, x = new Float32Array(m); for (let i = 0; i < m; i++) x[i] = (a[i * D] + a[i * D + 1] + a[i * D + 2] + a[i * D + 3]) / 4
  const passo = t / 100 | 0, jan = t * .032 | 0, l0 = t / 480 | 0, l1 = t / 65 | 0, out = new Float32Array(Math.max(0, (m - jan - l1) / passo | 0)), c = new Float32Array(l1 + 2)
  for (let q = 0; q < out.length; q++) {
    const s = q * passo; let e = 0; for (let i = 0; i < jan; i++) e += x[s + i] * x[s + i]; if (e / jan < 4e-4) continue
    let melhor = 0; for (let l = l0; l <= l1; l++) { let r = 0, e2 = 0; for (let i = 0; i < jan; i += 2) { const b = x[s + i + l]; r += x[s + i] * b; e2 += b * b } c[l] = 2 * r / Math.sqrt(e * 2 * e2 + 1e-9); if (c[l] > melhor) melhor = c[l] }
    if (melhor < .55) continue; let l = l0 + 1; while (l < l1 && !(c[l] >= melhor * .88 && c[l] >= c[l - 1] && c[l] >= c[l + 1])) l++; out[q] = t / l
  }
  return out
}
/**
 * Muda a melodia sem mudar a voz: recorta ciclo por ciclo e os recoloca mais juntos (agudo) ou mais afastados (grave).
 * O timbre fica intacto; esticar o som, como num disco mais rápido, faria parecer outra pessoa. razao(i) = altura no instante i (10 ms).
 */
export function mudarAltura(a, taxa, m, razao, estica = 1) { // estica: 1.13 deixa a fala 13% mais longa, no mesmo timbre
  const n = a.length, fim = Math.round(n * estica), h = taxa / 100, em = p => Math.min(m.length - 1, Math.max(0, p / h | 0)), marcas = [], per = []
  let p = 0, solto = true
  while (p < n) {
    const f = m[em(p)], T = f ? taxa / f : h; let q = p
    if (f) { const r = solto ? T / 2 : T * .18; let x = -9; for (let k = Math.max(0, p - r | 0); k <= Math.min(n - 1, p + r); k++) if (a[k] > x) { x = a[k]; q = k } }
    if (marcas.length && q <= marcas.at(-1)) q = marcas.at(-1) + (T / 2 | 0)
    marcas.push(q | 0); per.push(T); solto = !f; p = q + T
  }
  const out = new Float32Array(fim), soma = new Float32Array(fim); let t = (marcas[0] || 0) * estica, k = 0
  while (t < fim) {
    const s = t / estica; while (k + 1 < marcas.length && Math.abs(marcas[k + 1] - s) <= Math.abs(marcas[k] - s)) k++
    const T = per[k], voz = m[em(marcas[k])], L = Math.round(T), c = marcas[k], o = Math.round(t)
    for (let i = -L; i <= L; i++) { const x = c + i, y = o + i; if (x < 0 || y < 0 || x >= n || y >= fim) continue; const w = .5 + .5 * Math.cos(Math.PI * i / (L + 1)); out[y] += a[x] * w; soma[y] += w }
    t += voz ? T / razao(em(s)) : T
  }
  for (let i = 0; i < fim; i++) out[i] /= Math.max(.35, soma[i])
  return out
}
/** Entonação e altura: abre a melodia em torno da altura própria do personagem, que não muda de uma fala para outra. */
export function entonar(a, taxa, canto, alvo = 0, desvio = 1, estica = 1) {
  if (a.length < taxa * .25) return a
  const m = melodia(a, taxa), v = [...m].filter(x => x).sort((p, q) => p - q); if (v.length < 12) return a
  const med = v[v.length >> 1], n = m.length, s = new Float32Array(n); let ult = 0, vista = false
  for (let i = 0; i < n; i++) { const d = m[i] ? 12 * Math.log2(m[i] / med) : 99; if (Math.abs(d) < 9) { if (!vista) { s.fill(d, 0, i); vista = true } ult = d } else m[i] = 0; s[i] = ult }
  const liso = (y, r) => y.map((_, i) => { let t = 0, c = 0; for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) { t += y[k]; c++ } return t / c })
  const onda = liso(liso(s, 4), 4).map(d => Math.max(-3, Math.min(3, d * (canto - 1)))), meta = (alvo || med) * desvio
  let volta = Math.max(-10, Math.min(8, 12 * Math.log2(meta / med))); if (estica === 1 && Math.abs(canto - 1) < .04 && Math.abs(volta) < .15) return a
  const fazer = () => mudarAltura(a, taxa, m, i => 2 ** ((volta + onda[i]) / 12), estica), fica = fazer(), w = [...melodia(fica, taxa)].filter(x => x).sort((p, q) => p - q), erro = w.length > 12 ? 12 * Math.log2(meta / w[w.length >> 1]) : 0
  if (Math.abs(erro) < .7 || Math.abs(erro) > 9) return fica // confere o resultado: se ainda saiu do lugar, corrige mais uma vez
  volta = Math.max(-12, Math.min(9, volta + erro)); return fazer()
}
function aparar(a) { // tira silêncio das pontas e normaliza o volume percebido
  let i = 0, j = a.length - 1; while (i < j && Math.abs(a[i]) < .008) i++; while (j > i && Math.abs(a[j]) < .008) j--
  a = a.slice(Math.max(0, i - 900), Math.min(a.length, j + 2600))
  let s = 0, n = 0; for (let k = 0; k < a.length; k += 3) if (Math.abs(a[k]) > .02) { s += a[k] * a[k]; n++ }
  const g = Math.min(4, .13 / Math.sqrt(s / Math.max(1, n) + 1e-9)); for (let k = 0; k < a.length; k++) a[k] *= g
  const f = Math.min(400, a.length >> 2); for (let k = 0; k < f; k++) { a[k] *= k / f; a[a.length - 1 - k] *= k / f }
  return a
}
export const acabar = (a, taxa, texto, silencio, canto, altura, desvio, estica) => aparar(entonar(aparar(pausar(a, taxa, silencio, pontosDe(texto))), taxa, canto, altura, desvio, estica))

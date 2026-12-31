// VozHQ · Estúdio de voz neural (Supertonic 3 em ONNX, 100% no aparelho).
import * as ort from '../../vendor/ort.wasm.min.mjs'
const base = new URL('../../', import.meta.url).href
ort.env.wasm.wasmPaths = base + 'vendor/'
ort.env.logLevel = 'error'
let S, idx, estilos, pronto

async function baixar(nome, soma) {
  const r = await fetch(base + 'modelos/' + nome); if (!r.ok) throw Error('Modelo de voz ausente: ' + nome)
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); soma(b.length); return b }
  const pedacos = []; let n = 0; const l = r.body.getReader()
  for (;;) { const { done, value } = await l.read(); if (done) break; pedacos.push(value); n += value.length; soma(value.length) }
  const b = new Uint8Array(n); let o = 0; for (const p of pedacos) { b.set(p, o); o += p.length } return b
}
async function preparar(fios) {
  ort.env.wasm.numThreads = self.crossOriginIsolated ? fios : 1
  let lido = 0; const total = 145287619, soma = n => { lido += n; postMessage({ progresso: Math.min(1, lido / total) }) }
  const abrir = async n => ort.InferenceSession.create(await baixar(n, soma), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
  const [ib, vb] = await Promise.all([baixar('unicode_indexer.bin', soma), baixar('voice.bin', soma)])
  idx = new Int32Array(ib.buffer)
  const dim = new BigInt64Array(vb.buffer, 0, 6).values(), [n1, a1, b1, n2, a2, b2] = [...dim].map(Number), f = new Float32Array(vb.buffer, 48)
  estilos = Array.from({ length: n1 }, (_, i) => ({ ttl: f.slice(i * a1 * b1, (i + 1) * a1 * b1), dp: f.slice(n1 * a1 * b1 + i * a2 * b2, n1 * a1 * b1 + (i + 1) * a2 * b2) }))
  S = { dp: await abrir('duration_predictor.int8.onnx'), te: await abrir('text_encoder.int8.onnx'), ve: await abrir('vector_estimator.int8.onnx'), vo: await abrir('vocoder.int8.onnx') }
}
function misturar(mix) {
  const t = Object.values(mix).reduce((a, b) => a + b, 0), ttl = new Float32Array(estilos[0].ttl.length), dp = new Float32Array(estilos[0].dp.length)
  for (const [i, p] of Object.entries(mix)) { const e = estilos[i], w = p / t; for (let k = 0; k < ttl.length; k++) ttl[k] += e.ttl[k] * w; for (let k = 0; k < dp.length; k++) dp[k] += e.dp[k] * w }
  return { ttl, dp }
}
export function codificar(texto) {
  const ids = []
  for (const c of ('<pt>' + texto.normalize('NFKD') + '</pt>')) { const i = idx[c.codePointAt(0)]; if (i !== undefined && i >= 0) ids.push(i) }
  return ids
}
function acaso(semente) { let a = semente >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
/** O modelo às vezes arrasta a fala (3 sílabas por segundo). Conversa de gente tem 5 a 6: aqui o andamento é acertado por sílabas. */
export const silabas = t => (t.match(/[aeiouáéíóúâêôãõàüy]+/giu) || []).length
const F = (d, s) => new ort.Tensor('float32', d, s)

async function falar({ texto, mix, ritmo, passos }) {
  const ids = codificar(texto), n = ids.length, st = misturar(mix)
  const ti = new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, n]), tm = F(new Float32Array(n).fill(1), [1, 1, n]), ttl = F(st.ttl, [1, 50, 256])
  const bruto = Object.values(await S.dp.run({ text_ids: ti, style_dp: F(st.dp, [1, 8, 16]), text_mask: tm }))[0].data[0]
  const natural = silabas(texto) / 5.6 + (texto.match(/[.,!?;:]+/g) || []).length * .24 + .65, dur = bruto / (ritmo * Math.min(Math.max(1, 1.5 / ritmo), Math.max(.92, bruto / natural)))
  const emb = Object.values(await S.te.run({ text_ids: ti, style_ttl: ttl, text_mask: tm }))[0]
  const am = Math.floor(dur * 44100), L = Math.max(1, Math.ceil(am / 3072)), x = new Float32Array(144 * L), lm = F(new Float32Array(L).fill(1), [1, 1, L])
  let sem = 17; for (const c of texto) sem = Math.imul(sem, 31) + c.charCodeAt(0) | 0
  const r = acaso(sem); for (let i = 0; i < x.length; i += 2) { const m = Math.sqrt(-2 * Math.log(1 - r())), a = 2 * Math.PI * r(); x[i] = m * Math.cos(a); if (i + 1 < x.length) x[i + 1] = m * Math.sin(a) }
  let lat = F(x, [1, 144, L])
  for (let p = 0; p < passos; p++) lat = Object.values(await S.ve.run({ noisy_latent: lat, text_emb: emb, style_ttl: ttl, latent_mask: lm, text_mask: tm, current_step: F(Float32Array.of(p), [1]), total_step: F(Float32Array.of(passos), [1]) }))[0]
  const w = Object.values(await S.vo.run({ latent: lat }))[0].data
  return new Float32Array(w.subarray(0, Math.min(am, w.length)))
}
let fila = Promise.resolve()
onmessage = ({ data }) => {
  fila = fila.then(async () => {
    try {
      pronto ||= preparar(data.fios || 1).catch(e => { pronto = null; throw e })
      await pronto
      if (data.aquecer) return postMessage({ id: data.id, ok: true })
      const t = performance.now(), a = await falar(data)
      postMessage({ id: data.id, audio: a, taxa: 44100, custo: (performance.now() - t) / 1000 / (a.length / 44100) }, [a.buffer])
    } catch (e) { postMessage({ id: data.id, erro: e.message || String(e) }) }
  })
}

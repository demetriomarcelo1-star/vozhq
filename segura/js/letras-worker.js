// VozHQ · Um núcleo a mais lendo linhas. Só entra onde o navegador não deixa um motor usar vários núcleos (app de Android).
import * as ort from '../../vendor/ort.wasm.min.mjs'
const base = new URL('../../', import.meta.url).href
ort.env.wasm.wasmPaths = base + 'vendor/'; ort.env.logLevel = 'error'; ort.env.wasm.numThreads = 1
let rec
onmessage = async ({ data: { id, modelo, t, W } }) => {
  try {
    if (modelo) { rec = ort.InferenceSession.create(new Uint8Array(modelo), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }); await rec; return postMessage({ id }) }
    const r = Object.values(await (await rec).run({ x: new ort.Tensor('float32', t, [1, 3, 48, W]) }))[0], dados = Float32Array.from(r.data)
    postMessage({ id, r: { dados, T: r.dims[1], C: r.dims[2] } }, [dados.buffer])
  } catch (e) { postMessage({ id, erro: e.message || String(e) }) }
}

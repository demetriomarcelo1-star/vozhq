// VozHQ · Leitura de página em segundo plano (PP-OCRv6 + análise de balões).
import * as ort from '../vendor/ort.wasm.min.mjs'
import { carregarPalavras, registrarNomes, postoDe } from './texto.js'
import { todosNomes, LUGARES } from './elenco.js'
import { comparar, lerPagina, prepararAlfabeto } from './visao.js'
const base = new URL('../', import.meta.url).href
ort.env.wasm.wasmPaths = base + 'vendor/'
ort.env.logLevel = 'error'
let motor
async function preparar(fios) {
  ort.env.wasm.numThreads = self.crossOriginIsolated ? fios : 1
  const pegar = async n => { const r = await fetch(base + 'modelos/' + n); if (!r.ok) throw Error('Modelo de leitura ausente: ' + n); return r }
  const abrir = async n => ort.InferenceSession.create(new Uint8Array(await (await pegar(n)).arrayBuffer()), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
  const det = await abrir('PP-OCRv6_det_small.onnx'), rec = await abrir('PP-OCRv6_rec_small.onnx'), alfabeto = prepararAlfabeto(await (await pegar('ocr_letras.txt')).text())
  try { carregarPalavras(await (await pegar('palavras.txt')).text()); registrarNomes([...todosNomes(), ...LUGARES]) } catch (e) { console.warn('Sem dicionário na leitura', e) }
  let rosto = null, galeria = null, perfis = null
  try { const v = new Float32Array(await (await pegar('galeria2.bin')).arrayBuffer()), g = await (await pegar('galeria2.json')).json(); rosto = await abrir('personagens.int8.onnx'); galeria = { v, ...g }; perfis = { v: new Float32Array(await (await pegar('perfis.bin')).arrayBuffer()), grupos: await (await pegar('perfis.json')).json() } } catch (e) { console.warn('Sem reconhecedor de personagens', e) }
  return {
    reconhecerRosto: rosto && (async (t, n) => comparar(Object.values(await rosto.run({ x: new ort.Tensor('float32', t, [n, 3, 224, 224]) }))[0].data, galeria, perfis)),
    alfabeto, posto: postoDe,
    async detectar(t, w, h) { return Object.values(await det.run({ x: new ort.Tensor('float32', t, [1, 3, h, w]) }))[0].data },
    async reconhecer(t, W) { const r = Object.values(await rec.run({ x: new ort.Tensor('float32', t, [1, 3, 48, W]) }))[0]; return { dados: r.data, T: r.dims[1], C: r.dims[2] } },
  }
}
let fila = Promise.resolve()
onmessage = ({ data }) => {
  fila = fila.then(async () => {
    try {
      motor ||= preparar(data.fios || 1).catch(e => { motor = null; throw e })
      const m = await motor
      if (data.aquecer) return postMessage({ id: data.id, ok: true })
      const img = { data: new Uint8ClampedArray(data.pixels), width: data.width, height: data.height }
      const r = await lerPagina(img, data.soTexto ? { ...m, reconhecerRosto: null } : m, { manga: data.manga, aviso: s => postMessage({ id: data.id, aviso: s }) })
      postMessage({ id: data.id, r })
    } catch (e) { postMessage({ id: data.id, erro: e.message || String(e) }) }
  })
}

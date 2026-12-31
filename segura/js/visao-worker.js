// VozHQ · Leitura de página em segundo plano (PP-OCRv6 + análise de balões).
import * as ort from '../../vendor/ort.wasm.min.mjs'
import { carregarPalavras, registrarNomes, postoDe } from './texto.js'
import { todosNomes, LUGARES } from './elenco.js'
import { comparar, lerPagina, prepararAlfabeto } from './visao.js'
const base = new URL('../../', import.meta.url).href
ort.env.wasm.wasmPaths = base + 'vendor/'
ort.env.logLevel = 'error'
let motor
async function ajudante(bytes) {
  const w = new Worker(new URL('./letras-worker.js', import.meta.url), { type: 'module' }), esp = new Map(); let k = 0
  const a = { fila: 0, pedir: m => new Promise((ok, no) => { a.fila++; const id = ++k; esp.set(id, [ok, no]); w.postMessage({ id, ...m }) }) }
  w.onmessage = ({ data: d }) => { const p = esp.get(d.id); esp.delete(d.id); a.fila--; d.erro ? p?.[1](Error(d.erro)) : p?.[0](d.r) }
  w.onerror = e => { for (const p of esp.values()) p[1](Error(e.message || 'Ajudante de leitura parou')); esp.clear(); a.fila = 0 }
  await a.pedir({ modelo: bytes }); return a
}
async function preparar(fios, maximo) {
  ort.env.wasm.numThreads = self.crossOriginIsolated ? fios : 1
  const pegar = async n => { const r = await fetch(base + 'modelos/' + n); if (!r.ok) throw Error('Modelo de leitura ausente: ' + n); return r }
  const abrir = async n => ort.InferenceSession.create(new Uint8Array(await (await pegar(n)).arrayBuffer()), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
  const det = await abrir('PP-OCRv6_det_small.onnx'), bytes = await (await pegar('PP-OCRv6_rec_small.onnx')).arrayBuffer(), pistas = self.crossOriginIsolated ? 1 : maximo || Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) >> 1, (navigator.deviceMemory || 8) >> 1))
  const equipe = pistas > 1 ? await Promise.all(Array.from({ length: pistas }, () => ajudante(bytes))).catch(e => { console.warn('um núcleo só', e); return null }) : null
  const rec = equipe ? null : await ort.InferenceSession.create(new Uint8Array(bytes), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' }), alfabeto = prepararAlfabeto(await (await pegar('ocr_letras.txt')).text())
  try { carregarPalavras(await (await pegar('palavras.txt')).text()); registrarNomes([...todosNomes(), ...LUGARES]) } catch (e) { console.warn('Sem dicionário na leitura', e) }
  // o reconhecedor de rostos é pesado: só carrega na primeira página em que há tempo para ele
  let deRosto; const rostos = () => deRosto ||= (async () => { const v = new Float32Array(await (await pegar('galeria2.bin')).arrayBuffer()), g = await (await pegar('galeria2.json')).json(), perfis = { v: new Float32Array(await (await pegar('perfis.bin')).arrayBuffer()), grupos: await (await pegar('perfis.json')).json() }; return { rosto: await abrir('personagens.int8.onnx'), galeria: { v, ...g }, perfis } })()
  return {
    pistas: equipe ? pistas : 1,
    async reconhecerRosto(t, n) { const { rosto, galeria, perfis } = await rostos(); return comparar(Object.values(await rosto.run({ x: new ort.Tensor('float32', t, [n, 3, 224, 224]) }))[0].data, galeria, perfis) },
    alfabeto, posto: postoDe,
    async detectar(t, w, h) { return Object.values(await det.run({ x: new ort.Tensor('float32', t, [1, 3, h, w]) }))[0].data },
    async reconhecer(t, W) { if (equipe) { const a = equipe.reduce((x, y) => y.fila < x.fila ? y : x); return a.pedir({ t, W }) } const r = Object.values(await rec.run({ x: new ort.Tensor('float32', t, [1, 3, 48, W]) }))[0]; return { dados: r.data, T: r.dims[1], C: r.dims[2] } },
  }
}
let fila = Promise.resolve()
onmessage = ({ data }) => {
  fila = fila.then(async () => {
    try {
      motor ||= preparar(data.fios || 1, data.pistas).catch(e => { motor = null; throw e })
      const m = await motor
      if (data.aquecer) return postMessage({ id: data.id, ok: true })
      const img = { data: new Uint8ClampedArray(data.pixels), width: data.width, height: data.height }
      const r = await lerPagina(img, data.soTexto ? { ...m, reconhecerRosto: null } : m, { manga: data.manga, leve: data.leve, prazo: data.prazo, aviso: s => postMessage({ id: data.id, aviso: s }) })
      postMessage({ id: data.id, r })
    } catch (e) { postMessage({ id: data.id, erro: e.message || String(e) }) }
  })
}

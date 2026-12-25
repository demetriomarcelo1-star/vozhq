// VozHQ · Mesa de som: transforma a voz neural em atuação (altura, força, sala, efeitos, trilha).
import { dublador } from './elenco.js'
import { interpretar } from './diretor.js'
import { paraFala, respirar } from './texto.js'

const nativo = window.VozNativa
let ctx, mestre, entrada, sala, salaGrande, trilhaGanho, trilha
export const estado = { vozPronta: false, progresso: 0, custo: 0 }
const ouvintes = new Set(); export const aoMudar = f => ouvintes.add(f)
const avisar = () => ouvintes.forEach(f => f(estado))

export function ligar() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx }
  ctx = new AudioContext({ latencyHint: 'playback' })
  mestre = ctx.createDynamicsCompressor(); mestre.threshold.value = -14; mestre.ratio.value = 3.2; mestre.attack.value = .004; mestre.release.value = .16
  mestre.connect(ctx.destination)
  entrada = ctx.createGain(); entrada.connect(mestre)
  const impulso = (s, d) => { const b = ctx.createBuffer(2, ctx.sampleRate * s, ctx.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** d } const n = ctx.createConvolver(); n.buffer = b; n.connect(mestre); return n }
  sala = impulso(.9, 3.2); salaGrande = impulso(2.6, 2.4)
  trilhaGanho = ctx.createGain(); trilhaGanho.gain.value = 0; trilhaGanho.connect(mestre)
  ctx.resume().catch(() => {})
  return ctx
}

// ───── geração ─────
let w, seq = 0; const espera = new Map()
function worker() {
  if (w) return w
  w = new Worker(new URL('./voz-worker.js', import.meta.url), { type: 'module' })
  w.onmessage = ({ data: d }) => {
    if (d.progresso !== undefined) { estado.progresso = d.progresso; return avisar() }
    const p = espera.get(d.id); espera.delete(d.id); if (!p) return
    if (d.erro) { if (p[2] && p[3] < 2) { espera.set(d.id, p); return religar(d.erro) } return p[1](Error(d.erro)) }
    if (!estado.vozPronta) { estado.vozPronta = true; estado.progresso = 1; estado.falha = ''; avisar() }
    if (d.custo) estado.custo = estado.custo ? estado.custo * .7 + d.custo * .3 : d.custo
    p[0](d)
  }
  const este = w
  w.onerror = e => { e.preventDefault?.(); if (w === este) religar(e.message || 'o arquivo da voz não abriu') }
  return w
}
let fios = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1))
const pedir = m => new Promise((ok, no) => { const id = ++seq; espera.set(id, [ok, no, m, 0]); mandar(id, m) })
function mandar(id, m) { try { worker().postMessage({ ...m, id, fios }) } catch (e) { religar(e.message) } }
/** Se o motor cair, sobe outro mais leve e refaz os pedidos que ficaram no meio. */
function religar(motivo) {
  console.warn('voz', motivo); w?.terminate(); w = null; estado.vozPronta = false; estado.falha = motivo; estado.quedas = (estado.quedas || 0) + 1; fios = Math.max(1, fios >> 1)
  const p = [...espera]; espera.clear()
  setTimeout(() => { for (const [id, x] of p) { if (!x[2] || ++x[3] > 2) x[1](Error('Falha no motor de voz: ' + motivo)); else { espera.set(id, x); mandar(id, x[2]) } } }, 700)
}
window.vozNativaPronta = (id, erro) => { const p = espera.get(id); espera.delete(id); if (p) erro ? p[1](Error(erro)) : p[0]() }
async function pedirNativo(m) {
  const id = ++seq
  await new Promise((ok, no) => { espera.set(id, [ok, no]); nativo.falar(id, JSON.stringify(m)) })
  const b = await (await fetch('/voz/' + id)).arrayBuffer(); estado.vozPronta = true
  return { audio: new Float32Array(b), taxa: 44100 }
}
export const aquecer = () => nativo ? Promise.resolve(nativo.aquecer()) : pedir({ aquecer: true })

const cache = new Map()
/** Gera (ou reaproveita) o áudio de um trecho. */
function gravar(texto, voz, ritmoGerado, passos, canto = 1, silencio = 400) {
  const k = [texto, voz.id, JSON.stringify(voz.mix), ritmoGerado.toFixed(2), passos, canto.toFixed(2), silencio].join('|')
  if (cache.has(k)) { const v = cache.get(k); cache.delete(k); cache.set(k, v); return v }
  const m = { texto, mix: voz.mix, ritmo: ritmoGerado, passos }
  const p = (nativo ? pedirNativo(m) : pedir(m)).then(r => ({ ...r, audio: entonar(aparar(encurtar(r.audio, r.taxa, silencio)), r.taxa, canto) }))
  p.catch(() => cache.delete(k)); cache.set(k, p); if (cache.size > 60) cache.delete(cache.keys().next().value)
  return p
}
/** Encurta os silêncios de dentro da fala: ninguém trava dois segundos no meio da frase. */
export function encurtar(a, taxa, max) {
  const h = taxa / 100 | 0, lim = Math.round(max / 10), n = a.length / h | 0; let pico = 0; for (let i = 0; i < a.length; i += 5) pico = Math.max(pico, Math.abs(a[i]))
  const quieto = i => { let s = 0; for (let k = i * h; k < (i + 1) * h; k += 3) s += a[k] * a[k]; return Math.sqrt(s / (h / 3)) < pico * .014 }
  const fica = []; let ini = 0
  for (let i = 0; i <= n; i++) if (i === n || !quieto(i)) { const c = i - ini; if (c > lim && ini > 0 && i < n) { const m = lim >> 1; fica.push([ini + m, i - (lim - m)]) } ini = i + 1 }
  if (!fica.length) return a
  const out = new Float32Array(a.length - fica.reduce((s, [x, y]) => s + (y - x) * h, 0)); let o = 0, p = 0
  for (const [x, y] of [...fica, [n + 9, 0]]) { const f = Math.min(a.length, x * h); out.set(a.subarray(p, f), o); if (o) for (let k = 0; k < 200 && o - k > 0 && o + k < out.length; k++) { out[o + k] *= k / 200; out[o - k - 1] *= k / 200 } o += f - p; p = y * h }
  return out
}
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
/** Abre (ou fecha) a entonação: o que sobe sobe mais, o que desce desce mais, e a força acompanha. */
export function entonar(a, taxa, canto) {
  if (Math.abs(canto - 1) < .04 || a.length < taxa * .25) return a
  const m = melodia(a, taxa), v = [...m].filter(x => x).sort((p, q) => p - q); if (v.length < 12) return a
  const med = v[v.length >> 1], n = m.length, s = new Float32Array(n); let ult = 0, vista = false
  for (let i = 0; i < n; i++) { const d = m[i] ? 12 * Math.log2(m[i] / med) : 99; if (Math.abs(d) < 9) { if (!vista) { s.fill(d, 0, i); vista = true } ult = d } s[i] = ult }
  const liso = (y, r) => y.map((_, i) => { let t = 0, c = 0; for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) { t += y[k]; c++ } return t / c })
  const c = liso(liso(s, 4), 4).map(d => Math.max(-3.2, Math.min(3.6, d * (canto - 1)))), h = taxa / 100, em = i => { const p = Math.min(n - 1.001, i / h), k = p | 0; return c[k] + (c[k + 1] - c[k]) * (p - k) }
  const out = new Float32Array(a.length * 1.5 | 0); let p = 0, o = 0, vel = 1, g = 1
  while (p < a.length - 3 && o < out.length) {
    if (!(o & 63)) { const d = em(p); vel = 2 ** (d / 12); g = 10 ** (d * .9 / 20) }
    const i = p | 0, f = p - i, y0 = a[i - 1] || 0, y1 = a[i], y2 = a[i + 1], y3 = a[i + 2]
    out[o++] = g * (y1 + .5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)))); p += vel
  }
  return out.slice(0, o)
}
function aparar(a) { // tira silêncio das pontas e normaliza o volume percebido
  let i = 0, j = a.length - 1; while (i < j && Math.abs(a[i]) < .008) i++; while (j > i && Math.abs(a[j]) < .008) j--
  a = a.slice(Math.max(0, i - 900), Math.min(a.length, j + 2600))
  let s = 0, n = 0; for (let k = 0; k < a.length; k += 3) if (Math.abs(a[k]) > .02) { s += a[k] * a[k]; n++ }
  const g = Math.min(4, .13 / Math.sqrt(s / Math.max(1, n) + 1e-9)); for (let k = 0; k < a.length; k++) a[k] *= g
  const f = Math.min(400, a.length >> 2); for (let k = 0; k < f; k++) { a[k] *= k / f; a[a.length - 1 - k] *= k / f }
  return a
}

export function preparar(fala, elenco, op) {
  const voz = { ...dublador(elenco.voz), ...(elenco.ajuste || {}) }
  voz.tom = (dublador(elenco.voz).tom) * (elenco.tom || 1); voz.ritmo = dublador(elenco.voz).ritmo * (elenco.ritmo || 1)
  if (elenco.efeito !== undefined && elenco.efeito !== null) voz.efeito = elenco.efeito
  const r = interpretar(fala, voz, op), partes = respirar(paraFala(fala.texto))
  // A altura muda na reprodução; o ritmo é compensado na geração para a fala não encolher.
  return { receita: r, voz, partes, gravar: i => gravar(partes[i], voz, r.ritmo / r.tom, op.passos > 6 ? op.passos : estado.custo > .95 ? 4 : 5, r.canto, r.silencio) }
}

// ───── reprodução ─────
let tocando = null
export function parar() { if (tocando) { tocando.parado = true; tocando.fontes.forEach(s => { try { s.stop() } catch {} }); tocando.fim?.(); tocando = null } }

function curva(g) { const c = new Float32Array(1024), k = 1 + g * 9; for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k) } return c }
const filtro = (t, f, g = 0, q = .8) => { const n = ctx.createBiquadFilter(); n.type = t; n.frequency.value = f; n.gain.value = g; n.Q.value = q; return n }

/** Monta a cadeia de efeitos do personagem e devolve as fontes tocando. */
function montar(buf, r, pan) {
  const fontes = [], fora = ctx.createGain(); fora.gain.value = r.volume * .95
  const fonte = (tom, ganho, destino) => { const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = tom; const g = ctx.createGain(); g.gain.value = ganho; s.connect(g); g.connect(destino); fontes.push(s); return s }
  let no = ctx.createGain(); const cab = no, por = n => { no.connect(n); no = n }
  const principal = fonte(r.tom, 1, cab)
  if (r.tremor) { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 6.2; g.gain.value = r.tremor; l.connect(g); g.connect(principal.playbackRate); l.start(); fontes.push(l) }
  let salaExtra = r.sala, grande = false
  switch (r.efeito) {
    case 'monstro': fora.gain.value *= .42; fonte(r.tom * .985, .45, cab); por(filtro('lowshelf', 190, 7)); por(filtro('highshelf', 5200, -3)); r.gas = Math.max(r.gas, .3); break
    case 'titan': fora.gain.value *= .58; por(filtro('lowshelf', 210, 7)); por(filtro('peaking', 2600, 2.5)); r.gas = Math.max(r.gas, .16); salaExtra += .08; grande = true; break
    case 'velho': { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 5.4; g.gain.value = .016; l.connect(g); g.connect(principal.playbackRate); l.start(); fontes.push(l); por(filtro('lowshelf', 200, -3)); por(filtro('peaking', 3000, 3)); break }
    case 'bruto': fora.gain.value *= .62; por(filtro('lowshelf', 230, 5)); por(filtro('highshelf', 5600, -3)); r.gas = Math.max(r.gas, .18); break
    case 'rocha': { fora.gain.value *= .55; const m = ctx.createGain(); m.gain.value = .78; for (const [hz, q] of [[31, .16], [47, .1]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz; g.gain.value = q; o.connect(g); g.connect(m.gain); o.start(); fontes.push(o) } por(m); por(filtro('lowshelf', 200, 7)); por(filtro('highshelf', 5000, -4)); r.gas = Math.max(r.gas, .3); break }
    case 'abismo': fonte(r.tom * .97, .55, cab); por(filtro('lowshelf', 170, 6)); salaExtra += .28; grande = true; break
    case 'divino': por(filtro('lowshelf', 180, 3)); salaExtra += .12; grande = true; break
    case 'armadura': { por(filtro('highpass', 260)); por(filtro('peaking', 2100, 7, .9)); por(filtro('lowpass', 6200)); const d = ctx.createDelay(.05), g = ctx.createGain(); d.delayTime.value = .011; g.gain.value = .42; no.connect(d); d.connect(g); g.connect(fora); r.gas = Math.max(r.gas, .12); break }
    case 'robo': { const m = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain(); m.gain.value = .55; o.type = 'square'; o.frequency.value = 58; og.gain.value = .45; o.connect(og); og.connect(m.gain); o.start(); fontes.push(o); por(m); por(filtro('peaking', 1500, 5)); break }
    case 'radio': por(filtro('highpass', 480)); por(filtro('lowpass', 3100)); por(filtro('peaking', 1700, 6)); r.gas = Math.max(r.gas, .25); break
  }
  if (r.filtro === 'pensamento') { por(filtro('lowpass', 3600)); por(filtro('highpass', 160)) }
  if (r.filtro === 'sussurro') { por(filtro('highpass', 420)); por(filtro('highshelf', 3800, 7)) }
  if (r.gas > .05) { const s = ctx.createWaveShaper(); s.curve = curva(r.gas); s.oversample = '2x'; por(s) }
  no.connect(fora)
  const p = ctx.createStereoPanner(); p.pan.value = pan; fora.connect(p); p.connect(entrada)
  if (salaExtra > .02) { const g = ctx.createGain(); g.gain.value = salaExtra * .55; p.connect(g); g.connect(grande ? salaGrande : sala) }
  return { fontes, principal }
}

/** Curva de tempo "só fala": ignora silêncios para o marca-texto não correr nas pausas. */
function mapaVoz(a) {
  const p = 1024, n = Math.ceil(a.length / p), c = new Float32Array(n + 1)
  for (let i = 0; i < n; i++) { let s = 0; for (let k = i * p; k < Math.min(a.length, (i + 1) * p); k += 4) s += Math.abs(a[k]); c[i + 1] = c[i] + (s / 256 > .012 ? 1 : .04) }
  const t = c[n] || 1; return x => { const f = Math.min(n - .001, Math.max(0, x) * n), i = f | 0; return (c[i] + (c[i + 1] - c[i]) * (f - i)) / t }
}

/** Interpreta uma fala inteira. aoPalavra(i) marca a palavra exibida em curso. */
export async function dublar(prep, fala, { pan = 0, aoPalavra = () => {}, aoComecar = () => {}, aoNivel = () => {} } = {}) {
  ligar(); parar()
  const eu = tocando = { fontes: [], parado: false }
  const palavras = fala.texto.split(/\s+/).filter(Boolean), peso = palavras.map(p => Math.max(1.4, paraFala(p).replace(/[^\p{L}]/gu, '').length + .8)), total = peso.reduce((a, b) => a + b, 0)
  const acum = []; let s = 0; for (const p of peso) { acum.push(s / total); s += p }
  const tam = prep.partes.map(p => p.length), soma = tam.reduce((a, b) => a + b, 0); let antes = 0
  for (let i = 0; i < prep.partes.length; i++) {
    const g = await prep.gravar(i); if (eu.parado) return false
    if (prep.partes[i + 1]) prep.gravar(i + 1).catch(() => {})
    const buf = ctx.createBuffer(1, g.audio.length, g.taxa); buf.copyToChannel(g.audio, 0)
    const { fontes, principal } = montar(buf, { ...prep.receita }, pan); eu.fontes = fontes
    const mapa = mapaVoz(g.audio), ini = ctx.currentTime + .02, dur = buf.duration / prep.receita.tom, a0 = antes / soma, a1 = (antes + tam[i]) / soma
    if (!i) aoComecar()
    if (trilha) trilhaGanho.gain.setTargetAtTime(trilha.nivel * .55, ctx.currentTime, .3)
    await new Promise(fim => {
      eu.fim = fim; principal.onended = fim; fontes.forEach(f => { if (f.buffer) f.start(ini) })
      let ult = -1
      const passo = () => {
        if (eu.parado || tocando !== eu) return
        const x = (ctx.currentTime - ini) / dur; if (x >= 1) return
        const q = a0 + mapa(x) * (a1 - a0) + .004; let k = 0; while (k + 1 < acum.length && acum[k + 1] <= q) k++
        if (k !== ult) { ult = k; aoPalavra(k) }
        const pos = Math.max(0, x) * g.audio.length | 0; let e = 0; for (let j = pos; j < Math.min(g.audio.length, pos + 700); j += 7) e += Math.abs(g.audio[j]); aoNivel(Math.min(1, e / 100 * 5))
        requestAnimationFrame(passo)
      }
      passo()
    })
    fontes.forEach(f => { try { f.stop() } catch {} })
    if (eu.parado) return false
    antes += tam[i]
  }
  aoNivel(0)
  if (trilha) trilhaGanho.gain.setTargetAtTime(trilha.nivel, ctx.currentTime, .5)
  if (tocando === eu) tocando = null
  return true
}

// ───── trilha procedural (opcional) ─────
const CLIMAS = {
  calmo: [[0, 4, 7, 11], 196, 900], heroico: [[0, 7, 12, 16], 130.8, 1300], tenso: [[0, 1, 7, 13], 98, 480], sombrio: [[0, 3, 7, 10], 82.4, 420], triste: [[0, 3, 7, 14], 146.8, 620], magico: [[0, 5, 9, 14], 174.6, 1500],
}
export const climaDe = e => ({ Raiva: 'tenso', Grito: 'tenso', Medo: 'tenso', Urgência: 'tenso', Dor: 'tenso', Ameaça: 'sombrio', Suspense: 'sombrio', Pensamento: 'sombrio', Tristeza: 'triste', Cansaço: 'triste', Solene: 'heroico', Determinação: 'heroico', Entusiasmo: 'heroico', Surpresa: 'magico' })[e] || 'calmo'
export function tocarTrilha(clima, nivel) {
  if (!ctx) return
  if (!clima || !nivel) { if (trilha) { trilhaGanho.gain.setTargetAtTime(0, ctx.currentTime, .4); const t = trilha; trilha = null; setTimeout(() => t.nos.forEach(n => { try { n.stop() } catch {} }), 1800) } return }
  if (trilha?.clima === clima) { trilha.nivel = nivel; return }
  const velho = trilha, [notas, raiz, corte] = CLIMAS[clima], nos = [], g = ctx.createGain(), f = filtro('lowpass', corte, 0, .6)
  g.gain.value = 0; g.gain.linearRampToValueAtTime(1, ctx.currentTime + 3); f.connect(g); g.connect(trilhaGanho); g.connect(salaGrande)
  notas.forEach((n, i) => [-.12, .1].forEach(d => { const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = raiz * 2 ** ((n + d) / 12); a.gain.value = i ? .1 : .055; l.frequency.value = .05 + i * .023 + d * .1; lg.gain.value = .05; l.connect(lg); lg.connect(a.gain); o.connect(a); a.connect(f); o.start(); l.start(); nos.push(o, l) }))
  trilha = { clima, nivel, nos, g }; trilhaGanho.gain.setTargetAtTime(nivel, ctx.currentTime, .8)
  if (velho) { velho.g.gain.setTargetAtTime(0, ctx.currentTime, 1); setTimeout(() => velho.nos.forEach(n => { try { n.stop() } catch {} }), 5000) }
}
/** Junta os trechos já interpretados num WAV (usado em "Salvar áudio"). */
export async function exportarWav(itens, aoAndar = () => {}) {
  const sons = []
  for (const [i, { prep, pan }] of itens.entries()) { for (let k = 0; k < prep.partes.length; k++) sons.push({ g: await prep.gravar(k), r: prep.receita, pan, pausa: k === prep.partes.length - 1 ? prep.receita.pausa / 1000 : .12 }); aoAndar((i + 1) / itens.length) }
  const dur = sons.reduce((s, x) => s + x.g.audio.length / x.g.taxa / x.r.tom + x.pausa, .5), of = new OfflineAudioContext(1, Math.ceil(dur * 44100), 44100)
  const ao = ctx, m = mestre, e = entrada, s1 = sala, s2 = salaGrande
  const cont = of.createDynamicsCompressor(); cont.connect(of.destination)
  const cv = (s, d) => { const b = of.createBuffer(1, 44100 * s, 44100), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** d; const n = of.createConvolver(); n.buffer = b; n.connect(cont); return n }
  let t = .1
  try {
    ctx = of; mestre = cont; entrada = cont; sala = cv(.9, 3.2); salaGrande = cv(2.6, 2.4)
    for (const x of sons) { const b = of.createBuffer(1, x.g.audio.length, x.g.taxa); b.copyToChannel(x.g.audio, 0); const { fontes } = montar(b, { ...x.r }, x.pan); fontes.forEach(f => { if (f.buffer) f.start(t) }); t += b.duration / x.r.tom + x.pausa }
  } finally { ctx = ao; mestre = m; entrada = e; sala = s1; salaGrande = s2 }
  const a = (await of.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + a.length * 2)), tx = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  tx(0, 'RIFF'); v.setUint32(4, 36 + a.length * 2, true); tx(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); tx(36, 'data'); v.setUint32(40, a.length * 2, true)
  for (let i = 0; i < a.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, a[i])) * 32000, true)
  return new Blob([v], { type: 'audio/wav' })
}

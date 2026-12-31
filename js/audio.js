// VozHQ · Mesa de som: transforma a voz neural em atuação (altura, força, sala, efeitos, trilha).
import { dublador } from './elenco.js'
import { interpretar } from './diretor.js'
import { paraFala, respirar } from './texto.js'
import { acabar } from './som.js'
import { acesa } from './acesa.js'
import { TONS, generoDe, tomDoVersiculo } from './biblia.js'
export { pausar, melodia, mudarAltura, entonar } from './som.js'

const nativo = window.VozNativa
let nivelVolume = 1, saida
/** Volume geral do app: 0 a 1,5. Vale na hora, até no meio da fala. */
export function volume(v) { nivelVolume = v; if (saida) saida.gain.setTargetAtTime(v, ctx.currentTime, .03) }
let ctx, mestre, entrada, sala, salaGrande, trilhaGanho, trilha
export const estado = { vozPronta: false, progresso: 0, custo: +localStorage.getItem('vozhq.custovoz') || 0 }
let guardado = 0; const anotarCusto = () => { if (Date.now() - guardado > 20000) { guardado = Date.now(); localStorage.setItem('vozhq.custovoz', estado.custo.toFixed(2)) } }
const ouvintes = new Set(); export const aoMudar = f => ouvintes.add(f)
const avisar = () => ouvintes.forEach(f => f(estado))

export function ligar() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx }
  ctx = new AudioContext({ latencyHint: 'playback' })
  mestre = ctx.createDynamicsCompressor(); mestre.threshold.value = -14; mestre.ratio.value = 3.2; mestre.attack.value = .004; mestre.release.value = .16
  saida = ctx.createGain(); saida.gain.value = nivelVolume; const teto = ctx.createDynamicsCompressor(); teto.threshold.value = -2; teto.knee.value = 0; teto.ratio.value = 20; teto.attack.value = .001; teto.release.value = .08 // acima de 100% não estoura
  mestre.connect(saida); saida.connect(teto); teto.connect(ctx.destination)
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
    const p = espera.get(d.id); espera.delete(d.id); if (d.id === ocupado && !(d.erro && p?.[2] && p[3] < 2)) { ocupado = 0; queueMicrotask(andar) } if (!p) return
    if (d.erro) { if (p[2] && p[3] < 2) { espera.set(d.id, p); return religar(d.erro) } return p[1](Error(d.erro)) }
    if (!estado.vozPronta) { estado.vozPronta = true; estado.progresso = 1; estado.falha = ''; avisar() }
    if (d.custo) { estado.custo = estado.custo ? estado.custo * .7 + d.custo * .3 : d.custo; anotarCusto() }
    p[0](d)
  }
  const este = w
  w.onerror = e => { e.preventDefault?.(); if (w === este) religar(e.message || 'o arquivo da voz não abriu') }
  return w
}
let fios = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1))
// Uma gravação por vez, e sempre a mais urgente: 0 = está sendo esperada agora, 1 = continuação desta fala, 2 em diante = falas seguintes.
const fila = []; let ocupado = 0
function andar() { if (ocupado || !fila.length) return; let k = 0; fila.forEach((x, i) => { if (x.pr < fila[k].pr) k = i }); const [x] = fila.splice(k, 1); ocupado = x.id; mandar(x.id, x.m) }
const pedir = (m, pr = 0) => { const id = ++seq, p = new Promise((ok, no) => { espera.set(id, [ok, no, m, 0]); fila.push({ id, m, pr }) }); p.pedido = id; andar(); return p }
/** O que foi pedido antes de pular ou trocar de fala vai para o fim da fila. */
export const esfriar = () => { for (const x of fila) if (x.pr >= 0 && x.pr < 9) x.pr = 9 }
const apressar = (id, pr) => { const x = fila.find(x => x.id === id); if (x && pr < x.pr) x.pr = pr }
function mandar(id, m) { if (nativo) { saiu.set(id, performance.now()); setTimeout(() => { if (espera.has(id)) window.vozNativaPronta(id, 'A voz demorou demais para responder') }, estado.vozPronta ? 90000 : 180000); return nativo.falar(id, JSON.stringify(m)) } try { worker().postMessage({ ...m, id, fios }) } catch (e) { religar(e.message) } }
/** Se o motor cair, sobe outro mais leve e refaz os pedidos que ficaram no meio. */
function religar(motivo) {
  console.warn('voz', motivo); w?.terminate(); w = null; estado.vozPronta = false; estado.falha = motivo; estado.quedas = (estado.quedas || 0) + 1; fios = Math.max(1, fios >> 1)
  const id = ocupado; ocupado = -1
  setTimeout(() => { ocupado = 0; const x = espera.get(id); if (x) { if (!x[2] || ++x[3] > 2) { espera.delete(id); x[1](Error('Falha no motor de voz: ' + motivo)) } else fila.push({ id, m: x[2], pr: -1 }) } andar() }, 700)
}
// Android: a voz roda fora da página, mas entra na mesma fila de urgência
const saiu = new Map()
window.vozNativaPronta = async (id, erro) => {
  const p = espera.get(id), t0 = saiu.get(id); saiu.delete(id); espera.delete(id); if (id === ocupado) { ocupado = 0; queueMicrotask(andar) } if (!p) return
  if (erro) return p[1](Error(erro))
  try {
    const audio = new Float32Array(await (await fetch('/voz/' + id)).arrayBuffer()), taxa = 44100, custo = (performance.now() - t0) / 1000 / Math.max(.3, audio.length / taxa)
    estado.custo = estado.custo ? estado.custo * .7 + custo * .3 : custo; anotarCusto(); estado.vozPronta = true; p[0]({ audio, taxa })
  } catch (e) { p[1](e) }
}
export const aquecer = () => nativo ? Promise.resolve(nativo.aquecer()) : pedir({ aquecer: true })

// O acabamento roda ao lado; se o ajudante falhar ou sumir, a conta é feita aqui mesmo.
let sw, sseq = 0; const sesp = new Map(), semAjuda = () => { sw?.terminate?.(); sw = null; for (const f of [...sesp.values()]) f() }
function acabamento(a, r) {
  if (sw === undefined) try { sw = new Worker(new URL('./som-worker.js', import.meta.url), { type: 'module' }); sw.onmessage = ({ data: d }) => sesp.get(d.id)?.(d.s); sw.onerror = e => { e.preventDefault?.(); semAjuda() } } catch { sw = null }
  if (!sw) return acabar(a, ...r)
  return new Promise((ok, no) => { const id = ++sseq, t = setTimeout(semAjuda, 20000); sesp.set(id, s => { clearTimeout(t); sesp.delete(id); try { ok(s || acabar(a, ...r)) } catch (e) { no(e) } }); sw.postMessage({ id, a, r }) })
}
const cache = new Map()
/** Gera (ou reaproveita) o áudio de um trecho. */
function gravar(texto, voz, ritmoGerado, passos, canto = 1, silencio = 400, desvio = 1, pr = 0) {
  const k = [texto, voz.id, JSON.stringify(voz.mix), ritmoGerado.toFixed(2), canto.toFixed(2), voz.estica || 1, silencio, desvio.toFixed(3)].join('|')
  if (cache.has(k)) { const v = cache.get(k); cache.delete(k); cache.set(k, v); apressar(v.pedido, pr); return v } // o mesmo trecho nunca é gravado duas vezes, mesmo que o capricho mude no caminho
  const m = { texto, mix: voz.mix, ritmo: ritmoGerado, passos }
  const cru = pedir(m, pr), p = cru.then(async r => ({ ...r, audio: await acabamento(r.audio, [r.taxa, texto, silencio, canto, voz.altura, desvio, voz.estica]) }))
  p.pedido = cru.pedido; p.catch(() => cache.delete(k)); cache.set(k, p); if (cache.size > 60) cache.delete(cache.keys().next().value)
  return p
}
/** Fala crua, sem atuação: serve para medir a altura natural da voz (testes/ancora.cjs). */
export const gravarNeutro = (texto, voz) => pedir({ texto, mix: voz.mix, ritmo: voz.ritmo, passos: 5 })

/** Silêncio entre dois pedaços da mesma fala, descontadas as pontas (80 ms) que cada gravação já traz. */
const folga = (p, i) => Math.max(0, p.receita.silencio * (/[.!?…]["”’)]*$/.test(p.partes[i]) ? 1 : .4) - 80)
/** Helena sozinha escorrega para o sotaque de Portugal em títulos curtos (“Os partidos de direita”). Só na leitura de livro e documento, metade de uma voz mais firme resolve. */
const NARRADORA = { 2: .5, 3: .5 }
export function preparar(fala, elenco, op) {
  const voz = { ...dublador(elenco.voz), ...(elenco.ajuste || {}) }
  voz.tom = (dublador(elenco.voz).tom) * (elenco.tom || 1); voz.ritmo = dublador(elenco.voz).ritmo * (elenco.ritmo || 1)
  if (elenco.efeito !== undefined && elenco.efeito !== null) voz.efeito = elenco.efeito
  if (['livro', 'doc', 'biblia'].includes(op.leitura) && voz.id === 'helena') voz.mix = NARRADORA
  const r = interpretar(fala, voz, op); if (op.leitura === 'livro' || op.leitura === 'doc') { r.silencio = Math.round(220 / Math.max(.8, op.ritmo || 1)); r.pausa = Math.round(260 / Math.max(.8, op.ritmo || 1)) } // leitura corrida: respira no ponto e segue
  if (op.leitura === 'biblia') { const g = generoDe(fala.genero), e = TONS[tomDoVersiculo(fala.texto, fala.genero)], k = Math.max(.8, op.ritmo || 1) * voz.ritmo; r.ritmo *= g.ritmo / e.calma; r.canto = Math.min(2.1, r.canto * g.canto * e.canto); r.volume *= e.vol; r.sala = Math.max(r.sala, e.sala); r.desvio = e.desvio; r.silencio = Math.round(g.ponto / k); r.pausa = Math.round((/[,\p{L}]$/u.test(fala.texto) && fala.genero !== 'titulo' ? g.ponto * .5 : g.verso) / k * e.pausa) } // versículo que continua no seguinte quase não para
  const partes = respirar(paraFala(fala.texto, op.leitura), 210, estado.custo > .8)
  // A altura muda na reprodução; o ritmo é compensado na geração para a fala não encolher.
  return { receita: r, voz, partes, leitura: op.leitura, gravar: (i, pr) => gravar(partes[i], voz, r.ritmo / r.tom, op.passos > 6 ? op.passos : op.capricho && estado.custo && estado.custo < .3 ? 8 : estado.custo > .95 ? 4 : 5, r.canto, Math.round(r.silencio * r.tom), r.desvio, pr) }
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
  const gasBase = { monstro: .3, titan: .16, bruto: .18, rocha: .3, armadura: .12, radio: .25 }[r.efeito] || 0; r.gasEmocao = Math.max(0, r.gas - gasBase) // a rouquidão da emoção não pode deixar a voz mais alta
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
    case 'profundo': por(filtro('lowshelf', 210, 3)); por(filtro('peaking', 2900, 2)); break // corpo no grave e brilho nas consoantes
    case 'divino': por(filtro('lowshelf', 180, 3)); salaExtra += .12; grande = true; break
    case 'armadura': { por(filtro('highpass', 260)); por(filtro('peaking', 2100, 7, .9)); por(filtro('lowpass', 6200)); const d = ctx.createDelay(.05), g = ctx.createGain(); d.delayTime.value = .011; g.gain.value = .42; no.connect(d); d.connect(g); g.connect(fora); r.gas = Math.max(r.gas, .12); break }
    case 'robo': { const m = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain(); m.gain.value = .55; o.type = 'square'; o.frequency.value = 58; og.gain.value = .45; o.connect(og); og.connect(m.gain); o.start(); fontes.push(o); por(m); por(filtro('peaking', 1500, 5)); break }
    case 'radio': por(filtro('highpass', 480)); por(filtro('lowpass', 3100)); por(filtro('peaking', 1700, 6)); r.gas = Math.max(r.gas, .25); break
  }
  if (r.filtro === 'sussurro') { por(filtro('highshelf', 3800, 4)) }
  if (r.gas > .05) { const s = ctx.createWaveShaper(); s.curve = curva(r.gas); s.oversample = '2x'; por(s); if (r.gasEmocao) { const g = ctx.createGain(); g.gain.value = (Math.tanh(.2 * (1 + (r.gas - r.gasEmocao) * 9)) / Math.tanh(1 + (r.gas - r.gasEmocao) * 9)) / (Math.tanh(.2 * (1 + r.gas * 9)) / Math.tanh(1 + r.gas * 9)); por(g) } }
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
export async function dublar(prep, fala, op) { const eu = 'voz' + ++vozes; acesa(eu, true); try { return await dublarJa(prep, fala, op) } finally { acesa(eu, false) } }
let vozes = 0
async function dublarJa(prep, fala, { pan = 0, aoPalavra = () => {}, aoComecar = () => {}, aoNivel = () => {} } = {}) {
  ligar(); parar()
  const eu = tocando = { fontes: [], parado: false }
  const palavras = fala.texto.split(/\s+/).filter(Boolean), peso = palavras.map(p => Math.max(1.4, paraFala(p, prep.leitura).replace(/[^\p{L}]/gu, '').length + .8)), total = peso.reduce((a, b) => a + b, 0)
  const acum = []; let s = 0; for (const p of peso) { acum.push(s / total); s += p }
  const tam = prep.partes.map(p => p.length), soma = tam.reduce((a, b) => a + b, 0); let antes = 0
  for (let i = 0; i < prep.partes.length; i++) {
    const g = await prep.gravar(i); if (eu.parado) return false
    for (const k of [i + 1, i + 2]) if (prep.partes[k]) prep.gravar(k, 1).catch(() => {})
    const buf = ctx.createBuffer(1, g.audio.length, g.taxa); buf.copyToChannel(g.audio, 0)
    const { fontes, principal } = montar(buf, { ...prep.receita }, pan); eu.fontes = fontes
    const mapa = mapaVoz(g.audio), ini = ctx.currentTime + .02, dur = buf.duration / prep.receita.tom, a0 = antes / soma, a1 = (antes + tam[i]) / soma
    if (!i) aoComecar()
    if (trilha) trilhaGanho.gain.setTargetAtTime(trilha.nivel * .55, ctx.currentTime, .3)
    let vigia; await new Promise((fim, erro) => {
      eu.fim = fim; principal.onended = fim
      // Se o aparelho cortar o som no meio (ligação, tela, outro app), religa; se não voltar, avisa em vez de ficar parado.
      let antesT = -1, preso = 0; vigia = setInterval(() => { const t = ctx.currentTime; if (t > ini + dur + 1.5) return fim(); if (document.hidden) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); antesT = -1; return } if (t !== antesT) { antesT = t; preso = 0; return } if (++preso === 2 || preso === 5) ctx.resume().catch(() => {}); if (preso > 9) erro(Error('O som do aparelho parou')) }, 1000)
      fontes.forEach(f => { if (f.buffer) f.start(ini) })
      let ult = -1
      const passo = () => {
        if (eu.parado || tocando !== eu) return
        const x = (ctx.currentTime - Math.min(.5, ctx.outputLatency || 0) - ini) / dur; if (x >= 1) return // desconta o atraso até o alto-falante
        const q = a0 + mapa(x) * (a1 - a0) + .004; let k = 0; while (k + 1 < acum.length && acum[k + 1] <= q) k++
        if (k !== ult) { ult = k; aoPalavra(k) }
        const pos = Math.max(0, x) * g.audio.length | 0; let e = 0; for (let j = pos; j < Math.min(g.audio.length, pos + 700); j += 7) e += Math.abs(g.audio[j]); aoNivel(Math.min(1, e / 100 * 5))
        requestAnimationFrame(passo)
      }
      passo()
    }).finally(() => clearInterval(vigia))
    fontes.forEach(f => { try { f.stop() } catch {} })
    if (eu.parado) return false
    antes += tam[i]
    if (i + 1 < prep.partes.length) { await new Promise(ok => setTimeout(ok, folga(prep, i))); if (eu.parado) return false } // fala longa é gravada em pedaços: o ponto entre eles também respira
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
  for (const [i, { prep, pan }] of itens.entries()) { for (let k = 0; k < prep.partes.length; k++) sons.push({ g: await prep.gravar(k), r: prep.receita, pan, pausa: k === prep.partes.length - 1 ? prep.receita.pausa / 1000 : folga(prep, k) / 1000 }); aoAndar((i + 1) / itens.length) }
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

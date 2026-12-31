// VozHQ · Visão: encontra quadros, balões, texto, rabichos e a "assinatura" visual de quem fala.
import { acharColunas } from './colunas.js'
// Código puro (sem DOM): roda no navegador, no worker e no Node dos testes.

const limite = (v, a, b) => v < a ? a : v > b ? b : v
const mediana = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0

/** Redimensiona RGBA por média de área (reduz) ou bilinear (amplia). */
export function redimensionar(img, w2, h2) {
  const { data, width: w, height: h } = img, out = new Uint8ClampedArray(w2 * h2 * 4)
  const sx = w / w2, sy = h / h2
  if (sx > 1.4 || sy > 1.4) {
    for (let y = 0; y < h2; y++) {
      const y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.min(h, Math.floor((y + 1) * sy)))
      for (let x = 0; x < w2; x++) {
        const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.min(w, Math.floor((x + 1) * sx)))
        let r = 0, g = 0, b = 0, n = 0
        for (let j = y0; j < y1; j++) for (let i = x0, k = (j * w + x0) * 4; i < x1; i++, k += 4) { r += data[k]; g += data[k + 1]; b += data[k + 2]; n++ }
        const o = (y * w2 + x) * 4
        out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255
      }
    }
  } else {
    for (let y = 0; y < h2; y++) {
      const fy = limite((y + .5) * sy - .5, 0, h - 1), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), ty = fy - y0
      for (let x = 0; x < w2; x++) {
        const fx = limite((x + .5) * sx - .5, 0, w - 1), x0 = fx | 0, x1 = Math.min(w - 1, x0 + 1), tx = fx - x0
        const a = (y0 * w + x0) * 4, b = (y0 * w + x1) * 4, c = (y1 * w + x0) * 4, d = (y1 * w + x1) * 4, o = (y * w2 + x) * 4
        for (let k = 0; k < 3; k++) out[o + k] = (data[a + k] * (1 - tx) + data[b + k] * tx) * (1 - ty) + (data[c + k] * (1 - tx) + data[d + k] * tx) * ty
        out[o + 3] = 255
      }
    }
  }
  return { data: out, width: w2, height: h2 }
}

export function recortar(img, x0, y0, x1, y1) {
  x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(img.width, Math.ceil(x1)); y1 = Math.min(img.height, Math.ceil(y1))
  const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0), out = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) out.set(img.data.subarray(((y + y0) * img.width + x0) * 4, ((y + y0) * img.width + x0 + w) * 4), y * w * 4)
  return { data: out, width: w, height: h }
}

// ─────────────────────────── texto ───────────────────────────

const LEVE = .75 // linha mais estreita: um quarto menos contas, e o texto quase não muda
/** Entrada do detector (PP-OCR det): BGR normalizado ImageNet. */
export function tensorDetector(img, lado = 1280) {
  const k = Math.min(lado / Math.max(img.width, img.height), 2)
  const w = Math.max(32, Math.round(img.width * k / 32) * 32), h = Math.max(32, Math.round(img.height * k / 32) * 32)
  const p = redimensionar(img, w, h), n = w * h, t = new Float32Array(n * 3)
  const m = [.485, .456, .406], s = [.229, .224, .225]
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) t[c * n + i] = (p.data[i * 4 + 2 - c] / 255 - m[c]) / s[c]
  return { t, w, h }
}

/** Mapa de probabilidade → caixas de linha, em coordenadas da imagem original. */
export function caixasDeLinha(prob, w, h, W, H) {
  const visto = new Uint8Array(w * h), fila = new Int32Array(w * h), out = []
  for (let i = 0; i < w * h; i++) {
    if (visto[i] || prob[i] < .3) continue
    let a = 0, b = 1, x0 = w, y0 = h, x1 = 0, y1 = 0, soma = 0
    fila[0] = i; visto[i] = 1
    // Momentos: estimam a inclinação da linha.
    let mx = 0, my = 0, mxx = 0, mxy = 0
    while (a < b) {
      const k = fila[a++], x = k % w, y = (k / w) | 0
      soma += prob[k]; mx += x; my += y; mxx += x * x; mxy += x * y
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
      for (let d = 0; d < 4; d++) {
        const v = d === 0 ? k - 1 : d === 1 ? k + 1 : d === 2 ? k - w : k + w
        if (d === 0 && !x || d === 1 && x === w - 1 || v < 0 || v >= w * h || visto[v] || prob[v] < .3) continue
        visto[v] = 1; fila[b++] = v
      }
    }
    if (b < 12 || soma / b < .5) continue
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1
    const vx = mxx / b - (mx / b) ** 2, cov = mxy / b - (mx / b) * (my / b), incl = bw > bh * 2 && vx > 1 ? cov / vx : 0
    const alt = b / bw // altura média real do núcleo (imune à inclinação)
    const d = Math.min(bh, alt * 1.6) * bw * 1.55 / (2 * (bw + Math.min(bh, alt * 1.6)))
    out.push({ x0: Math.max(0, (x0 - d) * W / w), y0: Math.max(0, (y0 - d) * H / h), x1: Math.min(W, (x1 + 1 + d) * W / w), y1: Math.min(H, (y1 + 1 + d) * H / h), nota: soma / b, incl: Math.abs(incl) > .025 && Math.abs(incl) < .6 ? incl * (H / h) / (W / w) : 0 })
  }
  return out
}

const nu = w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** A segunda leitura pode cortar o acento do topo ("É" → "E"): vale o acento que a primeira viu. */
const comAcentos = (novo, antes) => { const a = novo.split(' '), b = antes.split(' '); return a.length !== b.length ? novo : a.map((w, i) => w !== b[i] && w === nu(b[i]) ? b[i] : w).join(' ') }
/** Balões encostados: o detector junta a linha de um com a do outro. O contorno que passa entre as letras, de cima a baixo, mostra onde partir. */
export function separarBaloes(linhas, img) {
  const { width: W, height: H, data } = img, out = []
  for (const l of linhas) {
    const h = l.y1 - l.y0, xa = Math.max(0, l.x0 | 0), xb = Math.min(W - 1, l.x1 | 0), n = xb - xa + 1
    if (n < h * 3 || h < 8 || Math.abs(l.incl || 0) > .05) { out.push(l); continue }
    const ya = Math.max(0, l.y0 - h * .22 | 0), yb = Math.min(H - 1, l.y1 + h * .22 | 0), am = []
    for (let x = xa; x <= xb; x += 3) for (const f of [.3, .5, .7]) am.push(luz(data, ((l.y0 + h * f | 0) * W + x) * 4))
    am.sort((a, b) => a - b); const papel = am[am.length * .75 | 0]; if (papel < 170) { out.push(l); continue }
    // caminho de tinta contínuo do alto ao pé da linha, guardando de onde saiu
    let vai = new Int32Array(n).fill(-1); const tinta = (x, y) => luz(data, (y * W + x) * 4) < papel - 95
    for (let i = 0; i < n; i++) if (tinta(xa + i, ya)) vai[i] = i
    for (let y = ya + 1; y <= yb; y++) { const v = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (tinta(xa + i, y)) for (const d of [0, -1, 1, -2, 2]) if (vai[i + d] >= 0) { v[i] = vai[i + d]; break } vai = v }
    const cs = []; for (let i = 0; i < n; i++) if (vai[i] >= 0) { const a = xa + vai[i], b = xa + i; if (Math.abs(a - b) < h * 1.1 && Math.min(a, b) > l.x0 + h * .9 && Math.max(a, b) < l.x1 - h * .9) { const u = cs.at(-1); if (u && b - u[1] < h * .4) { u[1] = b; u[0] = Math.min(u[0], a) } else cs.push([Math.min(a, b), Math.max(a, b)]) } }
    let r = l; for (const [a, b] of cs) if (b - a < h * 1.2) { out.push({ ...r, x1: a - 1 }); r = { ...r, x0: b + 2 } }
    out.push(r)
  }
  return out
}
export function medirVaos(linhas, img) {
  const { width: W, height: H } = img
  if (linhas.length >= 12) for (const l of linhas) { // espaços sem tinta dentro da linha: é por eles que se acham as colunas
    const lh = l.y1 - l.y0, ya = Math.max(0, l.y0 + lh * .2 | 0), yb = Math.min(H - 1, l.y1 - lh * .2 | 0), xa = Math.max(0, l.x0 | 0), xb = Math.min(W - 1, l.x1 | 0), am = []
    for (let x = xa; x <= xb; x += 3) am.push(luz(img.data, (((ya + yb) >> 1) * W + x) * 4))
    am.sort((a, b) => a - b); const papel = am[am.length * .7 | 0] || 255; l.vaos = []
    for (let x = xa, a = -1; x <= xb + 1; x++) {
      let limpo = x <= xb; for (let y = ya; limpo && y <= yb; y++) if (luz(img.data, (y * W + x) * 4) < papel - 60) limpo = false
      if (limpo && a < 0) a = x; if (!limpo && a >= 0) { if (x - a > lh * .28) l.vaos.push([a, x - 1]); a = -1 }
    }
  }
}

/** Recorta uma linha (corrigindo inclinação) e prepara para o reconhecedor (altura 48). */
export function tensorLinha(img, c, alt = 48) {
  const w = c.x1 - c.x0, hCheia = c.y1 - c.y0, sobe = Math.abs(c.incl || 0) * w, h = Math.max(4, hCheia - sobe * .92)
  const W = limite(Math.round(w / h * alt * (c.larga || 1)), 16, 1600), t = new Float32Array(3 * alt * W), n = alt * W
  const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2, { data, width, height } = img
  const sx = w / W, sy = h / alt, am = Math.max(1, Math.round(Math.min(sx, sy)))
  for (let y = 0; y < alt; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0
    const X = c.x0 + (x + .5) * sx, Y = cy + (y + .5 - alt / 2) * sy + (X - cx) * (c.incl || 0)
    for (let j = 0; j < am; j++) for (let i = 0; i < am; i++) {
      const fx = limite(X + (i + .5) / am * sx - sx / 2 - .5, 0, width - 1.001), fy = limite(Y + (j + .5) / am * sy - sy / 2 - .5, 0, height - 1.001)
      const ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, k = (iy * width + ix) * 4, l = k + width * 4
      const p = (1 - tx) * (1 - ty), q = tx * (1 - ty), u = (1 - tx) * ty, v = tx * ty
      r += data[k] * p + data[k + 4] * q + data[l] * u + data[l + 4] * v
      g += data[k + 1] * p + data[k + 5] * q + data[l + 1] * u + data[l + 5] * v
      b += data[k + 2] * p + data[k + 6] * q + data[l + 2] * u + data[l + 6] * v
    }
    const o = y * W + x, d = am * am * 127.5
    t[o] = b / d - 1; t[n + o] = g / d - 1; t[2 * n + o] = r / d - 1
  }
  return { t, W }
}

const PERMITIDAS = new Set([..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÁÀÂÃÉÊÍÓÔÕÚÜÇÑáàâãéêíóôõúüçñ.,;:!?¡¿'\"“”‘’«»()[]-–—…/&%$#*+=ºª° "])
export function prepararAlfabeto(texto) {
  const lista = ['', ...texto.split('\n').map(s => s.replace('\r', '')), ' ']
  return { lista, usar: lista.map((c, i) => i && PERMITIDAS.has(c) ? i : -1).filter(i => i > 0) }
}

/** CTC restrito ao alfabeto latino/português: elimina símbolos impossíveis. */
export function decodificar(dados, T, C, alf) {
  let ant = 0, s = '', soma = 0, n = 0
  const conf = []
  for (let t = 0; t < T; t++) {
    const o = t * C; let mi = 0, mv = dados[o]
    for (const i of alf.usar) if (dados[o + i] > mv) { mv = dados[o + i]; mi = i }
    if (mi && mi !== ant) { s += alf.lista[mi]; soma += mv; n++; conf.push(mv) }
    ant = mi
  }
  return { texto: s, conf: n ? soma / n : 0, letras: conf }
}

/**
 * Lê com as segundas opções na mão: cada letra guarda as alternativas que a rede considerou, e o dicionário desempata.
 * posto(w) → posição da palavra na lista de frequência (undefined se não existe).
 */
const FECHA = new Set([...'!?.,…']), PESO = 1, RARA = 15000, PONTO = .05, PINGO = +(globalThis.process?.env.PINGO || .15), LIMITE = +(globalThis.process?.env.LIMITE || 6.5)
export function lerComPalavras(dados, T, C, alf, posto) {
  const P = [] // {c, p, alt: Map, vao}
  let ant = 0, run = null
  const novo = (vao) => ({ vao, c: '', p: 0, zero: 1, alt: new Map() }), fecha = () => { if (run && (run.c || run.alt.size)) P.push(run); run = null }
  for (let t = 0; t < T; t++) {
    const o = t * C; let mi = 0, mv = dados[o]; for (const i of alf.usar) if (dados[o + i] > mv) { mv = dados[o + i]; mi = i }
    if (mi !== ant || !run) { fecha(); run = novo(!mi); if (mi) run.c = alf.lista[mi] }
    if (mi) run.p = Math.max(run.p, mv); run.zero = Math.min(run.zero, dados[o])
    for (const i of alf.usar) if (dados[o + i] > .004) { const c = alf.lista[i]; if (dados[o + i] > (run.alt.get(c) || 0)) run.alt.set(c, dados[o + i]) }
    ant = mi
  }
  fecha()
  // o rastro da letra vizinha não é letra nova
  P.forEach((x, i) => { if (!x.vao) return; for (const v of [P[i - 1], P[i + 1]]) if (v?.c) { x.alt.delete(v.c); for (const [c, p] of v.alt) if (p > .02 && x.alt.get(c) < .3) x.alt.delete(c) } for (const [c, p] of x.alt) if (p < .03) x.alt.delete(c) })
  const pal = [[]]; for (const x of P) { if (x.c === ' ') pal.push([x], []); else pal.at(-1).push(x) }
  let soma = 0, n = 0, ruins = 0, letras = [], s = ''
  const existe = w => w && posto(w.toLowerCase()) !== undefined, nota = w => { const r = posto(w.toLowerCase()); return r === undefined ? -9 : -Math.log10(r + 30) * PESO }
  for (const g of pal) {
    if (g[0]?.c === ' ') { s += ' '; continue }
    let base = g.filter(x => x.c), txt = base.map(x => x.c).join('')
    for (const x of base) { soma += x.p; n++; letras.push(x.p) }
    const nucleo = t => t.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''), w = nucleo(txt)
    const fI = txt.match(/^(.*\p{L})I([!?]*)$/u), semI = fI && nucleo(fI[1]).toLowerCase()
    if (fI && semI.length > 1 && (posto(w.toLowerCase()) > 45000 && posto(semI) < 3000)) txt = fI[1] + '!'
    else if (w.length > 1 && /^[\p{L}-]+$/u.test(w) && (!w.split('-').every(existe) && !existe(w) || w.length < 6 && posto(w.toLowerCase()) > RARA)) {
      // exclamação lida como I, l, J ou 1
      const m = txt.match(/^(.*\p{L})([IlJ|])([."”]*)$/u), sem = m && nucleo(m[1]), verbo = m?.[2] === 'I' && /e$/i.test(sem) && existe(sem.slice(0, -1) + 'ar') // odiei, larguei
      if (verbo || /^[\p{L}]{2,}EI[!?.]*$/u.test(txt) && existe(w.slice(0, -2).replace(/gu$/i, 'g').replace(/qu$/i, 'c') + 'ar') || /^E{1,3}I[!?.]*$/.test(txt)); // passado em -ei: está certo
      else if (m && sem.length > 1 && (existe(sem) || sem.split('-').every(existe))) txt = m[1] + '!' + m[3].replace(/^!/, '')
      else { // até três trocas, só entre o que a rede viu
        let feixe = [['', 0, 0]]; const rara = existe(w)
        for (const x of g) {
          const op = x.vao ? [['', 0, 0], ...(rara ? [] : [...x.alt]).filter(([, p]) => p > .1).map(([c, p]) => [c, Math.log(p) - .3, 1])] : [[x.c, 0, 0], ...[...x.alt].filter(([c, p]) => c !== x.c && c !== ' ' && p > (rara ? .03 : .004)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, p]) => [c, Math.log(p / x.p), 1]), ...(!rara && x.zero > .15 && x.p < .7 ? [['', Math.log(x.zero / x.p) - .5, 1]] : [])]
          const prox = []; for (const [a, v, k] of feixe) for (const [c, q, t] of op) if (k + t <= 3 && v + q > -LIMITE) prox.push([a + c, v + q, k + t])
          feixe = prox.sort((a, b) => b[1] - a[1]).slice(0, 160)
        }
        let melhor = null; for (const [a, v] of feixe) { const y = nucleo(a); if (!y || !(existe(y) || y.includes('-') && y.split('-').every(existe))) continue; const z = v + nota(y.includes('-') && !existe(y) ? y.split('-')[0] : y); if (!melhor || z > melhor[1]) melhor = [a, z] }
        if (melhor) txt = melhor[0]; else ruins++
      }
    }
    // pontuação apagada no fim da palavra
    if (/\p{L}$/u.test(txt)) { const v = g.at(-1); if (v?.vao) { const [c, p] = [...v.alt].filter(([c]) => FECHA.has(c)).sort((a, b) => b[1] - a[1])[0] || []; if (p > (/[!?]/.test(c) ? PONTO : PINGO)) txt += c } }
    s += txt
  }
  const conf = n ? soma / n : 0
  return { cru: P.map(x => x.c).join('').trim(), texto: s.trim(), conf, letras, ruins, minimo: Math.min(1, ...letras) }
}

// ─────────────────────────── regiões ───────────────────────────

function luz(d, k) { return d[k] * .299 + d[k + 1] * .587 + d[k + 2] * .114 }

/** Agrupa linhas de um mesmo balão, respeitando o contorno que separa balões encostados. */
export function agruparLinhas(linhas, img, mini) {
  const { data, width: W } = img, n = linhas.length, pai = [...Array(n).keys()]
  const raiz = i => pai[i] === i ? i : pai[i] = raiz(pai[i])
  const alturaDe = l => (l.y1 - l.y0) - Math.abs(l.incl || 0) * (l.x1 - l.x0) * .9
  const papel = l => { // cor mais comum na linha: o traço das letras é sempre minoria
    const m = new Map(), f = l.h * .3, x0 = Math.max(0, l.x0 - f | 0), x1 = Math.min(W, l.x1 + f), y0 = Math.max(0, l.y0 | 0), y1 = Math.min(img.height, l.y1)
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 3) { const k = (y * W + x) * 4, c = (data[k] >> 5) * 64 + (data[k + 1] >> 5) * 8 + (data[k + 2] >> 5); let e = m.get(c); if (!e) m.set(c, e = [0, 0, 0, 0]); e[0]++; e[1] += data[k]; e[2] += data[k + 1]; e[3] += data[k + 2] }
    const t = [...m.values()].sort((a, b) => b[0] - a[0])[0]; return t ? [t[1] / t[0], t[2] / t[0], t[3] / t[0]] : [255, 255, 255]
  }
  for (const l of linhas) { l.h = alturaDe(l); l.papel = papel(l) }
  // Duas linhas são do mesmo balão quando o papel em volta delas é contínuo:
  // o contorno desenhado entre balões vizinhos interrompe esse caminho.
  const rot = new Int32Array(mini.width * mini.height), esc = mini.width / W
  const areas = [0]; for (const l of linhas) l.reg = regiaoDoPapel(mini, l, esc, rot, areas)
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = linhas[i], b = linhas[j], h = Math.min(a.h, b.h), H = Math.max(a.h, b.h)
    if (H > h * 1.7) continue
    const cor = Math.abs(a.papel[0] - b.papel[0]) + Math.abs(a.papel[1] - b.papel[1]) + Math.abs(a.papel[2] - b.papel[2])
    if (cor > 110) continue
    const sx = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), sy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
    const menor = Math.min(a.x1 - a.x0, b.x1 - b.x0)
    if (sy > h * .55) { // mesma linha partida em dois pedaços
      if (sx > -h * 1.1 && semTraco(img, a, b)) pai[raiz(i)] = raiz(j)
    } else if (-sy < h * .95 && sx > menor * .35 && (a.reg === b.reg || -sy < h * .5 && sx > menor * .5 && cor < 60 && !tracoEntre(img, a, b))) pai[raiz(i)] = raiz(j)
  }
  const g = new Map()
  linhas.forEach((l, i) => { const r = raiz(i); if (!g.has(r)) g.set(r, []); g.get(r).push(l) })
  // Balões encostados: num balão só, sempre há linha passando pelo meio; se um corredor em pé separa dois blocos, são dois balões.
  const partir = ls => {
    if (ls.length < 3) return [ls]
    const h = mediana(ls.map(l => l.h)), o = [...ls].sort((a, b) => a.x0 - b.x0); let fim = o[0].x1
    for (let i = 1; i < o.length; i++) {
      const a = o.slice(0, i), b = o.slice(i), alt = z => Math.max(...z.map(l => l.y1)) - Math.min(...z.map(l => l.y0)), topo = z => Math.min(...z.map(l => l.y0))
      if (o[i].x0 - fim > h * .3 && alt(a) > h * 1.4 && alt(b) > h * 1.4 && a.some(p => a.some(q => q.y0 - p.y0 > h * .5)) && b.some(p => b.some(q => q.y0 - p.y0 > h * .5)) && Math.max(topo(a), topo(b)) < Math.min(topo(a) + alt(a), topo(b) + alt(b))) return [...partir(a), ...partir(b)]
      fim = Math.max(fim, o[i].x1)
    }
    return [ls]
  }
  return [...g.values()].flatMap(partir).map(ls => {
    const h = mediana(ls.map(l => l.h))
    // Ordena em linhas visuais e, dentro delas, da esquerda para a direita.
    ls.sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1))
    const fileiras = []
    for (const l of ls) {
      const f = fileiras.at(-1), c = (l.y0 + l.y1) / 2
      if (f && Math.abs(c - f.c) < h * .5 && !f.itens.some(o => Math.min(o.x1, l.x1) - Math.max(o.x0, l.x0) > Math.min(o.x1 - o.x0, l.x1 - l.x0) * .4)) { f.itens.push(l); f.c = (f.c * (f.itens.length - 1) + c) / f.itens.length } else fileiras.push({ c, itens: [l] })
    }
    for (const f of fileiras) f.itens.sort((a, b) => a.x0 - b.x0)
    return {
      linhas: fileiras.map(f => f.itens), h,
      x0: Math.min(...ls.map(l => l.x0)), y0: Math.min(...ls.map(l => l.y0)), x1: Math.max(...ls.map(l => l.x1)), y1: Math.max(...ls.map(l => l.y1)),
      papel: [0, 1, 2].map(k => mediana(ls.map(l => l.papel[k])))
    }
  })
}
/** Há um contorno desenhado atravessando o vão entre duas linhas empilhadas? */
function tracoEntre({ data, width: W }, a, b) {
  const [c, d] = a.y0 < b.y0 ? [a, b] : [b, a], x0 = Math.max(a.x0, b.x0) | 0, x1 = Math.min(a.x1, b.x1) | 0, p = luz(a.papel, 0)
  const y0 = Math.min(c.y1, d.y0) - 1 | 0, y1 = Math.max(c.y1, d.y0) + 1 | 0; let cheias = 0, n = 0
  for (let x = x0; x < x1; x += 2) { n++; for (let y = y0; y <= y1; y++) if (Math.abs(luz(data, (y * W + x) * 4) - p) > 90) { cheias++; break } }
  return cheias > n * .8
}
function regiaoDoPapel({ data, width: w, height: h }, l, esc, rot, areas) {
  const [pr, pg, pb] = l.papel, m = Math.max(2, Math.round(l.h * esc * .28)), x0 = Math.round(l.x0 * esc), x1 = Math.round(l.x1 * esc), y0 = Math.round(l.y0 * esc), y1 = Math.round(l.y1 * esc)
  const ok = i => { const k = i * 4; return Math.abs(data[k] - pr) + Math.abs(data[k + 1] - pg) + Math.abs(data[k + 2] - pb) < 105 }
  const toca = new Map()
  const ver = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return; const s = y * w + x
    if (!rot[s]) {
      if (!ok(s)) return
      const id = areas.length, fila = [s]; let n = 0; rot[s] = id
      while (fila.length) { const i = fila.pop(), c = i % w; n++; for (const v of [c ? i - 1 : -1, c < w - 1 ? i + 1 : -1, i - w, i + w]) if (v >= 0 && v < w * h && !rot[v] && ok(v)) { rot[v] = id; fila.push(v) } }
      areas.push(n)
    }
    toca.set(rot[s], (toca.get(rot[s]) || 0) + 1)
  }
  for (let x = x0; x < x1; x++) for (const y of [y0 - 1, y0, y1 - 1, y1]) ver(x, y)
  for (let y = y0; y < y1; y++) for (const x of [x0 - m, x0 - 1, x1, x1 + m]) ver(x, y)
  // Entre linhas apertadas sobram bolsões de papel; o balão é a maior região tocada.
  return [...toca].filter(t => t[1] > 3).sort((a, b) => areas[b[0]] - areas[a[0]])[0]?.[0] || -1 - x0 - y0 * w
}
function semTraco({ data, width: W }, a, b) {
  const [e, d] = a.x0 < b.x0 ? [a, b] : [b, a], y0 = Math.max(a.y0, b.y0) | 0, y1 = Math.min(a.y1, b.y1) | 0
  if (d.x0 - e.x1 < 2) return true
  let c = 0, t = 0; const claro = luz(a.papel, 0)
  for (let y = y0; y < y1; y += 2) { t++; for (let x = e.x1 | 0; x < d.x0; x++) if (Math.abs(luz(data, (y * W + x) * 4) - claro) > 85) { c++; break } }
  return c / Math.max(1, t) < .7
}

/** Forma do balão: preenche o papel em volta do texto e mede retângulo, serrilhado e rabicho. */
export function formaDoBalao(g, img, esc) {
  const { data, width: w, height: h } = img
  const x0 = Math.round(g.x0 * esc), y0 = Math.round(g.y0 * esc), x1 = Math.round(g.x1 * esc), y1 = Math.round(g.y1 * esc)
  const bw = x1 - x0, bh = y1 - y0, m = Math.round(Math.max(bw, bh, g.h * esc * 3) * 1.1)
  const X0 = Math.max(0, x0 - m), Y0 = Math.max(0, y0 - m), X1 = Math.min(w, x1 + m), Y1 = Math.min(h, y1 + m), W = X1 - X0, H = Y1 - Y0
  if (W < 6 || H < 6) return { tipo: 'solto' }
  const [pr, pg, pb] = g.papel, perto = k => Math.abs(data[k] - pr) + Math.abs(data[k + 1] - pg) + Math.abs(data[k + 2] - pb) < 100
  const masc = new Uint8Array(W * H), fila = []
  const por = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (masc[i]) return; if (perto(((y + Y0) * w + x + X0) * 4)) { masc[i] = 1; fila.push(i) } }
  for (let x = x0; x < x1; x += 2) { por(x - X0, y0 - Y0); por(x - X0, y1 - Y0 - 1) }
  for (const f of g.linhas) for (const l of f) for (let x = l.x0 * esc; x < l.x1 * esc; x += 3) por(Math.round(x) - X0, Math.round(l.y1 * esc) - Y0)
  while (fila.length) { const i = fila.pop(), x = i % W, y = (i / W) | 0; por(x - 1, y); por(x + 1, y); por(x, y - 1); por(x, y + 1) }
  for (let y = Math.max(0, y0 - Y0); y < y1 - Y0; y++) for (let x = Math.max(0, x0 - X0); x < x1 - X0; x++) masc[y * W + x] = 1
  let area = 0, l = W, r = 0, t = H, b = 0, borda = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (masc[y * W + x]) {
    area++; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) borda++
  }
  const vazou = borda > (W + H) * .12 || area > Math.max(bw * bh, 1) * 7 + 400
  const sat = Math.max(pr, pg, pb) - Math.min(pr, pg, pb), claro = luz(g.papel, 0)
  if (vazou) return { tipo: 'solto', sat, claro }
  const cw = r - l + 1, ch = b - t + 1, ret = area / (cw * ch)
  // Corpo = abertura morfológica (distância de Chebyshev). O que sobra e se afasta é o rabicho.
  const D = new Int16Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (masc[i]) D[i] = x && y ? Math.min(D[i - 1], D[i - W], D[i - W - 1], x < W - 1 ? D[i - W + 1] : 0) + 1 : 1 }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (masc[i]) D[i] = Math.min(D[i], x < W - 1 && y < H - 1 ? Math.min(D[i + 1], D[i + W], D[i + W + 1], x ? D[i + W - 1] : 0) + 1 : 1) }
  const raio = Math.max(3, Math.round(Math.min(cw, ch) * .13))
  const corpo = new Uint8Array(W * H)
  for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) if (D[y * W + x] > raio)
    for (let j = Math.max(0, y - raio); j <= Math.min(H - 1, y + raio); j++) corpo.fill(1, j * W + Math.max(0, x - raio), j * W + Math.min(W, x + raio + 1))
  const vis = new Uint8Array(W * H), cx = ((x0 + x1) / 2) - X0, cy = ((y0 + y1) / 2) - Y0
  const candidatos = []; let melhor = null, residuos = 0
  for (let i = 0; i < W * H; i++) {
    if (!masc[i] || corpo[i] || vis[i]) continue
    const q = [i], todos = []; vis[i] = 1; let n = 0, ponta = null, longe = -1, perto0 = 1e9, bx = 0, by = 0, bn = 0
    while (q.length) {
      const k = q.pop(); todos.push(k); if (corpo[k - 1] || corpo[k + 1] || corpo[k - W] || corpo[k + W]) { bx += k % W; by += k / W | 0; bn++ }
      const x = k % W, y = (k / W) | 0; n++
      const dx = Math.max(x0 - X0 - x, 0, x - (x1 - X0)), dy = Math.max(y0 - Y0 - y, 0, y - (y1 - Y0)), d = Math.hypot(dx, dy)
      if (d > longe) { longe = d; ponta = [x, y] } if (d < perto0) perto0 = d
      for (const v of [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) if (v >= 0 && v < W * H && masc[v] && !corpo[v] && !vis[v]) { vis[v] = 1; q.push(v) }
    }
    if (n < 8) continue
    residuos++
    if (bn) { // bico: da raiz (onde sai do corpo) até o ponto mais distante dela
      bx /= bn; by /= bn; let c = -1, tx = 0, ty = 0; for (const k of todos) { const d = Math.hypot(k % W - bx, (k / W | 0) - by); if (d > c) { c = d; tx = k % W; ty = k / W | 0 } }
      let fim = 0; for (const k of todos) if (Math.hypot(k % W - tx, (k / W | 0) - ty) < c * .3) fim++
      if (c > g.h * esc * .45) candidatos.push({ p: [(tx + X0) / w, (ty + Y0) / h], r: [(bx + X0) / w, (by + Y0) / h], c: c / (g.h * esc), fino: c / Math.max(1, n / c), agudo: 1 - Math.min(1, fim / Math.max(1, n * .3)) })
    }
    const nota = (longe - perto0) + longe * .5
    if (longe - perto0 > g.h * esc * .45 && (!melhor || nota > melhor.nota)) melhor = { nota, ponta }
  }
  // Nuvem de pensamento: gomos redondos para fora. Grito: pontas para fora.
  const perfil = [], N = 180
  for (let k = 0; k < N; k++) { const an = k * 2 * Math.PI / N, ex = Math.cos(an) * cw / 2, ey = Math.sin(an) * ch / 2; let s = 1.05; for (; s > .3; s -= .01) { const px = Math.round((l + r) / 2 + ex * s * 1.35), py = Math.round((t + b) / 2 + ey * s * 1.35); if (px >= 0 && py >= 0 && px < W && py < H && masc[py * W + px]) break } perfil.push(s) }
  let fora = 0, dentroP = 0, cantos = 0
  for (let k = 0; k < N; k++) { const d2 = perfil[(k + 2) % N] + perfil[(k + N - 2) % N] - 2 * perfil[k]; if (d2 < -.045) fora++; else if (d2 > .045) dentroP++; cantos++ }
  const forma = { sat, claro, ret, pontas: fora, dobras: dentroP, residuos, caixa: [(l + X0) / w, (t + Y0) / h, (r + 1 + X0) / w, (b + 1 + Y0) / h] }
  forma.tipo = ret > .9 && !melhor || ret > .93 || ret > .88 && sat > 24 ? 'legenda' : residuos >= 8 && fora + dentroP > 60 ? 'grito' : residuos >= 11 && ret > .6 ? 'nuvem' : 'balao'
  if (melhor && forma.tipo !== 'legenda') {
    const px = melhor.ponta[0], py = melhor.ponta[1], n = Math.hypot(px - cx, py - cy) || 1
    forma.rabicho = [(px + X0) / w, (py + Y0) / h]; forma.dir = [(px - cx) / n, (py - cy) / n]
    forma.candidatos = candidatos
  }
  return forma
}

// ─────────────────────────── quadros ───────────────────────────

/** Encontra quadros pela sarjeta (cor da margem) e devolve caixas normalizadas. */
export function acharQuadros(img) {
  const { data, width: w, height: h } = img, n = w * h, conta = new Map()
  for (let i = 0; i < w; i += 2) for (const y of [2, h - 3]) somar(y * w + i)
  for (let i = 0; i < h; i += 2) for (const x of [2, w - 3]) somar(i * w + x)
  function somar(i) { const k = i * 4, c = (data[k] >> 5) << 6 | (data[k + 1] >> 5) << 3 | data[k + 2] >> 5, v = conta.get(c) || [0, 0, 0, 0]; v[0]++; v[1] += data[k]; v[2] += data[k + 1]; v[3] += data[k + 2]; conta.set(c, v) }
  const top = [...conta.values()].sort((a, b) => b[0] - a[0])[0], cor = [top[1] / top[0], top[2] / top[0], top[3] / top[0]]
  const neutra = Math.max(...cor) - Math.min(...cor) < 40
  const alvo = neutra && top[0] / (w + h) > .16 ? cor : [250, 250, 250]
  const f = new Uint8Array(n)
  for (let i = 0; i < n; i++) { const k = i * 4; f[i] = Math.abs(data[k] - alvo[0]) + Math.abs(data[k + 1] - alvo[1]) + Math.abs(data[k + 2] - alvo[2]) < 78 ? 1 : 0 }
  // Corte recursivo pelas sarjetas: já devolve a ordem de leitura ocidental.
  const quadros = []
  function perfil(x0, y0, x1, y1, horiz) {
    const N = horiz ? y1 - y0 : x1 - x0, M = horiz ? x1 - x0 : y1 - y0, cheio = new Uint8Array(N)
    for (let a = 0; a < N; a++) { let c = 0; for (let b = 0; b < M; b++) c += f[horiz ? (y0 + a) * w + x0 + b : (y0 + b) * w + x0 + a]; 
      // Na sarjeta de verdade as pontas também são margem; num balão que cruza o quadro, não.
      const e = Math.max(3, M * .012 | 0); let p = 0
      for (let b = 0; b < e; b++) { p += f[horiz ? (y0 + a) * w + x0 + b : (y0 + b) * w + x0 + a]; p += f[horiz ? (y0 + a) * w + x0 + M - 1 - b : (y0 + M - 1 - b) * w + x0 + a] }
      cheio[a] = c >= M * .965 && p >= e * 2 * .85 ? 1 : 0 }
    return cheio
  }
  function dividir(x0, y0, x1, y1, prof) {
    // apara margens
    const lin = perfil(x0, y0, x1, y1, true); let a = 0, b = lin.length; while (a < b && lin[a]) a++; while (b > a && lin[b - 1]) b--
    y1 = y0 + b; y0 += a
    if (y1 - y0 < h * .035) return
    const col = perfil(x0, y0, x1, y1, false); a = 0; b = col.length; while (a < b && col[a]) a++; while (b > a && col[b - 1]) b--
    x1 = x0 + b; x0 += a
    if (x1 - x0 < w * .05) return
    if (prof < 9) for (const horiz of [true, false]) {
      const p = perfil(x0, y0, x1, y1, horiz), min = horiz ? h * .045 : w * .06, cortes = []; let ini = -1, ult = 0
      for (let i = 0; i <= p.length; i++) {
        if (i < p.length && p[i]) { if (ini < 0) ini = i } else if (ini >= 0) {
          if (i - ini >= Math.max(2, w * .0035) && ini - ult > min && p.length - i > min) { cortes.push([ult, ini]); ult = i }
          ini = -1
        }
      }
      if (cortes.length) {
        cortes.push([ult, p.length])
        for (const [s, e] of cortes) horiz ? dividir(x0, y0 + s, x1, y0 + e, prof + 1) : dividir(x0 + s, y0, x0 + e, y1, prof + 1)
        return
      }
    }
    if ((x1 - x0) * (y1 - y0) > n * .008) quadros.push([x0 / w, y0 / h, x1 / w, y1 / h])
  }
  dividir(0, 0, w, h, 0)
  return quadros.length ? quadros : [[0, 0, 1, 1]]
}

const area = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1])
const inter = (a, b) => area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])])

/** Ordena caixas por corte XY recursivo. mangá = direita → esquerda. */
export function ordenar(itens, caixa, manga = false) {
  if (itens.length < 2) return itens
  const corte = (eixo, inv) => {
    const s = [...itens].sort((a, b) => caixa(a)[eixo] - caixa(b)[eixo]), grupos = [[s[0]]]; let fim = caixa(s[0])[eixo + 2]
    for (const i of s.slice(1)) { const c = caixa(i), tol = (c[eixo + 2] - c[eixo]) * .22; if (c[eixo] >= fim - tol) grupos.push([i]); else grupos.at(-1).push(i); fim = Math.max(fim, c[eixo + 2]) }
    return grupos.length > 1 ? (inv ? grupos.reverse() : grupos) : null
  }
  const g = corte(1, false) || corte(0, manga)
  if (g) return g.flatMap(x => ordenar(x, caixa, manga))
  return [...itens].sort((a, b) => { const p = caixa(a), q = caixa(b); return (p[1] - q[1]) * 1.3 + (manga ? -1 : 1) * (p[0] - q[0]) * .55 })
}

/**
 * Qual dos bicos é mesmo o rabicho: comprido, fino e livre. O que encosta em outro balão ou morre na moldura
 * é só o canto onde os dois se tocam, e segui-lo trocaria as falas de dono.
 */
export function escolherRabicho(b, vizinhos, img) {
  const f = b.forma, W = img.width, H = img.height, u = b.altura * H; if (!f.candidatos?.length || f.bolhas) return
  const fora = (c, x, y) => Math.hypot(Math.max(0, c[0] * W - x, x - c[2] * W), Math.max(0, c[1] * H - y, y - c[3] * H)) / u, q = b.quadro
  let melhor = null
  for (const z of f.candidatos) {
    const x = z.p[0] * W, y = z.p[1] * H, dx = x - z.r[0] * W, dy = y - z.r[1] * H, n = Math.hypot(dx, dy) || 1, T = b.caixa
    let nota = Math.min(z.c, 6) * (.5 + Math.min(1.5, z.fino / 2)) * (.5 + z.agudo)
    for (const v of vizinhos) if (fora(v, x + dx / n * u * .5, y + dy / n * u * .5) < .15) { nota *= .12; break }
    if (Array.isArray(q) && Math.min(x - q[0] * W, q[2] * W - x, y - q[1] * H, q[3] * H - y) < u * .35) nota *= .3
    nota *= .6 + Math.min(1, fora(T, x, y) / 2.5)
    if (!melhor || nota > melhor.nota) melhor = { nota, z, x, y, dx: dx / n, dy: dy / n }
  }
  const cx = (b.caixa[0] + b.caixa[2]) / 2 * W, cy = (b.caixa[1] + b.caixa[3]) / 2 * H, m = Math.hypot(melhor.x - cx, melhor.y - cy) || 1
  let dx = melhor.dx * .75 + (melhor.x - cx) / m * .25, dy = melhor.dy * .75 + (melhor.y - cy) / m * .25; const n = Math.hypot(dx, dy) || 1
  f.rabicho = [melhor.x / W, melhor.y / H]; f.dir = [dx / n, dy / n]; f.bico = Math.round(melhor.nota * 100) / 100
}
/** Assinatura visual (cores do figurino) da região para onde o rabicho aponta. */
export function assinatura(img, forma, caixaTexto, quadro, evitar, alvo) {
  const { data, width: w, height: h } = img, prop = h / w
  let cx, cy
  const lado = alvo ? alvo[2] * .75 : Math.min((quadro[2] - quadro[0]), (quadro[3] - quadro[1]) * prop) * .3
  if (alvo) [cx, cy] = alvo; else if (forma.rabicho) { cx = forma.rabicho[0] + forma.dir[0] * lado * .55; cy = forma.rabicho[1] + forma.dir[1] * lado * .55 / prop }
  else return null
  const x0 = Math.max(quadro[0], cx - lado * .6), x1 = Math.min(quadro[2], cx + lado * .6), y0 = Math.max(quadro[1], cy - lado * .5 / prop), y1 = Math.min(quadro[3], cy + lado * .8 / prop)
  const H = new Float32Array(16); let n = 0
  for (let y = y0 * h | 0; y < y1 * h; y += 1) for (let x = x0 * w | 0; x < x1 * w; x += 1) {
    if (evitar.some(b => x / w > b[0] && x / w < b[2] && y / h > b[1] && y / h < b[3])) continue
    const k = (y * w + x) * 4, r = data[k], g = data[k + 1], b = data[k + 2], M = Math.max(r, g, b), m = Math.min(r, g, b), s = M - m
    let i
    if (M < 60) i = 12; else if (s < 38) i = M > 205 ? 15 : M > 130 ? 14 : 13
    else { let t = M === r ? ((g - b) / s + 6) % 6 : M === g ? (b - r) / s + 2 : (r - g) / s + 4; i = Math.floor(t * 2 + .5) % 12 }
    H[i] += i === 12 ? .35 : i === 15 ? .5 : 1; n++
  }
  if (n < 60) return null
  let t = 0; for (const v of H) t += v
  return { v: Array.from(H, v => Math.round(v / t * 1000) / 1000), foco: [cx, cy] }
}
// ───────── quem está na arte: recortes para o reconhecedor de personagens ─────────
const M3 = [.48145466, .4578275, .40821073], D3 = [.26862954, .26130258, .27577711]
/** Reduz um recorte (px) para 224×224 com média de área e normaliza. */
function recorte(img, x0, y0, x1, y1, out, o) {
  const { data, width: w } = img, n = 224, fx = (x1 - x0) / n, fy = (y1 - y0) / n
  for (let j = 0; j < n; j++) { const a = y0 + j * fy | 0, b = Math.max(a + 1, y0 + (j + 1) * fy | 0)
    for (let i = 0; i < n; i++) { const c = x0 + i * fx | 0, d = Math.max(c + 1, x0 + (i + 1) * fx | 0); let r = 0, g = 0, z = 0, q = 0
      for (let y = a; y < b; y++) for (let x = c; x < d; x++) { const k = (y * w + x) * 4; r += data[k]; g += data[k + 1]; z += data[k + 2]; q++ }
      const p = j * n + i; out[o + p] = (r / q / 255 - M3[0]) / D3[0]; out[o + 50176 + p] = (g / q / 255 - M3[1]) / D3[1]; out[o + 100352 + p] = (z / q / 255 - M3[2]) / D3[2] } }
}
/** Pensamento: bolinhas brancas de contorno escuro, cada vez menores, saindo do balão. */
export function bolhas(p, cx, h, areas) {
  const { data, width: W, height: H } = p, m = h * 4.5, x0 = Math.max(0, cx[0] * W - m) | 0, y0 = Math.max(0, cx[1] * H - m) | 0, x1 = Math.min(W, cx[2] * W + m) | 0, y1 = Math.min(H, cx[3] * H + m) | 0, w = x1 - x0, vis = new Uint8Array(w * (y1 - y0)), out = []
  const claro = (x, y) => { const k = (y * W + x) * 4; return Math.min(data[k], data[k + 1], data[k + 2]) > 205 }, escuro = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const k = (y * W + x) * 4; return data[k] + data[k + 1] + data[k + 2] < 400 }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (vis[(y - y0) * w + x - x0] || !claro(x, y)) continue
    const f = [[x, y]]; vis[(y - y0) * w + x - x0] = 1; let l = x, r = x, t = y, b = y
    for (let i = 0; i < f.length; i++) { const [a, c] = f[i]; if (a < l) l = a; if (a > r) r = a; if (c < t) t = c; if (c > b) b = c; for (const [d, e] of [[a + 1, c], [a - 1, c], [a, c + 1], [a, c - 1]]) if (d >= x0 && d < x1 && e >= y0 && e < y1 && !vis[(e - y0) * w + d - x0] && claro(d, e)) { vis[(e - y0) * w + d - x0] = 1; f.push([d, e]) } }
    const bw = r - l + 1, bh = b - t + 1, ch = f.length / (bw * bh); if (Math.max(bw, bh) < h * .28 || Math.max(bw, bh) > h * 2.9 || bw / bh < .7 || bw / bh > 2.4 || ch < .64 || ch > .93) continue
    const mx = (l + r) / 2, my = (t + b) / 2; if (areas.some(q => mx > q[0] * W && mx < q[2] * W && my > q[1] * H && my < q[3] * H)) continue
    let e = 0; for (let k = 0; k < 24; k++) { const an = k * Math.PI / 12; for (let z = .85; z < 1.5; z += .08) if (escuro(Math.round(mx + Math.cos(an) * (bw / 2 + 1) * z), Math.round(my + Math.sin(an) * (bh / 2 + 1) * z))) { e++; break } }
    if (e > 20) out.push({ x: mx, y: my, a: f.length, l: Math.max(bw, bh) })
  }
  out.sort((a, b) => b.a - a.a); let melhor = null
  for (const a of out) for (const b of out) if (a !== b && a.l > h * .6 && a.a > b.a * 1.4 && a.a < b.a * 16 && Math.hypot(a.x - b.x, a.y - b.y) < h * (b.l < h * .45 ? 1.6 : 3.4)) { const d = z => Math.max(0, cx[0] * W - z.x, z.x - cx[2] * W) + Math.max(0, cx[1] * H - z.y, z.y - cx[3] * H); const dono = areas.every(q => d(a) <= Math.max(0, q[0] * W - a.x, a.x - q[2] * W) + Math.max(0, q[1] * H - a.y, a.y - q[3] * H) + 1); if (dono && d(a) <= d(b) + h * .8 && d(a) < h * 2.6 && (!melhor || a.a > melhor[0].a)) melhor = [a, b] }
  return melhor
}
/**
 * Figura invisível: desenhada só com tracinhos escuros soltos sobre branco (Mulher Invisível).
 * Conta os tracinhos isolados junto da ponta do balão, fora dos textos.
 */
export function pontilhado(img, b, q, textos) {
  const { data, width: W, height: H } = img, u = Math.max(6, b.altura * H), cx = b.forma.rabicho[0] * W + b.forma.dir[0] * 3 * u, cy = b.forma.rabicho[1] * H + b.forma.dir[1] * 3 * u, l = 5 * u
  const x0 = Math.max(0, q[0] * W, cx - l) | 0, y0 = Math.max(0, q[1] * H, cy - l) | 0, x1 = Math.min(W, q[2] * W, cx + l) | 0, y1 = Math.min(H, q[3] * H, cy + l) | 0, w = x1 - x0, h = y1 - y0; if (w < 3 * u || h < 3 * u) return { n: 0, branco: 0 }
  const luz = new Uint8Array(w * h); let br = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = ((y + y0) * W + x + x0) * 4, m = Math.min(data[k], data[k + 1], data[k + 2]), M = Math.max(data[k], data[k + 1], data[k + 2]); luz[y * w + x] = m > 190 ? 2 : M < 150 ? 1 : 0; if (m > 190) br++ }
  for (const c of textos) for (let y = Math.max(0, c[1] * H - y0 | 0); y < Math.min(h, c[3] * H - y0); y++) for (let x = Math.max(0, c[0] * W - x0 | 0); x < Math.min(w, c[2] * W - x0); x++) luz[y * w + x] = 0
  const vis = new Uint8Array(w * h); let n = 0
  for (let i = 0; i < w * h; i++) {
    if (luz[i] !== 1 || vis[i]) continue
    const f = [i]; vis[i] = 1; let a = w, z = 0, t = h, d = 0
    for (let j = 0; j < f.length; j++) { const x = f[j] % w, y = f[j] / w | 0; if (x < a) a = x; if (x > z) z = x; if (y < t) t = y; if (y > d) d = y; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = Y * w + X; if (luz[k] === 1 && !vis[k]) { vis[k] = 1; f.push(k) } } }
    const g = Math.max(z - a, d - t) + 1; if (g > u * .8 || g < u * .2 || a < 2 || t < 2 || z > w - 3 || d > h - 3) continue
    let bom = 0, tot = 0; for (let x = a - 2; x <= z + 2; x++) for (const y of [t - 2, d + 2]) { tot++; if (luz[y * w + x] === 2) bom++ } for (let y = t - 1; y <= d + 1; y++) for (const x of [a - 2, z + 2]) { tot++; if (luz[y * w + x] === 2) bom++ }
    if (bom > tot * .9) n++
  }
  return { n, branco: br / (w * h), foco: [cx / W, cy / H], lado: 10 * u / W }
}
/**
 * Procura quem fala no rumo do rabicho: três distâncias, dois enquadramentos, medidos pelo tamanho da letra
 * (que acompanha o dos rostos). Fica o recorte em que mais claramente há alguém. Os textos são cobertos.
 */
export async function olhar(img, b, q, motor, textos) {
  const W = img.width, H = img.height, u = Math.max(6, b.altura * H), Q = [q[0] * W, q[1] * H, q[2] * W, q[3] * H], ql = Math.min(Q[2] - Q[0], Q[3] - Q[1]), t = new Float32Array(6 * 150528), cs = []
  const cinza = M3.map((m, i) => (.5 - m) / D3[i])
  for (const d of [3.5, 7.5, 12]) for (const k of [10, 17]) {
    const l = Math.max(16, Math.min(k * u, ql)), o = cs.length * 150528, x = b.forma.rabicho[0] * W + b.forma.dir[0] * d * u, y = b.forma.rabicho[1] * H + b.forma.dir[1] * d * u
    const x0 = Math.max(0, Math.min(W - 9, Math.max(Q[0], Math.min(x - l / 2, Q[2] - l)))) | 0, y0 = Math.max(0, Math.min(H - 9, Math.max(Q[1], Math.min(y - l * .42, Q[3] - l)))) | 0, x1 = Math.min(W, x0 + l | 0), y1 = Math.min(H, y0 + l | 0)
    recorte(img, x0, y0, x1, y1, t, o)
    for (const c of textos) { const f = (v, a, n, r) => Math.max(0, Math.min(224, Math[r]((v - a) / n * 224))), a = f(c[0] * W, x0, x1 - x0, 'floor'), z = f(c[2] * W, x0, x1 - x0, 'ceil'), e = f(c[1] * H, y0, y1 - y0, 'floor'), g = f(c[3] * H, y0, y1 - y0, 'ceil'); if (a < z) for (let j = e; j < g; j++) for (let n = 0; n < 3; n++) t.fill(cinza[n], o + n * 50176 + j * 224 + a, o + n * 50176 + j * 224 + z) }
    cs.push([(x0 + x1) / 2 / W, (y0 + y1) / 2 / H, (x1 - x0) / W])
  }
  const r = await motor.reconhecerRosto(t, 6); r.alvo = cs[r.melhor]; return r
}
/** Compara os recortes com a galeria e com os perfis (sexo, idade, porte). */
export function comparar(e, galeria, perfis) {
  const { nomes, vies, v } = galeria, sim = {}, curto = new Float32Array(128), n = e.length / 512 | 0; let s = 1779033703
  const pt = (i, w, k) => { let p = 0; for (let z = 0; z < 512; z++) p += e[i * 512 + z] * w[k * 512 + z]; return p }
  const vazio = []; for (let i = 0; i < n; i++) { const q = nomes.map((x, k) => pt(i, v, k) - vies[k]), m = Math.max(...q); let a = 0, b = 0; q.forEach((x, k) => { const y = Math.exp(100 * (x - m)); a += y; if (nomes[k] === '~nada') b += y }); vazio.push(b / a) }
  const ordem = [...vazio.keys()].sort((a, b) => vazio[a] - vazio[b]), dois = ordem.slice(0, 2), soma = new Float32Array(512); for (const i of dois) for (let z = 0; z < 512; z++) soma[z] += e[i * 512 + z] / dois.length
  const nt = Math.hypot(...soma) || 1
  nomes.forEach((x, k) => { const p = soma.reduce((a, y, z) => a + y * v[k * 512 + z], 0) - vies[k]; if (!(sim[x] > p)) sim[x] = Math.round(p * 1e4) / 1e4 })
  const mu = perfis ? perfis.v.subarray(perfis.v.length - 512) : null // tira o que todo desenho tem em comum
  for (let i = 0; i < 512; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + i | 0; curto[i % 128] += (s & 65536 ? 1 : -1) * (soma[i] / nt - (mu ? mu[i] : 0)) }
  const nc = Math.hypot(...curto) || 1, r = { sim, e: Array.from(curto, x => Math.round(x / nc * 300)), melhor: ordem[0], vazio: vazio[ordem[0]] }
  if (perfis) {
    const m = ordem[0], notas = {}; let ini = 0
    for (const [k, q, media] of perfis.grupos) { const x = []; for (let i = 0; i < q; i++) x.push(pt(m, perfis.v, ini + i)); ini += q; const M = Math.max(...x); notas[k] = (k.length === 1 ? M + Math.log(x.reduce((a, y) => a + Math.exp(100 * (y - M)), 0)) / 100 : M) - media }
    r.mulher = 1 / (1 + Math.exp(-100 * (notas.f - notas.m))); const cl = Object.entries(notas).filter(x => x[0].length > 1), M = Math.max(...cl.map(x => x[1])), t = cl.reduce((a, x) => a + Math.exp(100 * (x[1] - M)), 0); r.classes = Object.fromEntries(cl.map(([k, x]) => [k, Math.exp(100 * (x - M)) / t]))
  }
  return r
}
export const semelhanca = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.min(a[i], b[i]); return s }

// ─────────────────────────── página completa ───────────────────────────

/** motor = { detectar(tensor,w,h)→prob, reconhecer(tensor,W)→{dados,T,C}, alfabeto } */
/** Devolve ao balão a linha que escapou: no meio dele, ou logo abaixo de uma frase interrompida. */
function costurar(gs) {
  const cor = (a, b) => [0, 1, 2].reduce((s, k) => s + Math.abs(a.papel[k] - b.papel[k]), 0)
  for (let mudou = true; mudou;) {
    mudou = false
    busca: for (const a of gs) for (const b of gs) {
      if (a === b || cor(a, b) > 70 || Math.max(a.h, b.h) > Math.min(a.h, b.h) * 1.5) continue
      const sx = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), larg = Math.min(a.x1 - a.x0, b.x1 - b.x0), fim = a.linhas.at(-1).map(l => l.texto).join(' ').trim()
      const dentro = b.linhas.length < 3 && b.y0 > a.y0 && b.y1 < a.y1 && sx > larg * .7 && !a.linhas.some(f => f.some(l => Math.min(l.y1, b.y1) - Math.max(l.y0, b.y0) > a.h * .45))
      const vao = b.y0 - a.linhas.at(-1)[0].y1, segue = vao > -a.h * .4 && vao < a.h * (/-$/.test(fim) ? 1.7 : .55) && sx > larg * .5 && (/-$/.test(fim) || (b.linhas.length < 2 || vao < a.h * .3 && Math.abs(a.x0 + a.x1 - b.x0 - b.x1) < a.h * 1.6) && /[\p{L},]$/u.test(fim))
      if (!dentro && !segue) continue
      a.linhas = [...a.linhas, ...b.linhas].sort((p, q) => p[0].y0 - q[0].y0); for (const k of ['x0', 'y0']) a[k] = Math.min(a[k], b[k]); for (const k of ['x1', 'y1']) a[k] = Math.max(a[k], b[k])
      gs = gs.filter(g => g !== b); mudou = true; break busca
    }
  }
  return gs
}
export async function lerPagina(img, motor, { manga = false, aviso = () => {}, leve = false, prazo = Infinity } = {}) {
  const { width: W, height: H } = img, t0 = Date.now(), folga = () => !leve && Date.now() - t0 < prazo // sem folga, uma passada só por linha e sem procurar rostos
  aviso('Procurando balões')
  const det = tensorDetector(img, leve ? 1120 : 1280)
  let linhas = caixasDeLinha(await motor.detectar(det.t, det.w, det.h), det.w, det.h, W, H)
  linhas = linhas.filter(l => l.x1 - l.x0 > W * .008 && l.y1 - l.y0 > W * .006 && (l.y1 - l.y0) < (l.x1 - l.x0) * 3.2)
  medirVaos(linhas, img)
  const cols = acharColunas(linhas, W); linhas = cols ? cols.linhas : separarBaloes(linhas, img)
  let i = 0; const uma = async l => {
    if (++i % 4 === 0) aviso(`Lendo o texto: ${Math.round(i / linhas.length * 100)}%`)
    const ver = async c => { const r = await motor.reconhecer(...Object.values(tensorLinha(img, c))); return motor.posto ? lerComPalavras(r.dados, r.T, r.C, motor.alfabeto, motor.posto) : decodificar(r.dados, r.T, r.C, motor.alfabeto) }
    let m = await ver(leve && l.x1 - l.x0 > (l.y1 - l.y0) * 5 ? { ...l, larga: LEVE } : l)
    if (motor.posto && (folga() || m.conf < .8) && m.conf > .5 && (m.ruins || m.minimo < .6)) { // linha duvidosa: olha de novo, com outra folga
      const nota = x => x.conf - x.ruins * .12 + Math.min(x.minimo, .6) * .15, h = l.y1 - l.y0
      for (const [dy, dx] of [[.1, .12], [-.06, .05], [.2, .3]]) { const x = await ver({ ...l, y0: l.y0 - h * dy, y1: l.y1 + h * dy, x0: l.x0 - h * dx, x1: l.x1 + h * dx }); if (nota(x) > nota(m) + .01) m = { ...x, texto: comAcentos(x.texto, m.texto) }; if (!m.ruins && m.minimo > .75) break }
    }
    if (motor.posto && folga() && !(cols && m.conf > .96) && (!/[!?.,…-]$/.test(m.texto) || /\p{L} \p{L}/u.test(m.texto))) { // confere a pontuação com a letra um pouco mais larga
      const x = await ver({ ...l, larga: 1.18 }), a = m.texto.split(' '), b = x.texto.split(' '), so = w => w.toLowerCase().replace(/[^\p{L}\d]/gu, '')
      if (a.length === b.length && !x.ruins) m.texto = a.map((w, i) => so(w) === so(b[i]) && /[\p{L}\d]$/u.test(w) && /[\p{L}\d](?:[!?]+|\.{3}|…)$/u.test(b[i]) ? b[i] : w).join(' ')
    }
    Object.assign(l, m)
  }
  let prox = 0; await Promise.all(Array.from({ length: motor.pistas || 1 }, async () => { while (prox < linhas.length) await uma(linhas[prox++]) }))
  linhas = linhas.filter(l => l.conf > .55 && /[\p{L}\d?!…]/u.test(l.texto))
  if (cols) return { baloes: [], quadros: [], prosa: linhas.map(l => ({ s: l.texto.trim(), conf: l.conf, x0: l.x0 / W, y0: l.y0 / H, x1: l.x1 / W, y1: l.y1 / H, h: (l.y1 - l.y0) / H, col: l.col, faixa: l.faixa, larga: l.larga, lista: l.lista })), colunas: cols.n, lista: cols.lista }
  const p = redimensionar(img, Math.min(900, W), Math.round(H * Math.min(900, W) / W)), esc = p.width / W
  let quadros = acharQuadros(p)
  const grupos = costurar(agruparLinhas(linhas, img, p))
  const baloes = grupos.map(g => {
    const caixa = [g.x0 / W, g.y0 / H, g.x1 / W, g.y1 / H], forma = formaDoBalao(g, p, esc)
    const texto = g.linhas.map(f => f.map(l => l.texto.trim()).join(' ')).join('\n')
    const cru = g.linhas.map(f => f.map(l => (l.cru ?? l.texto).trim()).join(' ')).join('\n')
    const conf = g.linhas.flat().reduce((s, l) => s + l.conf * l.texto.length, 0) / Math.max(1, g.linhas.flat().reduce((s, l) => s + l.texto.length, 0))
    let q = -1, m = 0
    quadros.forEach((k, j) => { const v = inter(k, caixa) / area(caixa); if (v > m) { m = v; q = j } })
    const linhasCaixa = g.linhas.map(f => ({ caixa: [Math.min(...f.map(l => l.x0)) / W, Math.min(...f.map(l => l.y0)) / H, Math.max(...f.map(l => l.x1)) / W, Math.max(...f.map(l => l.y1)) / H], n: f.reduce((s, l) => s + l.texto.trim().length + 1, 0) }))
    return { caixa, forma, texto, cru, conf, linhasCaixa, dentro: m > .3, altura: g.h / H, quadro: m > .3 ? q : -1 }
  })
  const ordemQ = ordenar(quadros.map((c, j) => ({ c, j })), x => x.c, manga)
  const saida = [], areas = baloes.map(b => b.forma.caixa || b.caixa)
  for (const b of baloes) {
    if (b.forma.sat > 24 || !(b.forma.residuos >= 4)) continue
    const c = b.forma.caixa || b.caixa, par = bolhas(p, c, b.altura * p.height, baloes.map(z => z === b ? z.caixa : z.forma.caixa || z.caixa)); if (!par) continue
    const [g, k] = par, n = Math.hypot(k.x - g.x, k.y - g.y) || 1; b.forma.tipo = 'nuvem'; b.forma.bolhas = true; b.forma.rabicho = [k.x / p.width, k.y / p.height]; b.forma.dir = [(k.x - g.x) / n, (k.y - g.y) / n]
  }
  const soltos = baloes.filter(b => b.quadro < 0)
  // Texto fora de quadros (títulos, páginas sem moldura) vira um quadro próprio.
  for (const b of soltos) { const c = b.caixa; ordemQ.push({ c: [Math.max(0, c[0] - .04), Math.max(0, c[1] - .03), Math.min(1, c[2] + .04), Math.min(1, c[3] + .03)], j: -2, so: b }) }
  for (const { c, j, so } of soltos.length ? ordenar(ordemQ, x => x.c, manga) : ordemQ) {
    const aqui = so ? [so] : ordenar(baloes.filter(b => b.quadro === j), b => b.forma.caixa || b.caixa, manga)
    aqui.forEach(b => { const a = assinatura(p, b.forma, b.caixa, c, areas); saida.push({ ...b, quadro: c, visual: a?.v || null, foco: a?.foco || null }) })
  }
  for (const b of saida) if (b.forma.rabicho) escolherRabicho(b, baloes.filter(z => z !== b).map(z => z.forma.caixa || z.caixa), p)
  if (motor.reconhecerRosto && folga()) { aviso('Reconhecendo personagens'); const textos = baloes.map(b => b.caixa); for (const b of saida) if (b.forma.rabicho && !['legenda', 'solto', 'titulo'].includes(b.forma.tipo) && folga()) try { b.rosto = await olhar(img, b, b.quadro, motor, textos); if (b.rosto.vazio < .5) { const a = assinatura(p, b.forma, b.caixa, b.quadro, areas, b.rosto.alvo); b.foco = b.rosto.alvo.slice(0, 2); b.lado = b.rosto.alvo[2]; if (a) b.visual = a.v } } catch (e) { console.warn('rosto', e) } }
  for (const b of saida) if (b.forma.rabicho && !['legenda', 'solto', 'titulo'].includes(b.forma.tipo)) b.tracinhos = pontilhado(img, b, b.quadro, baloes.map(x => x.caixa))
  return { baloes: saida, quadros: ordemQ.filter(q => q.j >= 0).map(q => q.c) }
}

export const $ = id => document.getElementById(id)
export const el = (tag, props = {}, ...filhos) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k === 'class') n.className = v; else if (k.startsWith('on')) n[k] = v; else if (k === 'style') n.style.cssText = v; else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v) } n.append(...filhos.flat().filter(f => f !== null && f !== undefined && f !== false)); return n }
export const icone = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + n); s.append(u); return s }
let t; export function recado(s, ms = 3600) { const r = $('recado'); if ($('janela').open) $('janela').append(r); else document.body.append(r); r.textContent = s; r.hidden = false; clearTimeout(t); t = setTimeout(() => r.hidden = true, ms) }
export function janela(titulo, ...corpo) { const c = $('conteudo'); c.replaceChildren(el('h2', {}, titulo), ...corpo.flat().filter(Boolean)); c.scrollTop = 0; if (!$('janela').open) $('janela').showModal(); return c }
export const fechar = () => $('janela').open && $('janela').close()
export const pct = v => String(Math.round(v * 100) / 100).replace('.', ',')
export function baixar(blob, nome) {
  if (window.VozNativa?.salvar) { const f = new FileReader(); f.onload = () => window.VozNativa.salvar(nome, blob.type, f.result.split(',')[1]); f.readAsDataURL(blob); return }
  const u = URL.createObjectURL(blob); el('a', { href: u, download: nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000)
}
const PADRAO = { ritmo: 1, atuacao: 1, trilha: 0, escuro: .74, passos: 5, modo: 'quadro', auto: true, continuo: true }
export const op = { ...PADRAO, ...(() => { try { return JSON.parse(localStorage.getItem('vozhq.op') || '{}') } catch { return {} } })() }
export const guardarOp = () => localStorage.setItem('vozhq.op', JSON.stringify(op))
const CORES = ['#ff8f6b', '#7cc6ff', '#a6e06c', '#ffb3d1', '#c9a6ff', '#5fe0c5', '#ffd166', '#f29b9b', '#9fb8ff', '#e0c08a', '#8fe08f', '#ff9ff3']
export const corDe = n => { if (n === 'Narrador') return '#ffc91f'; let h = 5; for (const c of n) h = (h * 33 + c.charCodeAt(0)) >>> 0; return CORES[h % CORES.length] }

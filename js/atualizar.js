// VozHQ · Atualização com um clique.
import { VERSAO } from './guia.js'
export const SITE = 'https://demetriomarcelo1-star.github.io/vozhq/'
const pc = location.port === '47321', apk = !!window.VozNativa, casa = pc || apk ? SITE : new URL('../', import.meta.url).href
const maior = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false }
export let nova = null
/** Pergunta ao site qual é a versão mais recente. */
export async function procurar() { const r = await fetch(casa + 'versao.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw Error('Sem resposta do site'); const v = await r.json(); return nova = maior(v.versao, VERSAO) ? v : null }
/** Troca só os arquivos do app. Estante, vozes escolhidas e progresso ficam onde estão. */
export async function aplicar(avisar = () => {}) {
  if (apk) return 'apk'
  if (pc) { const r = await fetch('/api/atualizar', { method: 'POST', headers: { 'X-VozHQ': '1' } }); if (r.status === 405 || r.status === 404) return 'pc'; const j = await r.json(); if (!j.ok) throw Error(j.erro || 'Não consegui baixar'); location.reload(); return 'ok' }
  const v = nova || await (await fetch(casa + 'versao.json?t=' + Date.now(), { cache: 'no-store' })).json(), l = v.arquivos || []; let k = 0
  for (let i = 0; i < l.length; i += 6) { await Promise.all(l.slice(i, i + 6).map(async n => { const r = await fetch(casa + n, { cache: 'reload' }); if (!r.ok) throw Error('Arquivo ausente: ' + n); await r.arrayBuffer(); k++ })); avisar(k / l.length) }
  location.reload(); return 'ok'
}

// VozHQ · Nuvem: a estante no Google Drive da própria pessoa (15 GB grátis). O app só enxerga os arquivos que ele mesmo criou.
import * as banco from './banco.js'
import { el, recado } from './util.js'
const API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files', ESCOPO = 'https://www.googleapis.com/auth/drive.file'
// No app de Android, quem abre a conta é o Chrome; a resposta volta para o app (js/voltaapk.js e Main.java).
const apk = window.VozNativa
export const podeEntrar = !apk || (apk.casca?.() || 0) >= 3
const ler = () => { try { return JSON.parse(localStorage.getItem('vozhq.nuvem') || '{}') } catch { return {} } }
export let cfg = ler()
const gravar = m => { cfg = { ...cfg, ...m }; localStorage.setItem('vozhq.nuvem', JSON.stringify(cfg)) }
/** modo: 'aparelho' (só local) · 'ambos' (cópia nos dois) · 'nuvem' (só baixa quando abrir) */
export const modo = () => cfg.modo || 'aparelho'
export const mudarModo = m => gravar({ modo: m })
export const ligada = () => !!cfg.ligada
const valida = () => cfg.token && cfg.ate > Date.now() + 60000
let idPadrao = ''
try { idPadrao = (await (await fetch(new URL('../nuvem.json', import.meta.url))).json()).clientId || '' } catch {}
export const cliente = () => cfg.clientId || idPadrao
const volta = () => apk ? 'https://demetriomarcelo1-star.github.io/vozhq/' : location.origin + location.pathname.replace(/(?:segura\/)?(?:index\.html)?$/, '')
export const enderecoDeVolta = volta

// Tentativas dos últimos 20 minutos: dois toques seguidos não invalidam a resposta do primeiro.
const estados = () => { try { return JSON.parse(localStorage.getItem('vozhq.estados') || '[]').filter(x => Date.now() - x[1] < 12e5) } catch { return [] } }
export function entrar(clientId, calado) {
  if (clientId) gravar({ clientId: clientId.trim() }); if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(cliente())) throw Error('Falta o código do Google (termina em .apps.googleusercontent.com)')
  const estado = (apk ? 'apk' : '') + [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); if (apk) localStorage.setItem('vozhq.estados', JSON.stringify([[estado, Date.now()], ...estados()].slice(0, 6))); else sessionStorage.setItem('vozhq.estado', estado); gravar({ tentou: Date.now() })
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: cliente(), redirect_uri: volta(), response_type: 'token', scope: ESCOPO, state: estado, include_granted_scopes: 'false', ...(calado ? { prompt: 'none' } : {}), ...(cfg.conta && (calado || apk) ? { login_hint: cfg.conta } : {}) })
  location.assign(url); return url
}
export function sair() { const t = cfg.token; gravar({ ligada: false, token: '', ate: 0, conta: '', pasta: '', pendente: false }); if (t) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(() => {}) }
/** Lê a resposta do Google que volta no endereço da página. */
export function receber(hash = location.hash) {
  if (!/[#&](access_token|error)=/.test(hash)) return false
  const p = new URLSearchParams(hash.slice(1)), certo = p.get('state') && (apk ? estados().some(x => x[0] === p.get('state')) : p.get('state') === sessionStorage.getItem('vozhq.estado')); if (!apk) { sessionStorage.removeItem('vozhq.estado'); history.replaceState(null, '', volta()) } else if (certo) localStorage.removeItem('vozhq.estados'); if (!certo) return false
  if (p.get('error')) { gravar({ token: '', ate: 0, negado: true }); if (p.get('error') !== 'interaction_required' && p.get('error') !== 'login_required') recado('O Google não liberou o acesso', 6000); return false }
  if (!(p.get('scope') || '').includes('drive.file')) { recado('Marque a permissão do Google Drive para ligar a nuvem', 7000); return false }
  const nova = !cfg.ligada; gravar({ ligada: true, negado: false, token: p.get('access_token'), ate: Date.now() + (+p.get('expires_in') || 3600) * 1000, ...(modo() === 'aparelho' ? { modo: 'ambos' } : {}) }); return nova ? 'nova' : 'ok'
}
/** A autorização do Google dura uma hora; ao abrir o app, renova sem perguntar. */
export function renovar() { if (!apk && cfg.ligada && !valida() && navigator.onLine && cliente() && Date.now() - (cfg.tentou || 0) > 90000 && !location.hash) { entrar('', true); return true } return false }
const vencendo = () => (cfg.ate || 0) < Date.now() + 300000
/** Envios longos passam da hora de autorização: renova sem perguntar e o envio continua do ponto em que estava. */
function renovarNoMeio() { if (apk || !cfg.pendente || cfg.negado || !vencendo() || !navigator.onLine || Date.now() - (cfg.tentou || 0) < 90000) return false; entrar('', true); return true }
/** Chamada de tempos em tempos: retoma o envio que parou por falta de internet ou de autorização. */
export function retomar(h) { if (!cfg.ligada || !cfg.pendente || modo() === 'aparelho' || ocupada) return; if (h.livre() && renovarNoMeio()) return; if (pronta()) sincronizar(h) }
export const pronta = () => ligada() && valida() && navigator.onLine

async function pedir(url, o = {}) {
  if (!valida()) throw Object.assign(Error('Entre de novo na nuvem'), { login: true })
  for (let k = 0; ; k++) {
    let r; try { r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + cfg.token } }) } catch (e) { if (o.signal?.aborted) throw e; if (k < 4) { await new Promise(s => setTimeout(s, 1000 * 2 ** k)); continue } throw Object.assign(Error('A internet caiu. O envio continua quando ela voltar.'), { rede: true }) } if (r.ok || r.status === 308) return r
    if (r.status === 401) { gravar({ ate: 0 }); throw Object.assign(Error('Entre de novo na nuvem'), { login: true }) }
    const m = (await r.json().catch(() => ({}))).error; if (/storageQuota/.test(JSON.stringify(m || ''))) throw Object.assign(Error('O Google Drive está cheio'), { cheio: true })
    if ((r.status === 429 || r.status >= 500 || /rateLimit/i.test(JSON.stringify(m || ''))) && k < 4) { await new Promise(s => setTimeout(s, 800 * 2 ** k)); continue } throw Error('Google Drive: ' + (m?.message || r.status))
  }
}
const js = async (u, o) => (await pedir(u, o)).json()
let pastaId
/** Endereço da pasta VozHQ no Google Drive, já na conta certa. Antes da primeira sincronização, procura pelo nome. */
export const enderecoPasta = () => 'https://drive.google.com/drive/' + (cfg.pasta ? 'folders/' + encodeURIComponent(cfg.pasta) + '?' : 'search?q=VozHQ&') + (cfg.conta ? 'authuser=' + encodeURIComponent(cfg.conta) : '')
async function pasta() { if (pastaId) return pastaId; const q = "appProperties has { key='vozhq' and value='pasta' } and trashed=false", l = await js(API + '?' + new URLSearchParams({ q, fields: 'files(id)', orderBy: 'createdTime' })); pastaId = l.files[0]?.id || (await js(API + '?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'VozHQ', mimeType: 'application/vnd.google-apps.folder', appProperties: { vozhq: 'pasta' } }) })).id; gravar({ pasta: pastaId }); return pastaId }
async function lista() { const p = await pasta(), out = []; let t = ''; do { const r = await js(API + '?' + new URLSearchParams({ q: `'${p}' in parents and trashed=false`, fields: 'nextPageToken,files(id,name,size,appProperties)', pageSize: '1000', orderBy: 'createdTime', ...(t ? { pageToken: t } : {}) })); out.push(...r.files); t = r.nextPageToken } while (t); return out }
async function enviar(blob, nome, props, id, andamento) { // envio em partes: aguenta revistas grandes e quedas curtas
  const corpo = id ? {} : { name: nome, parents: [await pasta()], appProperties: props }, r = await pedir((id ? UP + '/' + id : UP) + '?uploadType=resumable&fields=id', { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json', 'X-Upload-Content-Type': blob.type || 'application/octet-stream' }, body: JSON.stringify(corpo) }), url = r.headers.get('Location'), P = 8 << 20
  if (!blob.size) throw Error('Arquivo vazio'); for (let i = 0; i < blob.size;) { const f = Math.min(blob.size, i + P), q = await pedir(url, { method: 'PUT', headers: { 'Content-Range': `bytes ${i}-${f - 1}/${blob.size}` }, body: blob.slice(i, f) }); if (q.status !== 308) return (await q.json()).id; const g = /-(\d+)$/.exec(q.headers.get('Range') || ''); i = g ? +g[1] + 1 : f; andamento?.(i / blob.size) }
}
const baixar = async id => (await pedir(`${API}/${id}?alt=media`)).blob()

/** Funde duas versões da mesma obra: vale a leitura mais recente. */
export function fundir(a, b) { if (!a) return b; if (!b) return a; const n = (b.mexida || b.visto || 0) > (a.mexida || a.visto || 0) ? { ...a, ...b } : { ...b, ...a }; n.elenco = { ...(n === a ? b.elenco : a.elenco), ...n.elenco }; return n }
const publico = ({ caminho, sumiu, demo, so, ...o }) => ({ ...o, elenco: Object.fromEntries(Object.entries(o.elenco || {}).map(([k, { foto, ...v }]) => [k, v])), memoria: undefined })

let ocupada = null, denovo = false
/** Sincroniza. h = { obras(), arquivoDe(o), repetida(o), salvar(o), extra(), receberExtra(x), avisar(s), desenhar() } */
export function sincronizar(h) {
  if (!pronta() || modo() === 'aparelho') return Promise.resolve(false); if (ocupada) { denovo = true; return ocupada }
  return ocupada = (async () => {
    gravar({ pendente: true }); if (!cfg.conta) gravar({ conta: (await js('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)').catch(() => ({}))).user?.emailAddress || '' })
    h.avisar('Conferindo a nuvem'); const arquivos = await lista(), est = arquivos.find(f => f.appProperties?.vozhq === 'estante'), mapa = new Map(arquivos.filter(f => f.appProperties?.vozhq === 'obra').map(f => [f.appProperties.obra, f])), capas = new Map(arquivos.filter(f => f.appProperties?.vozhq === 'capa').map(f => [f.appProperties.obra, f]))
    const nuvem = est ? JSON.parse(await (await baixar(est.id)).text()) : { obras: [], fora: {} }, fora = { ...nuvem.fora, ...(await banco.ler('geral', 'foraNuvem') || {}) }, meus = new Map(h.obras().filter(o => !o.demo && !o.nativa).map(o => [o.id, o]))
    for (const r of nuvem.obras) { // de lá para cá
      if (fora[r.id] && fora[r.id] > (r.adicionada || 0)) continue; const eu = meus.get(r.id); if (!eu && !mapa.has(r.id)) continue
      if (!eu) { const rep = h.repetida(r); if (rep) { Object.assign(rep, fundir(rep, { ...r, id: rep.id, arquivo: rep.arquivo, tamanho: rep.tamanho })); await h.salvar(rep); continue } const n = { ...r, elenco: r.elenco || {}, so: true }; meus.set(r.id, n); await h.salvar(n, true) }
      else { const f = fundir(eu, r); if (f.pagina !== eu.pagina || f.visto !== eu.visto || f.lido !== eu.lido || f.titulo !== eu.titulo || f.pub?.d !== eu.pub?.d) { const { memoria, caminho, so } = eu; Object.assign(eu, f, { memoria, caminho, so }); await h.salvar(eu) } }
    }
    await banco.salvar('geral', 'naNuvem', Object.fromEntries([...mapa].map(([k, f]) => [k, f.id]))); if (nuvem.extra) await h.receberExtra(nuvem.extra); h.desenhar(); h.chegou?.()
    // as capas vêm depois da lista, seis por vez; se uma falhar, fica para a próxima
    const semCapa = []; for (const id of meus.keys()) if (capas.has(id) && !await banco.ler('capas', id)) semCapa.push(id)
    let nc = 0; const totalCapas = semCapa.length; await Promise.all(Array.from({ length: 6 }, async () => { for (let id; id = semCapa.shift();) { try { await banco.salvar('capas', id, await baixar(capas.get(id).id)) } catch (e) { if (e.login) throw e; console.warn('capa', e.message) } nc++; h.avisar(`Baixando as capas: ${nc} de ${totalCapas}`); if (nc % 12 === 0) h.desenhar() } })); if (totalCapas) h.desenhar()
    for (const [id, q] of Object.entries(fora)) if (mapa.has(id) && !meus.has(id)) { for (const f of [mapa.get(id), capas.get(id)]) if (f) await pedir(`${API}/${f.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"trashed":true}' }); mapa.delete(id) }
    let estId = est?.id; const falta = [...meus.values()].filter(o => !mapa.has(o.id) && !o.so); let k = 0
    for (const o of falta) { // daqui para lá
      if (h.livre() && renovarNoMeio()) return false; k++; const f = await h.arquivoDe(o).catch(() => null); if (!f) continue; const rot = `Enviando ${k} de ${falta.length}: ${o.titulo}`; h.avisar(rot); const id = await enviar(f, o.arquivo || o.titulo, { vozhq: 'obra', obra: o.id }, null, p => h.avisar(rot + ' · ' + Math.round(p * 100) + '%')); mapa.set(o.id, { id }); const c = await banco.ler('capas', o.id); if (c) await enviar(c, 'capa.jpg', { vozhq: 'capa', obra: o.id }); await estante()
    }
    for (const [id, o] of meus) if (mapa.has(id) && !capas.has(id) && !falta.includes(o)) { const c = await banco.ler('capas', id); if (c) await enviar(c, 'capa.jpg', { vozhq: 'capa', obra: id }) }
    async function estante() { const v = h.obras().filter(o => !o.demo && !o.nativa && mapa.has(o.id)).map(publico), b = new Blob([JSON.stringify({ v: 1, em: Date.now(), obras: v, fora, extra: await h.extra() })], { type: 'application/json' }); estId = await enviar(b, 'estante.json', { vozhq: 'estante' }, estId) || estId }
    await estante(); await banco.salvar('geral', 'naNuvem', Object.fromEntries([...mapa].map(([k, f]) => [k, f.id])))
    if (modo() === 'nuvem') for (const [id, o] of meus) if (mapa.has(id) && !o.caminho && await banco.ler('arquivos', id) && (Date.now() - (o.visto || 0) > 6048e5)) { await banco.apagar('arquivos', id); o.so = true; await h.salvar(o) } // libera espaço do que não foi aberto na última semana
    gravar({ ultima: Date.now(), pendente: false }); return true
  })().catch(e => { console.warn('nuvem', e); h.falhou?.(e); if (!e.login && !e.rede) gravar({ pendente: false }); if (!e.login || cfg.negado) recado(e.message, 6000); return false }).finally(() => { ocupada = null; h.avisar(''); h.desenhar(); if (denovo) { denovo = false; sincronizar(h) } })
}
// Baixa em pedaços guardados no aparelho: se a internet cair ou o app fechar, continua de onde parou, e a memória não enche.
const PEDACO = 6 << 20, trazendo = new Map()
async function baixarEmPartes(id, chave, diz) {
  const tam = +(await js(`${API}/${id}?fields=size`)).size || 0, partes = [], nome = i => `parte:${chave}:${tam}:${i}`
  if (!tam) return baixar(id)
  for (let i = 0; i * PEDACO < tam; i++) {
    const ini = i * PEDACO, fim = Math.min(tam, ini + PEDACO) - 1; let b = await banco.ler('geral', nome(i)).catch(() => null)
    for (let k = 0; !b || b.size !== fim - ini + 1; k++) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 90000)
      try {
        const r = await pedir(`${API}/${id}?alt=media`, { headers: { Range: `bytes=${ini}-${fim}` }, signal: c.signal }); b = await r.blob()
        if (b.size === tam && tam > PEDACO) { diz?.(1); return b } // veio inteiro de uma vez
        if (b.size !== fim - ini + 1) throw Error('pedaço incompleto')
      } catch (e) { b = null; if (e.login || /^Google Drive:/.test(e.message)) throw e; if (k > 2) throw Object.assign(Error('A internet está falhando. Tente de novo: o que já baixou fica guardado.'), { rede: true }) } finally { clearTimeout(t) }
      if (b) await banco.salvar('geral', nome(i), b).catch(() => {})
    }
    partes.push(b); diz?.((fim + 1) / tam)
  }
  return new Blob(partes)
}
const limparPartes = chave => banco.apagarFaixa('geral', `parte:${chave}:`).catch(() => {})
/** Busca na nuvem o arquivo de uma obra que não está neste aparelho e guarda para ler offline. diz(0 a 1) mostra o andamento. */
export function trazer(o, diz) {
  if (trazendo.has(o.id)) { const t = trazendo.get(o.id); if (diz) t.diz.push(diz); return t.p }
  const t = { diz: diz ? [diz] : [] }; trazendo.set(o.id, t); return t.p = (async () => {
    const achar = async () => (await lista()).find(f => f.appProperties?.obra === o.id && f.appProperties.vozhq === 'obra')?.id, falta = () => Error('Este arquivo não está na nuvem. Abra o VozHQ no aparelho em que ele está e deixe o envio terminar'), anda = v => t.diz.forEach(f => f(v))
    let id = (await banco.ler('geral', 'naNuvem') || {})[o.id], b; if (!id) id = await achar(); if (!id) throw falta()
    try { b = await baixarEmPartes(id, o.id, anda) } catch (e) { if (!/not found/i.test(e.message)) throw e; const novo = await achar(); if (!novo || novo === id) throw falta(); b = await baixarEmPartes(novo, o.id, anda) }
    try { await banco.salvar('arquivos', o.id, b) } catch (e) { console.warn('guardar', e); b.semEspaco = true; return b } // sem espaço: lê agora, mesmo sem guardar
    await limparPartes(o.id); return await banco.ler('arquivos', o.id) || b
  })().finally(() => trazendo.delete(o.id))
}

// VozHQ · Buscar no meu Drive: a pessoa navega pelos próprios arquivos e escolhe o que trazer para a estante.
// Autorização à parte, só de leitura, pedida só ao tocar no botão. Vale até uma hora e some ao fechar a aba.
import { el, icone, janela, fechar, recado } from './util.js'
import { ACEITOS } from './arquivos.js'
const API = 'https://www.googleapis.com/drive/v3/files', LER = 'https://www.googleapis.com/auth/drive.readonly', K = 'vozhq.ledrive'
const PASTA = 'application/vnd.google-apps.folder', ATALHO = 'application/vnd.google-apps.shortcut', DOC = 'application/vnd.google-apps.document', DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const TIPOS = { 'application/pdf': '.pdf', 'application/epub+zip': '.epub', [DOCX]: '.docx', 'text/plain': '.txt', 'application/zip': '.zip', 'application/x-cbz': '.cbz', 'application/vnd.comicbook+zip': '.cbz', 'application/x-cbr': '.cbr', 'application/vnd.comicbook-rar': '.cbr' }
const passe = () => { try { return JSON.parse(sessionStorage.getItem(K) || '{}') } catch { return {} } }
export const pronto = () => (passe().ate || 0) > Date.now() + 30000
const volta = () => location.origin + location.pathname.replace(/(?:segura\/)?(?:index\.html)?$/, '')
export function entrar(cliente, conta) {
  const estado = 'le' + [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('vozhq.estadole', estado)
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: cliente, redirect_uri: volta(), response_type: 'token', scope: LER, state: estado, include_granted_scopes: 'false', ...(conta ? { login_hint: conta } : {}) }))
}
/** Resposta do Google a este pedido (o da nuvem é outro). true = pode abrir a busca. */
export function receber() {
  const p = new URLSearchParams(location.hash.slice(1)), e = p.get('state') || ''; if (!e.startsWith('le')) return false
  const certo = e === sessionStorage.getItem('vozhq.estadole'); sessionStorage.removeItem('vozhq.estadole'); history.replaceState(null, '', volta())
  if (!certo) return false; if (p.get('error') || !(p.get('scope') || '').includes('drive.readonly')) { recado('O Google não liberou a leitura do seu Drive. Nada foi mudado.', 7000); return false }
  sessionStorage.setItem(K, JSON.stringify({ t: p.get('access_token'), ate: Date.now() + (+p.get('expires_in') || 3600) * 1000 })); return true
}
async function pedir(url) {
  for (let k = 0; ; k++) {
    let r; try { r = await fetch(url, { headers: { Authorization: 'Bearer ' + passe().t } }) } catch { if (k < 3) { await new Promise(s => setTimeout(s, 900 * 2 ** k)); continue } throw Error('Sem internet para ler o Drive') }
    if (r.ok) return r; if (r.status === 401) { sessionStorage.removeItem(K); throw Object.assign(Error('A autorização do Google venceu. Entre de novo.'), { login: true }) }
    const m = (await r.json().catch(() => ({}))).error, tx = JSON.stringify(m || ''); if ((r.status === 429 || r.status >= 500 || /rateLimit/i.test(tx)) && k < 3) { await new Promise(s => setTimeout(s, 900 * 2 ** k)); continue }
    throw Error(/exportSizeLimit/.test(tx) ? 'documento grande demais para o Google converter' : 'Google Drive: ' + (m?.message || r.status))
  }
}
/** Nome com extensão que o app entende, ou '' se não dá para ler. */
const nomeUtil = f => f.mimeType === DOC ? f.name.replace(/\.docx?$/i, '') + '.docx' : ACEITOS.test(f.name) ? f.name : TIPOS[f.mimeType] ? f.name + TIPOS[f.mimeType] : ''
async function listar(q, limite = 1e4) {
  const out = []; let t = ''
  do { const r = await (await pedir(API + '?' + new URLSearchParams({ q: q + ' and trashed=false', fields: 'nextPageToken,files(id,name,size,mimeType,shortcutDetails)', pageSize: '500', orderBy: 'folder,name_natural', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true', ...(t ? { pageToken: t } : {}) }))).json(); out.push(...r.files); t = r.nextPageToken } while (t && out.length < limite)
  return out.map(f => f.mimeType === ATALHO && f.shortcutDetails?.targetId ? { ...f, id: f.shortcutDetails.targetId, mimeType: f.shortcutDetails.targetMimeType, size: undefined } : f).map(f => ({ id: f.id, nome: f.name, tam: +f.size || 0, mime: f.mimeType, pasta: f.mimeType === PASTA, util: f.mimeType === PASTA ? '' : nomeUtil(f) })).filter(f => f.pasta || f.util)
}
const item = (f, cam = '') => ({ nome: cam + f.util.replace(/\//g, '-'), ler: async () => (await pedir(API + '/' + encodeURIComponent(f.id) + (f.mime === DOC ? '/export?mimeType=' + encodeURIComponent(DOCX) : '?alt=media&supportsAllDrives=true'))).blob() })
/** Pasta inteira, com as subpastas; atalhos que apontam para trás não dão volta. */
async function andar(f, cam, vistas, avisar) {
  if (vistas.has(f.id) || vistas.size > 3000) return []; vistas.add(f.id); const out = [], aqui = cam + f.nome.replace(/\//g, '-') + '/'
  for (const x of await listar(`'${f.id}' in parents`)) { if (x.pasta) out.push(...await andar(x, aqui, vistas, avisar)); else out.push(item(x, aqui)); avisar(out.length) } return out
}
const mega = n => !n ? '' : n > 1048576 ? Math.round(n / 1048576) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'
const RAIZES = [{ id: 'root', nome: 'Meu Drive' }, { id: '*', nome: 'Compartilhados comigo' }]
export function abrir(importar, entrarDeNovo) {
  let trilha = [RAIZES[0]], vez = 0; const sel = new Map()
  const lista = el('ul', { class: 'drive', 'aria-label': 'Arquivos do Drive' }), rumo = el('div', { class: 'rumo' }), busca = el('input', { type: 'search', id: 'driveBusca', placeholder: 'Procurar no Drive inteiro', 'aria-label': 'Procurar no Drive inteiro', autocomplete: 'off' })
  const botao = el('button', { class: 'cheio', id: 'driveTrazer', disabled: true, onclick: trazer }, 'Trazer para a estante')
  const contar = () => { const n = sel.size; botao.disabled = !n; botao.textContent = n ? `Trazer ${n} para a estante` : 'Trazer para a estante' }
  const falhou = e => { console.warn('drive', e); lista.replaceChildren(el('li', { class: 'vazio' }, e.message, e.login ? el('button', { class: 'cheio', onclick: entrarDeNovo }, 'Entrar com o Google') : el('button', { class: 'linha', onclick: () => mostrar() }, 'Tentar de novo'))) }
  const linha = f => el('li', {}, el('label', {}, el('input', { type: 'checkbox', checked: sel.has(f.id), 'aria-label': (f.pasta ? 'Pasta inteira ' : '') + f.nome, onchange: e => { e.target.checked ? sel.set(f.id, f) : sel.delete(f.id); contar() } }), f.pasta ? null : el('span', {}, f.nome, el('small', {}, [f.util.split('.').pop().toUpperCase(), mega(f.tam)].filter(Boolean).join(' · ')))),
    f.pasta ? el('button', { class: 'entra', onclick: () => { trilha.push(f); busca.value = ''; mostrar() } }, el('span', {}, f.nome, el('small', {}, 'Pasta')), icone('dir')) : null)
  async function mostrar() {
    const eu = ++vez, t = busca.value.trim(), fim = trilha.at(-1); lista.replaceChildren(el('li', { class: 'vazio' }, 'Abrindo…'))
    rumo.replaceChildren(...(t ? [el('b', {}, 'Resultados')] : trilha.length > 1 ? trilha.map((p, i) => i < trilha.length - 1 ? el('button', { class: 'linha', onclick: () => { trilha = trilha.slice(0, i + 1); mostrar() } }, p.nome) : el('b', {}, p.nome)) : RAIZES.map(r => el('button', { class: 'linha', 'aria-pressed': r === fim, onclick: () => { trilha = [r]; mostrar() } }, r.nome))))
    try { const l = await listar(t ? `name contains '${t.replace(/[\\']/g, '\\$&')}'` : fim.id === '*' ? 'sharedWithMe=true' : `'${fim.id}' in parents`, t ? 200 : 1e4); if (eu !== vez) return; lista.replaceChildren(...(l.length ? l.map(linha) : [el('li', { class: 'vazio' }, t ? 'Nada com esse nome que o app consiga ler.' : 'Nenhuma pasta nem arquivo de leitura aqui.')])) } catch (e) { if (eu === vez) falhou(e) }
  }
  async function trazer() {
    botao.disabled = true; const out = [], vistas = new Set()
    try { for (const f of sel.values()) f.pasta ? out.push(...await andar(f, '', vistas, n => botao.textContent = `Olhando as pastas: ${out.length + n}`)) : out.push(item(f)) } catch (e) { contar(); return falhou(e) }
    if (!out.length) { contar(); return recado('Não achei arquivos de leitura nessa seleção', 5000) } fechar(); importar(out)
  }
  let tb; busca.oninput = () => { clearTimeout(tb); tb = setTimeout(mostrar, 450) }
  janela('Buscar no meu Drive', busca, rumo, lista, el('div', { class: 'pe fixo' }, botao), el('p', { class: 'fraco' }, 'Marque arquivos ou pastas inteiras. O app só lê: nada é mudado nem apagado no seu Drive.')); mostrar()
}

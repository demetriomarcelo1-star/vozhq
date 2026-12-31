// VozHQ · Envio direto: a revista vai de um aparelho para o outro (WebRTC, cifrado), por QR code ou código digitado.
// O ponto de encontro (servidor público do PeerJS) só apresenta os dois e nunca recebe o arquivo nem o código.
// Antes de sair qualquer byte, cada lado prova que tem o código, assinando as impressões digitais da ligação: ninguém se mete no meio.
import { el, icone, janela, fechar, recado, baixar } from './util.js'
import { ACEITOS } from './arquivos.js'
import { SITE } from './atualizar.js'
const PONTO = () => localStorage.getItem('vozhq.ponto') || 'wss://0.peerjs.com/', GELO = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PEDACO = 65536
const novoCodigo = () => { let s = ''; while (s.length < 10) for (const x of crypto.getRandomValues(new Uint8Array(16))) if (x < 248 && s.length < 10) s += LETRAS[x % 31]; return s }
const limpar = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), bonito = c => c.slice(0, 5) + '-' + c.slice(5)
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
/** Do código saem o endereço no ponto de encontro e a chave das provas; um não revela o outro. */
async function segredo(codigo) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(codigo), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('vozhq-direto-1'), iterations: 250000 }, k, 512)
  const chave = await crypto.subtle.importKey('raw', b.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return { id: 'vozhq' + hex(b.slice(0, 16)), provar: async (lado, de, para) => hex(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode([lado, digital(de), digital(para)].join('|')))) }
}
const digital = d => (d.sdp.match(/^a=fingerprint:.+$/gmi) || []).map(x => x.trim().toLowerCase()).sort().join()
const cartao = (pc, con) => ({ sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }, type: 'data', connectionId: con, label: con, reliable: true, serialization: 'raw' })
/** Ligação com o ponto de encontro, refeita sozinha enquanto a janela estiver aberta. */
function encontro(id, aoReceber, aoMudar) {
  const token = hex(crypto.getRandomValues(new Uint8Array(8))); let ws, bate, fim = false, falhas = 0
  const ligar = () => {
    ws = new WebSocket(PONTO() + 'peerjs?' + new URLSearchParams({ key: 'peerjs', id, token, version: '1.5.4' }))
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch { return } if (m.type === 'OPEN') { falhas = 0; clearInterval(bate); bate = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); aoMudar(true) } else aoReceber(m) }
    ws.onclose = () => { clearInterval(bate); if (fim) return; aoMudar(false, ++falhas); setTimeout(() => fim || ligar(), Math.min(8000, 700 * 2 ** falhas)) }
  }
  ligar(); return { mandar: (type, dst, payload) => ws.readyState === 1 && ws.send(JSON.stringify({ type, dst, payload })), fechar() { fim = true; clearInterval(bate); ws.close() } }
}
const reunir = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 3000); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && (clearTimeout(t), ok())) })
const acordada = async () => { try { return await navigator.wakeLock?.request('screen') } catch { return null } }
const mega = n => n > 1048576 ? (n / 1048576).toFixed(n > 1e7 ? 0 : 1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'
const presente = n => n.isConnected && document.getElementById('janela').open
/** Chama `fim` quando a janela fecha ou troca de conteúdo. */
const enquanto = (n, fim) => { const t = setInterval(() => { if (!presente(n)) { clearInterval(t); fim() } }, 500) }

async function despachar(canal, g, s, pc, avisar) {
  canal.binaryType = 'arraybuffer'; canal.bufferedAmountLowThreshold = 1048576
  let resposta; const ouvir = () => new Promise((ok, no) => { resposta = ok; canal.addEventListener('close', () => no(Error('O outro aparelho saiu')), { once: true }) }); canal.onmessage = e => resposta?.(e.data)
  if (await ouvir() !== await s.provar('recebe', pc.remoteDescription, pc.localDescription)) throw Error('O outro aparelho não tem este código')
  const vai = ouvir(); canal.send(JSON.stringify({ prova: await s.provar('envia', pc.localDescription, pc.remoteDescription), nome: g.name, tamanho: g.size, tipo: g.type })); if (await vai !== 'vai') throw Error('O outro aparelho não aceitou')
  const luz = await acordada(); try {
    const chegou = ouvir(); chegou.catch(() => {})
    for (let i = 0; i < g.size; i += 4194304) { const b = await g.slice(i, i + 4194304).arrayBuffer()
      for (let j = 0; j < b.byteLength; j += PEDACO) { if (canal.bufferedAmount > 4194304) await Promise.race([new Promise(r => canal.addEventListener('bufferedamountlow', r, { once: true })), chegou]); if (canal.readyState !== 'open') throw Error('A ligação caiu'); canal.send(b.slice(j, j + PEDACO)) } avisar((i + b.byteLength - canal.bufferedAmount) / g.size) }
    await chegou; avisar(1)
  } finally { luz?.release() }
}
/** Janela de envio: QR, código e os outros caminhos. `g` é o arquivo já com o nome certo. */
export async function enviar(g, titulo, voltar) {
  const codigo = novoCodigo(), elo = SITE + '#receber=' + codigo, quadro = el('div', { class: 'qr qrvivo', role: 'img', 'aria-label': 'QR code para receber esta cópia' }), estado = el('p', { class: 'estadoenvio', role: 'status' }, 'Preparando o código…'), barra = el('progress', { max: 1, value: 0, hidden: true, 'aria-label': 'Envio' })
  const salvar = () => { baixar(g, g.name); recado('Cópia salva. Mande por cabo, pendrive ou e-mail.', 6000) }
  const menu = navigator.canShare?.({ files: [g] }) && !window.VozNativa ? el('button', { class: 'linha', onclick: async () => { try { await navigator.share({ files: [g], title: titulo }) } catch (e) { if (e.name !== 'AbortError') recado('Este aparelho não deixou enviar por outro app. Use “Salvar o arquivo”.', 6000) } } }, 'WhatsApp, e-mail e outros') : null
  janela('Enviar uma cópia', el('p', {}, el('b', {}, titulo), ' · ' + mega(g.size)), el('p', {}, 'Aponte a câmera do outro aparelho para o código.'), quadro, el('p', { class: 'codigo' }, bonito(codigo)), estado, barra,
    el('p', { class: 'fraco' }, 'Sem câmera? No outro aparelho, abra o VozHQ, toque em Outras formas, em “Receber de outro aparelho” e digite o código acima. Deixe esta janela aberta até terminar. A sua revista continua aqui.'),
    el('h3', {}, 'Outros modos'), el('div', { class: 'pe' }, menu, el('button', { class: 'linha', onclick: salvar }, 'Salvar o arquivo'), voltar ? el('button', { class: 'linha', onclick: voltar }, 'Voltar') : null))
  let ponto; const pcs = new Set(); enquanto(quadro, () => { ponto?.fechar(); for (const p of pcs) p.close() })
  try {
    const { default: qrcode } = await import('../../vendor/qrcode.mjs'), q = qrcode(0, 'M'); q.addData(elo); q.make(); quadro.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true })
    if (!self.RTCPeerConnection || !crypto.subtle) throw Error('Este navegador não faz envio direto. Use um dos outros modos.')
    const s = await segredo(codigo); if (!presente(quadro)) return
    ponto = encontro(s.id, async m => {
      if (m.type !== 'OFFER' || !m.payload?.sdp) return
      const pc = new RTCPeerConnection(GELO); pcs.add(pc)
      pc.ondatachannel = ({ channel }) => { const ir = async () => { barra.hidden = false; estado.textContent = 'Conectado. Esperando o outro aparelho aceitar.'
        try { await despachar(channel, g, s, pc, p => { barra.value = p; estado.textContent = `Enviando · ${Math.round(p * 100)}%` }); estado.textContent = 'Entregue. O código continua valendo enquanto esta janela estiver aberta.' } catch (e) { barra.hidden = true; estado.textContent = e.message + '. É só ler o código de novo.' } finally { setTimeout(() => { pc.close(); pcs.delete(pc) }, 1500) } }; ir() }
      try { await pc.setRemoteDescription({ type: 'offer', sdp: m.payload.sdp.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await reunir(pc); ponto.mandar('ANSWER', m.src, cartao(pc, m.payload.connectionId)) } catch (e) { console.warn('direto', e); pc.close(); pcs.delete(pc) }
    }, (ok, n) => { if (!barra.hidden) return; estado.textContent = ok ? 'Pronto. Esperando o outro aparelho.' : n > 2 ? 'Sem contato com a internet para o envio direto. Continuo tentando; os outros modos funcionam.' : 'Ligando…' })
  } catch (e) { console.warn('direto', e); estado.textContent = e.message }
}

/** Do outro lado: pega a cópia e pergunta onde guardar. */
export function receber(codigo, importar) {
  codigo = limpar(codigo); if (codigo.length !== 10) return digitar(importar, codigo ? 'O código tem 10 letras e números.' : '')
  const estado = el('p', { class: 'estadoenvio', role: 'status' }, 'Procurando o outro aparelho…'), barra = el('progress', { max: 1, value: 0, hidden: true, 'aria-label': 'Recebimento' }), pe = el('div', { class: 'pe' }), quem = el('p', {}, 'Deixe o código aberto no aparelho que está enviando.')
  janela('Receber uma cópia', quem, estado, barra, pe); let ponto, pc, vivo = true, t; const parar = () => { vivo = false; clearTimeout(t); ponto?.fechar(); pc?.close() }; enquanto(estado, parar)
  const falhou = s => { if (!vivo) return; parar(); barra.hidden = true; estado.textContent = s; pe.replaceChildren(el('button', { class: 'cheio', onclick: () => receber(codigo, importar) }, 'Tentar de novo'), el('button', { class: 'linha', onclick: () => digitar(importar) }, 'Digitar outro código')) }
  const semLigacao = 'Não consegui ligar os dois aparelhos. Ponha os dois no mesmo Wi-Fi e confira se o código ainda está aberto no outro.'
  ;(async () => {
    if (!self.RTCPeerConnection || !crypto.subtle) throw Error('Este navegador não recebe envio direto. Abra o link no Chrome ou no Safari.')
    const s = await segredo(codigo); if (!vivo) return; t = setTimeout(() => falhou(semLigacao), 35000)
    pc = new RTCPeerConnection(GELO); const canal = pc.createDataChannel('revista'); canal.binaryType = 'arraybuffer'; let meta, partes = [], blocos = [], n = 0, noBloco = 0, luz, visto = 0, pronto = false
    canal.onmessage = async e => {
      if (!meta) { clearTimeout(t); try { meta = JSON.parse(e.data) } catch { return falhou('O outro aparelho mandou algo que não entendi.') } if (meta.prova !== await s.provar('envia', pc.remoteDescription, pc.localDescription)) return falhou('Não deu para confirmar o outro aparelho. Leia o código de novo.'); meta.nome = String(meta.nome).split(/[\\/]/).pop().slice(0, 180); meta.tamanho = +meta.tamanho || 0
        if (!ACEITOS.test(meta.nome) || !meta.tamanho) return falhou('Este arquivo não é uma revista, um livro nem um documento que o app abra.')
        quem.replaceChildren(el('b', {}, meta.nome), ' · ' + mega(meta.tamanho)); estado.textContent = 'Encontrei. Quer receber esta cópia?'
        return pe.replaceChildren(el('button', { class: 'cheio', onclick: async () => { pe.replaceChildren(); barra.hidden = false; estado.textContent = 'Recebendo…'; canal.send('vai'); luz = await acordada() } }, 'Receber'), el('button', { class: 'linha', onclick: fechar }, 'Não quero')) }
      if (typeof e.data === 'string' || pronto) return
      partes.push(e.data); n += e.data.byteLength; noBloco += e.data.byteLength; if (noBloco > 8e6) { blocos.push(new Blob(partes)); partes = []; noBloco = 0 }
      if (performance.now() - visto > 120) { visto = performance.now(); barra.value = n / meta.tamanho; estado.textContent = `Recebendo · ${Math.round(n / meta.tamanho * 100)}%` }
      if (n < meta.tamanho) return; pronto = true; luz?.release(); if (n !== meta.tamanho) return falhou('A cópia chegou diferente do original.')
      canal.send('chegou'); const f = new File([...blocos, ...partes], meta.nome, { type: meta.tipo || '' }); blocos = partes = []; barra.value = 1; estado.textContent = 'Chegou inteira.'
      pe.replaceChildren(el('button', { class: 'cheio', onclick: () => { fechar(); importar([{ nome: f.name, f }]) } }, 'Pôr na minha estante'), el('button', { class: 'linha', onclick: () => baixar(f, f.name) }, 'Salvar o arquivo'))
    }
    canal.onopen = async () => canal.send(await s.provar('recebe', pc.localDescription, pc.remoteDescription))
    canal.onclose = () => { luz?.release(); if (!pronto) falhou(meta ? 'A ligação caiu antes do fim. Deixe as duas telas acesas.' : semLigacao) }
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && !pronto) falhou(semLigacao) }
    await pc.setLocalDescription(await pc.createOffer()); await reunir(pc); if (!vivo) return
    const bilhete = cartao(pc, 'dc_' + hex(crypto.getRandomValues(new Uint8Array(8)))); let respondeu = false, rep
    ponto = encontro('vozhq' + hex(crypto.getRandomValues(new Uint8Array(16))), async m => {
      if (m.type === 'ANSWER' && !respondeu && m.payload?.sdp) try { respondeu = true; clearTimeout(rep); estado.textContent = 'Ligando os dois aparelhos…'; await pc.setRemoteDescription({ type: 'answer', sdp: m.payload.sdp.sdp }) } catch (e) { console.warn('direto', e) }
      if (m.type === 'EXPIRE' && !respondeu && vivo) rep = setTimeout(() => respondeu || !vivo || ponto.mandar('OFFER', s.id, bilhete), 1500)
    }, ok => { if (ok && !respondeu) ponto.mandar('OFFER', s.id, bilhete) })
  })().catch(e => { console.warn('direto', e); falhou(e.message) })
}
export function digitar(importar, erro) {
  const c = el('input', { type: 'text', id: 'codigoReceber', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, placeholder: 'ABCDE-FGHJK', maxLength: 14 })
  janela('Receber de outro aparelho', el('p', {}, 'No aparelho que tem a revista, toque nos três pontos dela e em “Enviar uma cópia”. Digite aqui o código que aparecer.'), el('form', { onsubmit: e => { e.preventDefault(); receber(c.value, importar) || 0 } }, el('label', { htmlFor: 'codigoReceber' }, 'Código'), c, el('p', { class: 'fraco', role: 'alert' }, erro || ''), el('div', { class: 'pe' }, el('button', { class: 'cheio', type: 'submit' }, 'Receber')))); c.focus()
}
/** Chegou pelo QR code. O código vem depois do # e por isso nem o site o vê. */
export function doLink() { const m = location.hash.match(/^#receber=([A-Za-z0-9-]{10,14})$/); if (!m) return ''; history.replaceState(null, '', location.pathname); return limpar(m[1]) }

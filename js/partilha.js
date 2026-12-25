// VozHQ · Compartilhar: vai só o app (link ou QR code). A estante é de cada aparelho; revista só sai daqui se a pessoa mandar a cópia dela.
import { $, el, recado } from './util.js'
import { SITE } from './atualizar.js'
export const CONVITE = SITE + '?convite=1'
const TEXTO = 'Este é o VozHQ: ele lê HQs e livros em voz alta, com uma voz para cada personagem. Abra no telefone:'
async function copiar(t) { try { await navigator.clipboard.writeText(t); return true } catch { const a = el('textarea', { value: t, style: 'position:fixed;opacity:0' }); ($('janela').open ? $('janela') : document.body).append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok } }
/** Janela de convite. abrirJanela(titulo, ...conteudo) vem do app. */
export function compartilhar(abrirJanela) {
  const mandar = async () => { if (navigator.share) try { await navigator.share({ title: 'VozHQ', text: TEXTO, url: CONVITE }); return } catch (e) { if (e.name === 'AbortError') return } recado(await copiar(TEXTO + ' ' + CONVITE) ? 'Link copiado. Cole na conversa.' : 'Copie o link que está na tela', 4500) }
  abrirJanela('Compartilhar o app',
    el('p', {}, 'Mostre o código para a câmera do outro telefone ou mande o link.'),
    el('img', { src: './icones/convite.png', alt: 'QR code que abre o VozHQ', class: 'qr', width: 220, height: 220 }),
    el('p', { class: 'elo' }, CONVITE),
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: mandar }, 'Enviar o link'), el('button', { class: 'linha', onclick: async () => recado(await copiar(CONVITE) ? 'Link copiado' : 'Copie o link que está na tela') }, 'Copiar')),
    el('h3', {}, 'O seu acervo fica com você'),
    el('ul', {}, el('li', {}, 'Vai só o app. Quem recebe começa com a estante vazia e não vê, não muda e não apaga nada seu.'), el('li', {}, 'Para mandar uma revista, toque nos três pontos dela e em “Enviar uma cópia”. A sua continua aqui.'), el('li', {}, 'Não entre com a sua conta do Google no outro telefone. É ela que abre a sua coleção na nuvem.')))
}
/** Cópia avulsa de um título: pelo menu do telefone, se ele aceitar o formato; senão, vai para os downloads. */
export async function enviarCopia(o, arquivoDe) {
  if (window.VozNativa) return recado('Para enviar cópias, abra o VozHQ pelo navegador do telefone', 6000)
  recado('Preparando a cópia'); let f; try { f = await arquivoDe(o) } catch (e) { return recado('Não consegui abrir o arquivo desta revista: ' + e.message, 6000) }
  const e = (o.arquivo || o.caminho || f.name).match(/\.[a-z0-9]+$/i)?.[0] || '', nome = o.titulo.replace(/[\\/:*?"<>|]+/g, ' ').trim() + e, g = new File([f], nome, { type: f.type || { '.pdf': 'application/pdf', '.epub': 'application/epub+zip', '.txt': 'text/plain' }[e.toLowerCase()] || 'application/octet-stream' })
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [g] })) try { return await navigator.share({ files: [g], title: o.titulo }) } catch (x) { if (x.name === 'AbortError') return }
  const u = URL.createObjectURL(g), a = el('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000)
  recado('Cópia salva nos downloads. Mande por WhatsApp, e-mail ou cabo.', 7000)
}
/** Quem chega pelo convite, num aparelho sem nada. */
export function boasVindas(abrirJanela, fechar, { vazia, adicionar, instalar }) {
  const p = new URLSearchParams(location.search); if (!p.has('convite')) return
  history.replaceState(null, '', location.pathname); if (!vazia) return
  const ios = /iPhone|iPad/.test(navigator.userAgent), solto = matchMedia('(display-mode: standalone)').matches
  abrirJanela('Bem-vindo ao VozHQ',
    el('p', {}, 'Esta estante é sua. O que você colocar aqui fica só neste aparelho.'),
    el('ol', {}, solto ? null : el('li', {}, ios ? 'No Safari, toque em Compartilhar e em “Adicionar à Tela de Início”.' : 'Instale o app: toque em “Instalar” aqui embaixo ou, no menu do navegador, em “Instalar app”.'), el('li', {}, 'Abra “A Farolinha” para ouvir como funciona.'), el('li', {}, 'Toque em “Enviar arquivos” para trazer as suas HQs e livros.')),
    el('div', { class: 'pe' }, solto || ios ? null : el('button', { class: 'cheio', onclick: () => { if (!instalar()) recado('Abra o menu do navegador e toque em “Instalar app”', 6000) } }, 'Instalar'), el('button', { class: 'linha', onclick: () => { fechar(); adicionar() } }, 'Trazer arquivos'), el('button', { class: 'linha', onclick: fechar }, 'Só olhar')))
}

// VozHQ · Compartilhar: vai só o app (link ou QR code). A estante é de cada aparelho; revista só sai daqui se a pessoa mandar a cópia dela.
import { $, el, recado } from './util.js'
import { SITE } from './atualizar.js'
import { enviar as enviarDireto } from './direto.js'
export const CONVITE = SITE + '?convite=1'
const TEXTO = 'Este é o VozHQ: ele lê HQs e livros em voz alta, com uma voz para cada personagem. Abra no telefone:'
export async function copiar(t) { try { await navigator.clipboard.writeText(t); return true } catch { const a = el('textarea', { value: t, style: 'position:fixed;opacity:0' }); ($('janela').open ? $('janela') : document.body).append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok } }
/** Janela de convite. abrirJanela(titulo, ...conteudo) vem do app. */
export function compartilhar(abrirJanela) {
  const mandar = async () => { if (navigator.share) try { await navigator.share({ title: 'VozHQ', text: TEXTO, url: CONVITE }); return } catch (e) { if (e.name === 'AbortError') return } recado(await copiar(TEXTO + ' ' + CONVITE) ? 'Link copiado. Cole na conversa.' : 'Copie o link que está na tela', 4500) }
  abrirJanela('Compartilhar o app',
    el('p', {}, 'Mostre o código para a câmera do outro telefone ou mande o link.'),
    el('img', { src: '../icones/convite.png', alt: 'QR code que abre o VozHQ', class: 'qr', width: 220, height: 220 }),
    el('p', { class: 'elo' }, CONVITE),
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: mandar }, 'Enviar o link'), el('button', { class: 'linha', onclick: async () => recado(await copiar(CONVITE) ? 'Link copiado' : 'Copie o link que está na tela') }, 'Copiar')),
    el('h3', {}, 'O seu acervo fica com você'),
    el('ul', {}, el('li', {}, 'Vai só o app. Quem recebe começa com a estante vazia e não vê, não muda e não apaga nada seu.'), el('li', {}, 'Para mandar uma revista, toque nos três pontos dela e em “Enviar uma cópia”. Dá para mandar por QR code, e a sua continua aqui.'), el('li', {}, 'Não entre com a sua conta do Google no outro telefone. É ela que abre a sua coleção na nuvem.')))
}
/** Cópia avulsa de um título: QR code, código, menu do aparelho ou arquivo salvo. */
export async function enviarCopia(o, arquivoDe, voltar) {
  recado('Preparando a cópia'); let f; try { f = await arquivoDe(o) } catch (e) { return recado('Não consegui abrir o arquivo desta revista: ' + e.message, 6000) }
  const e = (o.arquivo || o.caminho || f.name).match(/\.[a-z0-9]+$/i)?.[0] || '', nome = o.titulo.replace(/[\\/:*?"<>|]+/g, ' ').trim() + e, g = new File([f], nome, { type: f.type || { '.pdf': 'application/pdf', '.epub': 'application/epub+zip', '.txt': 'text/plain' }[e.toLowerCase()] || 'application/octet-stream' })
  $('recado').hidden = true; return enviarDireto(g, o.titulo, voltar)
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

/** Compartilhar a Bíblia: o QR leva ao app já aberto nela. A cópia do arquivo vai direto de um aparelho para o outro. */
export const LINKBIBLIA = SITE + '?biblia=1'
const TBIBLIA = 'Bíblia Etíope completa em português, com narração, resumos, dicionário e mapa animado. Abra no telefone:'
export async function compartilharBiblia(abrirJanela, mandarArquivo) {
  const { default: qrcode } = await import('../../vendor/qrcode.mjs'), q = qrcode(0, 'M'), d = el('div', { class: 'qr qrvivo', role: 'img', 'aria-label': 'QR code que abre a Bíblia Etíope' }); q.addData(LINKBIBLIA); q.make(); d.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true })
  const mandar = async () => { if (navigator.share) try { await navigator.share({ title: 'Bíblia Etíope', text: TBIBLIA, url: LINKBIBLIA }); return } catch (e) { if (e.name === 'AbortError') return } recado(await copiar(TBIBLIA + ' ' + LINKBIBLIA) ? 'Link copiado. Cole na conversa.' : 'Copie o link que está na tela', 4500) }
  abrirJanela('Compartilhar a Bíblia', el('p', {}, 'Aponte a câmera do outro aparelho para o código. A Bíblia abre no app, com narração, resumos, dicionário e mapa.'), d, el('p', { class: 'elo' }, LINKBIBLIA),
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: mandar }, 'Enviar o link'), el('button', { class: 'linha', onclick: async () => recado(await copiar(LINKBIBLIA) ? 'Link copiado' : 'Copie o link que está na tela') }, 'Copiar')),
    el('p', { class: 'fraco' }, 'Na primeira vez, o outro aparelho baixa 31 MB pela internet. As suas marcas e o resto da sua estante não vão junto.'),
    el('h3', {}, 'Mandar só o arquivo do livro'), el('p', {}, 'Vai o texto em EPUB, por outro QR code, direto deste aparelho. Abre em qualquer leitor de livros, sem o mapa e os resumos animados.'), el('div', { class: 'pe' }, el('button', { class: 'linha', onclick: mandarArquivo }, 'Enviar o arquivo')))
}
/** Quem chega pelo QR da Bíblia. */
export function chegouBiblia(abrirJanela, fechar, { abrir, instalar }) {
  if (!new URLSearchParams(location.search).has('biblia')) return false
  history.replaceState(null, '', location.pathname); const ios = /iPhone|iPad/.test(navigator.userAgent), solto = matchMedia('(display-mode: standalone)').matches
  abrirJanela('Bíblia Etíope', el('p', {}, 'Alguém compartilhou esta Bíblia com você: 81 livros em português, com narração, resumos, dicionário e mapa animado.'), el('p', { class: 'fraco' }, 'Na primeira vez, baixa 31 MB. Depois fica guardada neste aparelho.'),
    el('div', { class: 'pe' }, el('button', { class: 'cheio', onclick: () => { fechar(); abrir() } }, 'Abrir a Bíblia'), solto || ios ? null : el('button', { class: 'linha', onclick: () => { if (!instalar()) recado('Abra o menu do navegador e toque em “Instalar app”', 6000) } }, 'Instalar o app')),
    ios && !solto ? el('p', { class: 'fraco' }, 'Para ter o ícone na tela: no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”.') : null)
  return true
}

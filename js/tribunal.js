// VozHQ · Tribunal Literário: o jogo da estante de Literatura. Tem tela, voz e placar próprios e não mexe na leitura de nenhuma estante.
import * as A from './audio.js'
import * as L from './leitor.js'
import * as LIT from './literatura.js'
import * as banco from './banco.js'
import { el, icone } from './util.js'
import { CASOS } from './casos.js'
const MEDALHA = v => v >= 7 ? 'ouro' : v === 6 ? 'prata' : v >= 4 ? 'bronze' : '', LADO = { defesa: 'Defesa', acusacao: 'Acusação' }
/** De 0 a 9 pontos: duas testemunhas valem 2 cada, a palavra 1 e as alegações 4. São 7 jurados; 4 votos vencem. */
export const votosDe = p => Math.max(0, Math.min(7, Math.round(p * 7 / 9)))
const embaralhar = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]] } return l }
const sem = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
let tela, corpo, placar, amb = {}, vez = 0, dic
const mudo = () => localStorage.getItem('vozhq.tribunalMudo') === '1'

// ───── voz ─────
const calar = () => { vez++; A.parar() }
/** Diz uma lista de falas, uma depois da outra. Trocar de tela, tocar em outra fala ou desligar a voz interrompe. */
async function dizer(lista, { sempre, acender } = {}) {
  calar(); if (mudo() && !sempre) return; const eu = vez, modo = L.modoLiteratura()
  try {
    A.ligar(); await L.prepararTexto()
    const ps = lista.map(([texto, voz = LIT.NARRADOR, emocao = 'Natural']) => { const f = { texto, quem: voz === LIT.NARRADOR ? 'Narrador' : 'Testemunha', emocao, forca: .6 }; return [f, A.preparar(f, { voz }, modo)] })
    for (let k = 0; k < ps.length; k++) { if (eu !== vez) return; ps[k + 1]?.[1].gravar(0, 2).catch(() => {}); acender?.(k); if (!await A.dublar(ps[k][1], ps[k][0])) break }
  } catch (e) { if (eu === vez) console.warn('tribunal', e.message) } finally { if (eu === vez) acender?.(-1) }
}

// ───── moldura ─────
function montar() {
  if (tela) return
  const som = el('button', { class: 'linha', id: 'tribVoz', 'aria-pressed': 'true', onclick: () => { localStorage.setItem('vozhq.tribunalMudo', mudo() ? '0' : '1'); if (mudo()) calar(); pintar() } })
  const pintar = () => { som.textContent = mudo() ? 'Ligar a voz' : 'Desligar a voz'; som.setAttribute('aria-pressed', !mudo()) }; pintar()
  corpo = el('div', { class: 'tribCorpo', id: 'tribCorpo' })
  tela = el('dialog', { class: 'tribunal', id: 'tribunal', 'aria-label': 'Tribunal Literário' }, el('header', {}, el('b', {}, 'Tribunal Literário'), som, el('button', { class: 'ic', 'aria-label': 'Sair do tribunal', onclick: () => tela.close() }, icone('x'))), corpo)
  tela.addEventListener('close', calar); document.body.append(tela)
}
function cena(...filhos) { calar(); corpo.replaceChildren(...filhos.flat().filter(Boolean)); corpo.scrollTop = 0; const h = corpo.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) } }
const botao = (t, f, c = 'cheio') => el('button', { class: c, onclick: f }, t)
const passos = n => el('ol', { class: 'tribPassos', 'aria-label': 'Etapas do julgamento' }, ['Abertura', 'Testemunhas', 'Palavra', 'Alegações', 'Júri'].map((t, i) => el('li', { class: i < n ? 'feito' : i === n ? 'agora' : '', 'aria-current': i === n ? 'step' : null }, t)))
const obraDoCaso = c => LIT.OBRAS.find(o => o.id === c.id)

/** Acha o caso pelo nome do réu. Só vale quando um réu combina mais que todos os outros. */
function peloReu(q) {
  const ps = t => sem(t).split(/[^a-z0-9]+/).filter(p => p.length > 2 && !/^(dos?|das?|que|com|caso|reu|dom|dona|senhora?|seu)$/.test(p)), quer = new Set(ps(q))
  const l = CASOS.map(c => { const n = ps(c.reu), h = n.filter(p => quer.has(p)).length; return [h && h - (n.length - h) / 100, c] }).sort((a, b) => b[0] - a[0])
  return l[0][0] && l[0][0] > l[1][0] ? l[0][1] : null
}
export async function abrir({ caso, obras, abrirObra }) {
  amb = { obras, abrirObra }; if (L.atual()) L.parar(); montar(); placar = await banco.ler('geral', 'tribunal') || { casos: {} }; if (!tela.open) tela.showModal()
  const q = ' ' + sem(caso).replace(/[^a-z0-9]+/g, ' ').trim() + ' ', c = q.trim() && CASOS.find(c => c.id === caso || obraDoCaso(c).k.split('|').some(k => q.includes(' ' + k + ' ')) || q.includes(' ' + sem(obraDoCaso(c).t) + ' ')) || q.trim() && peloReu(q); c ? lado(c) : sala()
}
export const fecharTribunal = () => tela?.open && tela.close()

// ───── sala de entrada ─────
function sala() {
  const melhor = c => Math.max(0, ...Object.values(placar.casos[c.id] || {})), ganhos = CASOS.filter(c => melhor(c) >= 4).length
  const cartao = c => { const o = obraDoCaso(c), m = MEDALHA(melhor(c)); return el('button', { class: 'tribCaso', 'data-caso': c.id, onclick: () => lado(c) }, el('b', {}, c.reu), el('span', {}, c.crime), el('small', {}, (c.obra || o.t) + ', ' + (c.ano || o.ano)), m ? el('i', { class: 'medalha ' + m }, 'Medalha de ' + m) : null) }
  cena(el('h2', {}, 'Quem vai a julgamento hoje?'), el('p', { class: 'tribLinha' }, 'Escolha um personagem. Você será advogado dele ou contra ele: ouça as testemunhas, descubra a mentira, prove com o livro e convença os sete jurados.'),
    el('p', { class: 'tribPlacar' }, ganhos ? `${ganhos} de ${CASOS.length} casos vencidos` : `${CASOS.length} casos à sua espera`, botao('Dicionário de época', dicionario, 'linha')),
    LIT.ESCOLAS.map(([nome], i) => { const cs = CASOS.filter(c => obraDoCaso(c).esc === i); return cs.length ? el('section', {}, el('h3', {}, nome), el('div', { class: 'tribCasos' }, cs.map(cartao))) : null }))
}
async function dicionario() {
  const r = el('dl', { class: 'tribDic' }), b = el('input', { type: 'search', id: 'tribBusca', placeholder: 'Ex.: meirinho', 'aria-label': 'Palavra antiga', autocomplete: 'off', oninput: () => mostrar() })
  cena(botao('Voltar aos casos', sala, 'linha'), el('h2', {}, 'Dicionário de época'), el('p', { class: 'tribLinha' }, 'Palavras destes livros que quase ninguém usa mais, com o sentido de quando eles eram lidos pela primeira vez.'), b, r, el('p', { class: 'fraco' }, 'Fonte: Cândido de Figueiredo, 1913, pelo Dicionário Aberto (CC BY-SA), com a grafia atualizada.'))
  const mostrar = () => {
    const q = sem(b.value).trim(); if (!q) return r.replaceChildren(el('dd', {}, 'Escreva uma palavra para ver o sentido.')); if (!dic) return
    const ks = Object.keys(dic), ach = [...ks.filter(k => sem(k) === q), ...ks.filter(k => sem(k).startsWith(q) && sem(k) !== q)].slice(0, 12)
    r.replaceChildren(...(ach.length ? ach.flatMap(k => [el('dt', {}, k, el('button', { class: 'linha', onclick: () => dizer([[k + '. ' + dic[k]]], { sempre: true }) }, 'Ouvir')), el('dd', {}, dic[k])]) : [el('dd', {}, 'Essa palavra não está entre as antigas destes livros. Tente sem o plural.')]))
  }
  mostrar(); if (!dic) { r.replaceChildren(el('dd', {}, 'Abrindo o dicionário…')); try { const x = await LIT.epoca(); dic = x.p; mostrar() } catch (e) { r.replaceChildren(el('dd', {}, e.message)) } }
}

// ───── julgamento ─────
function lado(c) {
  const o = obraDoCaso(c), ja = placar.casos[c.id] || {}
  const op1 = k => el('button', { class: 'tribLado ' + k, 'data-lado': k, onclick: () => testemunha({ c, lado: k, pts: 0, notas: [] }, 0) }, el('b', {}, k === 'defesa' ? 'Defender' : 'Acusar'), el('span', {}, k === 'defesa' ? 'Ficar ao lado de quem é julgado' : 'Mostrar ao júri o que foi feito'), ja[k] !== undefined ? el('small', {}, `Seu melhor: ${ja[k]} de 7 votos`) : null)
  cena(passos(0), el('h2', {}, c.reu), el('p', { class: 'tribCrime' }, c.crime), el('p', { class: 'tribObra' }, [c.obra || o.t, o.autor || c.autor, c.ano || o.ano].filter(Boolean).join(', ')), el('p', { class: 'tribLinha' }, c.abertura), el('p', { class: 'tribPergunta' }, 'De que lado você fica?'), el('div', { class: 'tribLados' }, op1('defesa'), op1('acusacao')), botao('Voltar aos casos', sala, 'linha'))
  dizer([[c.abertura]])
}
function testemunha(j, k) {
  const [nome, voz, falas, falsa, provas, certa, porque] = j.c.test[k]; let erros = 0, fase = 0
  const aviso = el('p', { class: 'tribAviso', role: 'status' }, 'Uma destas três falas é falsa. Ouça e toque nela.')
  const bs = falas.map((t, i) => el('button', { class: 'tribFala', 'data-certa': i === falsa ? '1' : null, onclick: () => {
    if (fase) return
    if (i !== falsa) { erros++; bs[i].classList.add('ok'); bs[i].disabled = true; aviso.textContent = 'O juiz nega o protesto: isso é verdade. Procure outra.'; return dizer([['Protesto negado. Essa fala é verdadeira.']]) }
    fase = 1; bs.forEach((b, x) => { b.disabled = true; b.classList.toggle('falsa', x === falsa) }); aviso.textContent = 'Qual prova desmente a testemunha?'; quadro.hidden = false; quadro.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); dizer([['Protesto! Qual é a prova, doutor?']])
  } }, '“' + t + '”'))
  const ps = embaralhar(provas.map((p, i) => [p, i])).map(([p, i]) => { const b = el('button', { class: 'tribProva', 'data-certa': i === certa ? '1' : null, onclick: () => {
    if (fase !== 1) return
    if (i !== certa) { erros++; b.disabled = true; aviso.textContent = 'Essa prova não desmente a fala. Tente outra.'; return dizer([['Essa prova não serve.']]) }
    fase = 2; const g = Math.max(0, 2 - erros); j.pts += g; j.notas.push([nome, g, 2]); ps.forEach(x => x.disabled = true); b.classList.add('ok'); aviso.textContent = g === 2 ? 'Protesto aceito! Os jurados anotaram.' : g ? 'Protesto aceito, mas você hesitou.' : 'Aceito, depois de muitas tentativas.'
    fim.hidden = false; fim.scrollIntoView({ block: 'end', behavior: 'smooth' }); dizer([['Protesto aceito. ' + porque]])
  } }, j.c.livro ? '“' + p + '”' : p); return b })
  const quadro = el('section', { class: 'tribProvas', hidden: true }, el('h3', {}, 'Protesto!'), el('p', { class: 'fraco' }, j.c.livro ? 'Trechos do próprio livro. Escolha um.' : 'O que a obra conta. Escolha um.'), ps)
  const fim = el('div', { class: 'tribFim', hidden: true }, el('p', {}, porque), botao(k ? 'Continuar' : 'Chamar a próxima testemunha', () => k ? palavra(j) : testemunha(j, 1)))
  cena(passos(1), el('h2', {}, nome), aviso, el('div', { class: 'tribFalas' }, bs), botao('Ouvir o depoimento de novo', () => depor(true), 'linha'), quadro, fim)
  const depor = sempre => dizer(falas.map(t => [t, voz]), { sempre, acender: i => bs.forEach((b, x) => b.classList.toggle('dizendo', x === i)) }); depor()
}
function palavra(j) {
  const [p, certa, ...outras] = j.c.palavra, aviso = el('p', { class: 'tribAviso', role: 'status' }, `O escrivão pergunta: no tempo desta história, o que queria dizer “${p.toLowerCase()}”?`); let foi
  const bs = embaralhar([certa, ...outras]).map(t => { const b = el('button', { class: 'tribFala', 'data-certa': t === certa ? '1' : null, onclick: () => { if (foi) return; foi = true; const bom = t === certa; if (bom) j.pts++; j.notas.push(['Palavra da época', bom ? 1 : 0, 1]); bs.forEach(x => { x.disabled = true; x.classList.toggle('ok', x.dataset.certa === '1') }); if (!bom) b.classList.add('falsa'); aviso.textContent = bom ? 'Certo! O escrivão registrou.' : 'Não era essa. Agora você já sabe.'; seguir.hidden = false; dizer([[p + ': ' + certa.toLowerCase() + '.']]) } }, t); return b })
  const seguir = el('div', { class: 'tribFim', hidden: true }, el('p', { class: 'fraco' }, 'Conforme o dicionário de Cândido de Figueiredo, 1913.'), botao('Fazer as alegações finais', () => alegacoes(j)))
  cena(passos(2), el('h2', {}, p), aviso, el('div', { class: 'tribFalas' }, bs), seguir); dizer([[aviso.textContent]])
}
function alegacoes(j) {
  const sel = new Set(), aviso = el('p', { class: 'tribAviso', role: 'status' }, 'Escolha os dois argumentos mais fortes para convencer o júri.'); let foi
  const as = embaralhar(j.c[j.lado]), bs = as.map(a => { const b = el('button', { class: 'tribFala', 'data-forca': a[0], 'aria-pressed': 'false', onclick: () => { if (foi) return; if (sel.has(a)) sel.delete(a); else if (sel.size < 2) sel.add(a); else { aviso.textContent = 'São só dois. Toque em um dos escolhidos para trocar.'; return }; bs.forEach((x, i) => x.setAttribute('aria-pressed', sel.has(as[i]))); falar.disabled = sel.size !== 2 } }, a[1]); return b })
  const falar = el('button', { class: 'cheio', id: 'tribFalar', disabled: true, onclick: () => {
    foi = true; const g = [...sel].reduce((s, a) => s + a[0], 0); j.pts += g; j.notas.push(['Alegações finais', g, 4]); falar.hidden = true
    bs.forEach((b, i) => { b.disabled = true; if (sel.has(as[i])) { b.classList.add(as[i][0] ? 'ok' : 'falsa'); b.append(el('small', {}, as[i][2])) } else b.classList.add('apagada') }); aviso.textContent = 'O que o júri achou de cada um:'; fim.hidden = false; dizer([...sel].map(a => [a[1], 'augusto', 'Firme']))
  } }, 'Falar ao júri')
  const fim = el('div', { class: 'tribFim', hidden: true }, botao('Ouvir o júri', () => juri(j)))
  cena(passos(3), el('h2', {}, j.lado === 'defesa' ? 'A defesa tem a palavra' : 'A acusação tem a palavra'), aviso, el('div', { class: 'tribFalas' }, bs), falar, fim); dizer([[aviso.textContent]])
}
async function juri(j) {
  const v = votosDe(j.pts), ganhou = v >= 4, m = MEDALHA(v), cads = Array.from({ length: 7 }, (_, i) => el('li', {}, el('span', { class: 'jurado' }), el('small', {}, String(i + 1))))
  const d = placar.casos[j.c.id] ||= {}; d[j.lado] = Math.max(d[j.lado] ?? 0, v); await banco.salvar('geral', 'tribunal', placar).catch(() => {})
  const culpado = (j.lado === 'acusacao') === ganhou, frase = `${j.c.reu}: ${culpado ? 'condenação' : 'absolvição'}. ${ganhou ? 'Você venceu' : 'Você perdeu'} por ${Math.max(v, 7 - v)} votos a ${Math.min(v, 7 - v)}.`
  const conta = el('p', { class: 'tribConta', role: 'status' }, 'Os jurados estão votando…'), resto = el('div', { hidden: true }), daObra = (amb.obras?.() || []).filter(o => LIT.obraDe(o)?.id === j.c.id), livro = daObra.find(LIT.ehLivroDaCasa), hq = daObra.find(o => !LIT.ehLivroDaCasa(o))
  const ler = (o, t) => o && botao(t, () => { tela.close(); amb.abrirObra(o) }, 'linha')
  cena(passos(4), el('h2', {}, 'O júri decide'), el('ol', { class: 'tribJuri', 'aria-hidden': 'true' }, cads), conta, resto); const eu = vez, espera = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 330
  resto.append(m ? el('p', { class: 'medalha ' + m }, 'Medalha de ' + m) : el('p', { class: 'tribLinha' }, 'Faltou convencer mais jurados. Tente de novo ou mude de lado.'),
    el('ul', { class: 'tribNotas' }, j.notas.map(([t, g, de]) => el('li', {}, t, el('b', {}, `${g} de ${de}`)))), el('h3', {}, j.c.livro ? 'O que acontece no livro' : 'O que acontece na obra'), el('p', { class: 'tribLinha' }, j.c.fim), el('h3', {}, 'Para pensar'), el('p', { class: 'tribLinha' }, j.c.pensar),
    el('div', { class: 'tribBotoes' }, botao(j.lado === 'defesa' ? 'Agora, acusar' : 'Agora, defender', () => testemunha({ c: j.c, lado: j.lado === 'defesa' ? 'acusacao' : 'defesa', pts: 0, notas: [] }, 0)), ler(livro, 'Ler o livro'), ler(hq, 'Ler a HQ'), botao('Outros casos', sala, 'linha')))
  for (let i = 0; i < 7; i++) { if (espera) await new Promise(ok => setTimeout(ok, espera)); if (eu !== vez) return; cads[i].className = i < v ? 'seu' : 'outro' }
  conta.textContent = frase; resto.hidden = false; dizer([[frase], [j.c.fim], [j.c.pensar]])
}

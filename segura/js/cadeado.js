// VozHQ · Cadeado: senha simples contra toques sem querer na pasta do Drive e no "Tirar da estante".
// Não é cofre: quem abrir o Google Drive por fora do app não passa por aqui.
import { el, icone, janela, fechar, recado } from './util.js'
const K = 'vozhq.cadeado', MIN = 4
const ler = () => { try { return JSON.parse(localStorage.getItem(K) || '{}') } catch { return {} } }
export const dados = ler
export const ativo = () => !!ler().hash
/** Vale a senha mexida por último, em qualquer aparelho. */
export const receber = c => { if (c?.em > (ler().em || 0)) localStorage.setItem(K, JSON.stringify({ sal: c.sal, hash: c.hash, em: c.em })) }
const resumo = async (s, sal) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + '|' + s)))].map(x => x.toString(16).padStart(2, '0')).join('')
async function guardar(s) { const sal = crypto.randomUUID(); localStorage.setItem(K, JSON.stringify({ sal, hash: s ? await resumo(s, sal) : '', em: Date.now() })); mudou() }
let conta = () => '', mudou = () => {}, erros = 0, espera = 0
export const ligar = h => { conta = h.conta; mudou = h.mudou }

/** Campo com olho. É texto mascarado, não "password", para o navegador não guardar a senha e preenchê-la sozinho. */
function campo(rotulo, id) {
  const i = el('input', { type: 'text', id, class: 'oculto', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, maxLength: 40 }), o = el('button', { type: 'button', class: 'ic', 'aria-label': 'Mostrar senha', 'aria-pressed': 'false' }, icone('olho'))
  o.onclick = () => { const ver = i.classList.toggle('oculto') === false; o.replaceChildren(icone(ver ? 'olhonao' : 'olho')); o.setAttribute('aria-label', ver ? 'Esconder senha' : 'Mostrar senha'); o.setAttribute('aria-pressed', ver); i.focus() }
  return { i, n: el('div', { class: 'senha' }, el('label', { htmlFor: id }, rotulo), el('div', {}, i, o)) }
}
function tela(titulo, texto, campos, botao, enviar, ...extras) {
  const erro = el('p', { class: 'erro', role: 'alert' }), f = el('form', { class: 'cadeado', onsubmit: async e => { e.preventDefault(); erro.textContent = ''; const m = await enviar(); if (m) erro.textContent = m } }, ...campos.map(c => c.n || c), erro, el('div', { class: 'pe' }, el('button', { class: 'cheio' }, botao), ...extras))
  janela(titulo, el('p', {}, texto), f); f.querySelector('input')?.focus()
}
const link = (t, onclick) => el('button', { type: 'button', class: 'linha', onclick }, t)

export function criar(depois) {
  const a = campo('Senha nova', 'senhaNova'), b = campo('Repita a senha', 'senhaRepete')
  tela(ativo() ? 'Trocar a senha' : 'Criar a senha do cadeado', `Escolha uma senha simples, com ${MIN} letras ou números ou mais. Ela será pedida para abrir a pasta do Drive e para tirar revistas da estante.`, [a, b], 'Salvar senha', async () => {
    const s = a.i.value.trim(); if (s.length < MIN) return `Use pelo menos ${MIN} letras ou números.`; if (s !== b.i.value.trim()) return 'As duas senhas estão diferentes. Toque no olho para conferir.'
    await guardar(s); erros = 0; fechar(); recado('Cadeado ligado'); depois?.()
  }, link('Cancelar', fechar))
}
function esqueci(depois) {
  const c = conta(); if (!c) return janela('Esqueci a senha', el('p', {}, 'Para criar outra senha, o app confere a sua conta do Google. Abra Nuvem, toque em “Sincronizar agora” e tente de novo.'), el('div', { class: 'pe' }, link('Fechar', fechar)))
  const [u, d] = c.split('@'), i = el('input', { type: 'text', inputMode: 'email', id: 'senhaConta', autocomplete: 'off', autocapitalize: 'off', spellcheck: false })
  tela('Esqueci a senha', `Digite por inteiro o e-mail do Google ligado à nuvem (${u[0]}•••@${d}). Depois você cria outra senha.`, [el('div', { class: 'senha' }, el('label', { htmlFor: 'senhaConta' }, 'Seu e-mail'), i)], 'Continuar', async () => { if (i.value.trim().toLowerCase() !== c.toLowerCase()) return 'Este não é o e-mail ligado à nuvem.'; criar(depois) }, link('Voltar', () => pedir('', depois)))
}
/** Pede a senha e só então faz `acao`. Sem senha criada, faz direto. */
export function pedir(motivo, acao) {
  if (!ativo()) return acao?.()
  const s = campo('Senha', 'senhaCadeado')
  tela('Cadeado', motivo || 'Digite a senha para continuar.', [s], 'Abrir', async () => {
    if (Date.now() < espera) return `Muitas tentativas. Espere ${Math.ceil((espera - Date.now()) / 1000)} segundos.`
    const c = ler(); if (await resumo(s.i.value.trim(), c.sal) !== c.hash) { if (++erros % 5 === 0) espera = Date.now() + 30000; s.i.select(); return 'Senha errada. Tente de novo.' }
    erros = 0; fechar(); acao?.()
  }, link('Esqueci a senha', () => esqueci(acao)), link('Cancelar', fechar))
}
/** Botões de cuidar do cadeado, na janela da nuvem. */
export const controles = voltar => ativo()
  ? [link('Trocar senha', () => pedir('Digite a senha atual para trocar.', () => criar(voltar))), link('Tirar cadeado', () => pedir('Digite a senha para tirar o cadeado.', async () => { await guardar(''); recado('Cadeado tirado'); voltar() }))]
  : [link('Criar cadeado', () => criar(voltar))]

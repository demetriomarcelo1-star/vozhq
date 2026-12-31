// VozHQ · Pesquisa inteligente da estante. Não liga para acento, maiúscula, hífen ou ordem das palavras. "#337" é o número exato da edição.
// Procura em três passos e para no primeiro que achar: nome, personagem que aparece na história, nome parecido (erro de digitação).
import { parte, publicada, historiaDe } from './cronologia.js'
/** O mesmo nome escrito de outro jeito, em inglês ou abreviado: tudo vira a forma da direita. */
const IGUAIS = [['amazing spider ?man|asm', 'espetacular homem aranha'], ['espantoso|amazing', 'espetacular'], ['spider ?man|homemaranha|spidey|aranha man', 'homem aranha'], ['spider ?men', 'homens aranha'], ['spider ?verse', 'aranhaverso'], ['superior spider', 'superior aranha'], ['x ?men', 'xmen'], ['avengers', 'vingadores'], ['iron ?man', 'homem ferro'], ['fantastic four|fantastic 4|quarteto fantastico', 'quarteto fantastico'], ['captain america|capitao america', 'capitao america'], ['captain marvel', 'capitao marvel'], ['doctor strange|dr strange|dr estranho|doutor estranho', 'doutor estranho'], ['daredevil', 'demolidor'], ['the hulk|incredible hulk', 'incrivel hulk'], ['civil war', 'guerra civil'], ['secret wars', 'guerras secretas'], ['secret war', 'guerra secreta'], ['secret empire', 'imperio secreto'], ['secret invasion', 'invasao secreta'], ['war of the realms', 'guerra reinos'], ['siege', 'cerco'], ['original sin', 'pecado original'], ['ultimates', 'supremos'], ['wonder woman', 'mulher maravilha'], ['super ?man', 'superman'], ['justice league', 'liga justica'], ['young', 'jovens'], ['new', 'novos'], ['origins', 'origens'], ['legends', 'lendas'], ['immortal', 'imortais'], ['versus', 'vs']].map(([a, b]) => [new RegExp(`(?<= )(?:${a})(?= )`, 'g'), b])
const limpar = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9#]+/g, ' ').trim()
const igualar = s => { s = ' ' + s.replace(/ /g, '  ') + ' '; s = s.replace(/ +/g, ' '); for (const [a, b] of IGUAIS) s = s.replace(a, b); return s.trim() }
const VAZIAS = new Set('a o as os e de da do das dos em no na nos nas the of um uma com hq hqs gibi gibis revista revistas revistinha revistinhas edicao edicoes numero ano'.split(' '))
const MESES = 'jan(?:eiro)? fev(?:ereiro)? mar(?:co)? abr(?:il)? maio? jun(?:ho)? jul(?:ho)? ago(?:sto)? set(?:embro)? out(?:ubro)? nov(?:embro)? dez(?:embro)?'.split(' ')

/** O que a pessoa quis dizer: palavras, faixas de número, período e situação. */
function entender(texto) {
  let q = ' ' + limpar(texto) + ' '; const r = { numeros: [], anos: [], mes: '', situacao: '' }, tira = (re, f) => { q = q.replace(re, (...m) => { f(...m); return ' ' }) }
  tira(/ (?:ainda )?nao (?:foram )?(?:lid[ao]s?|li)(?= )/g, () => r.situacao = 'nao'); tira(/ (?:ja (?:lid[ao]s?|li)|lid[ao]s)(?= )/g, () => r.situacao = 'lida'); tira(/ (?:estou )?lendo(?= )/g, () => r.situacao = 'lendo')
  tira(/ (?:(?:os )?anos|decada(?: de)?) (?:19|20)?(\d)0(?= )/g, (_, d) => { const a = (+d >= 3 ? 1900 : 2000) + d * 10; r.anos.push([a, a + 9]) })
  MESES.forEach((m, i) => tira(new RegExp(` ${m} (?:de )?((?:19|20)\\d\\d)(?= )`, 'g'), (_, a) => { r.mes = a + '-' + String(i + 1).padStart(2, '0') }))
  tira(/ (?:de |entre )?((?:19|20)\d\d) (?:a|ate|e) ((?:19|20)\d\d)(?= )/g, (_, a, b) => r.anos.push([Math.min(a, b), Math.max(a, b)]))
  q = q.replace(/ (?:n|no|nr|num|numero|edicao|ed) ?#? ?(?=\d{1,4} )/g, ' #').replace(/ *#[ #]*(?=\d)/g, ' #')
  tira(/ #(\d{1,4}) ?(?:a|ate|ao|e) ?#?(\d{1,4})(?= )/g, (_, a, b) => r.numeros.push([Math.min(a, b), Math.max(a, b)])); tira(/ (\d{1,3}) (?:a|ate) (\d{1,3})(?= )/g, (_, a, b) => r.numeros.push([Math.min(a, b), Math.max(a, b)]))
  tira(/ #(\d{1,4})(?= )/g, (_, n) => r.numeros.push([+n, +n])); q = igualar(q.replace(/#/g, ' ').replace(/ +/g, ' ').trim())
  const todas = q.split(' ').filter(Boolean), fortes = todas.filter(p => !VAZIAS.has(p)), algo = r.numeros.length || r.anos.length || r.mes || r.situacao; r.palavras = fortes.length || algo ? fortes : todas; r.vazio = !r.palavras.length && !algo; return r
}
/** Quantas letras de diferença, contando duas trocadas de lugar como uma. Passou do limite, desiste. */
function difere(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9; let x = [], y = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const z = [i]; for (let j = 1; j <= b.length; j++) { z[j] = Math.min(y[j] + 1, z[j - 1] + 1, y[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) z[j] = Math.min(z[j], x[j - 2] + 1) } x = y; y = z }
  return y[b.length]
}
const parecida = (p, w) => { const m = p.length > 7 ? 2 : p.length > 3 ? 1 : 0; return m > 0 && !/\d/.test(p + w) && (difere(p, w, m) <= m || w.length > p.length && difere(p, w.slice(0, p.length), m) <= 1) }
const fichas = new Map()
function ficha(o) {
  const k = [o.titulo, o.serie, o.pasta, o.ano, o.pub?.d, o.arquivo, historiaDe(o)].join('|'); if (fichas.has(k)) return fichas.get(k)
  const t = limpar(o.titulo), ns = [...t.matchAll(/# ?(\d{1,4})(?!\d)/g)].map(m => +m[1]), n = parte(o); if (!ns.length && n != null) ns.push(+n)
  const bruto = [o.titulo, o.serie, o.pasta, historiaDe(o)].map(limpar).join(' ').replace(/(^| )\d{1,4} a \d{1,4}(?= |$)/g, ' ').replace(/#/g, ' ').replace(/ +/g, ' ').trim(), nome = igualar(bruto), data = publicada(o)
  const f = { ns, bruto, nome, palavras: [...new Set((nome + ' ' + bruto).split(' '))], junto: bruto.replace(/ /g, ''), data: data?.d || '', decada: data?.de === 'decada' }
  f.certos = new Set([...f.palavras.filter(p => /^\d+$/.test(p)).map(p => String(+p)), ...ns.map(String), f.decada ? '' : f.data.slice(0, 4)]); if (fichas.size > 9000) fichas.clear(); fichas.set(k, f); return f
}
const tem = (f, p) => /^\d+$/.test(p) ? f.certos.has(String(+p)) : f.palavras.some(w => w.startsWith(p)) || p.length > 3 && f.junto.includes(p)
/** Devolve { lista, nota }: a nota explica quando o resultado não veio do nome. */
export function procurar(lista, texto) {
  const q = entender(texto); if (q.vazio) return { lista, nota: '' }
  const cabem = lista.filter(o => { const f = ficha(o), a = +f.data.slice(0, 4)
    if (!q.numeros.every(([x, y]) => f.ns.some(n => n >= x && n <= y)) || q.mes && !f.data.startsWith(q.mes)) return false
    if (!q.anos.every(([x, y]) => a && a <= y && a + (f.decada ? 9 : 0) >= x)) return false
    return !q.situacao || (q.situacao === 'nao' ? !o.lido : q.situacao === 'lida' ? !!o.lido : !!o.visto && !o.lido) })
  const inteiro = limpar(texto), nome = cabem.filter(o => q.palavras.every(p => tem(ficha(o), p)) || q.palavras.length && !/\d/.test(inteiro) && ficha(o).bruto.includes(inteiro)); if (nome.length || !q.palavras.length) return { lista: nome, nota: '' }
  const gente = cabem.filter(o => { const g = igualar(limpar(Object.keys(o.elenco || {}).join(' '))).split(' '); return q.palavras.every(p => tem(ficha(o), p) || !/\d/.test(p) && g.some(w => w.startsWith(p))) }); if (gente.length) return { lista: gente, nota: 'Nenhum título com esse nome. O personagem aparece nestas histórias:' }
  const quase = cabem.filter(o => { const f = ficha(o); return q.palavras.every(p => tem(f, p) || f.palavras.some(w => parecida(p, w))) }); return { lista: quase, nota: quase.length ? 'Não achei escrito assim. Os mais parecidos:' : '' }
}

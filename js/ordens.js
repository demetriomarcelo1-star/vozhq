// VozHQ · Entende as ordens dadas ao Bitoca. Regra da casa: na dúvida, não mexe em nada e pergunta.
import * as L from './leitor.js'
import * as E from './elenco.js'
import { op, $ } from './util.js'
import { normal } from './guia.js'
import { estanteDe } from './estantes.js'
import { parte, porPublicacao, grupoDe } from './cronologia.js'

let c, X // c: o que o Bitoca empresta; X: as mãos do agente
export const ligar = (ctx, maos) => { c = ctx; X = maos }

// ───────── limpar o que foi dito ─────────
const UN = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, meia: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 }
const NU = Object.keys(UN).join('|'), soma = s => String(s.split(/ e | /).reduce((a, w) => a + (UN[w] || 0), 0)), SEQ = `(?:${NU})(?: e (?:${NU}))*`
const numeros = q => q.replace(new RegExp(`\\b(${SEQ}) (?=paginas|falas)`, 'g'), (t, n) => soma(n) + ' ').replace(new RegExp(`\\b(pagina|numero|edicao|capitulo|parte|em|ao|ate|para|do) (${SEQ})\\b`, 'g'), (t, a, n) => /^(?:para|do|em)$/.test(a) && UN[n] < 3 ? t : a + ' ' + soma(n)).replace(new RegExp(` (${SEQ})$`), (t, n, i, tudo) => UN[n] < 3 || n === 'quinze' && /(?:^| )o$/.test(tudo.slice(0, i)) ? t : ' ' + soma(n)) // “O Quinze” é título de livro
const ANTES = /^(?:(?:ei|oi|ola|opa|hey|ok|bitoca|por favor|por gentileza|pfv|agora|entao|ai|e|so|ja|me|eu|nos|voce|tu|pode|podia|poderia|consegue|da (?:pra|para)|tem como|gostaria (?:de|que)|quero|queria|preciso|precisa|vamos|bora|trate de|tenta|tente)(?: que| de)?[, ]+)+/
const DEPOIS = /(?:[, ]+(?:por favor|por gentileza|pfv|pra mim|para mim|pra gente|pra eu ler|para eu ler|pra eu ouvir|para eu ouvir|pra ler|pra ouvir|pra tocar|para tocar|ai|agora|bitoca|obrigad[oa]|valeu|ta|ok|logo|um pouco|um pouquinho|la|por hoje|por enquanto|de uma vez))+$/
export const limpar = t => { let q = normal(t).replace(/[“”"'’!?…]+/g, ' ').replace(/\.(?=\s|$)/g, ' ').replace(/(\d),(\d)/g, '$1.$2').replace(/\b(?:pra|para) (?:mim|nos|gente)\b/g, ' ').replace(/\b(baix|alt|rapid|devagarz)inh[oa]\b/g, (_, a) => a === 'devagarz' ? 'devagar' : a + 'o').replace(/^((?:\S+ )?(?:va|vai|volt[ae]|pul[ae])) la (?=para|pra)/, '$1 ').replace(/\bme (?:diz|diga|fala|fale) (?=(?:em )?(?:que|qual|quant|quem))/, '').replace(/\s+/g, ' ').trim(); const w = q.replace(ANTES, '').replace(DEPOIS, '').replace(/[, ]+$/, '').trim(); q = corrigir(w || q); return numeros(q) }

// Verbos de ordem, por extenso: "para" é ordem, "parecido" não é.
const conj = 'jogar|jogue|julga|julgar|julgue|acusar|defender|abr[aei]|abrir|le|leia|ler|ouvir|ouca|escut[ae]|escutar|dubl[ae]|dublar|toca|toque|tocar|roda|rode|rodar|inici[ae]|iniciar|comec[ae]|comecar|comeca|recomec[ae]|recomecar|continu[ae]|continuar|segue|siga|seguir|retom[ae]|retomar|paus[ae]|pausar|para|pare|parar|chega|va|vai|ir|volt[ae]|voltar|avanc[ae]|avancar|pul[ae]|pular|pass[ae]|passar|vir[ae]|virar|aument[ae]|aumentar|sob[ae]|suba|subir|abaix[ae]|abaixar|baix[ae]|baixar|diminui|diminua|diminuir|reduz|reduza|reduzir|coloc[ae]|coloque|colocar|bot[ae]|botar|poe|ponha|lig[ae]|ligue|ligar|ativ[ae]|ativar|deslig[ae]|desligue|desligar|desativ[ae]|desativar|tir[ae]|tirar|mud[ae]|mudar|troca|troque|trocar|alter[ae]|alterar|marca|marque|marcar|desmarc[ae]|desmarque|mostr[ae]|mostrar|exib[ae]|exibir|procur[ae]|procurar|busca|busque|buscar|ach[ae]|achar|encontr[ae]|encontrar|repete|repita|repetir|sai|saia|sair|fech[ae]|fechar|aceler[ae]|acelerar|desaceler[ae]|desacelerar|mont[ae]|montar|apag[ae]|apague|apagar|exclui|exclua|excluir|delet[ae]|deletar|remov[ae]|remover|limp[ae]|limpar|atualiz[ae]|atualizar|sincroniz[ae]|sincronizar|envi[ae]|enviar|mand[ae]|mandar|compartilh[ae]|compartilhar|traz|traga|trazer|instal[ae]|instalar|adicion[ae]|adicionar|deix[ae]|deixar|silenci[ae]|silenciar|cala|cale|calar|espera|espere|rel[ae]|releia|reler|us[ae]|usar'.split('|')
const ORDEM = new RegExp('^(?:' + conj.join('|') + ')(?= |$)'), CURTA = /^(?:mais|menos|volume|velocidade|ritmo|trilha|proxim[ao]|anterior|pagina \d+|(?:a |uma )?voz|silencio|quiet[ao]|sem (?:som|musica|trilha)|tela cheia|modo (?:escuro|claro|noturno)|essa palavra (?:esta|ta|foi) errad[oa]|(?:prossig[ae]|stop|play|ver|veja|filtr[ae]|filtrar|(?:da|dar|de) (?:uma |um )(?:pausa|parada|tempo|tempinho)|manda ver|(?:lev[ae]|levar) (?:para|pra)|outro narrador)|(?:(?:(?:o|a|ele|ela|esse|essa|este|esta) )?(?:volume|som|voz|audio|leitura|fala|narrador|narracao|velocidade|ritmo|musica|trilha)? ?(?:esta|ta|ficou|fala|le) (?:muito |bem |meio |tao |alto demais |um pouco )?(?:rapid|lent|devagar|alt|baix)\w*(?: demais)?)|som|narrador|terminei|acabei|(?:ja )?(?:li|ouvi) (?:tudo|ess[ea]|est[ea])|retorn[ae]r?|termin[ae]r?|encerr[ae]r?|acab[ae]r?|nao (?:par[ae]r?|paus[ae]r?|quero (?:mais )?(?:ouvir|ler|escutar))|zer[ae]r?|fal[ae]r? (?:bem|um pouco|mais|menos|de novo|outra vez|devagar|rapid|alto|baixo|com|errad[oa])|fila)(?= |$)|^fal[ae]r? (?:devagar|rapido|alto|baixo)$/
const dist = (a, b, m) => { if (Math.abs(a.length - b.length) > m) return 9; let l = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let ant = l[0]; l[0] = i; for (let j = 1; j <= b.length; j++) { const t = l[j]; l[j] = Math.min(l[j] + 1, l[j - 1] + 1, ant + (a[i - 1] !== b[j - 1])); ant = t } } return l[b.length] }
function corrigir(q) { const p = q.match(/^\p{L}+/u)?.[0] || ''; if (p.length < 5 || ORDEM.test(q) || CURTA.test(q) || /^(?:quais|quant|quand|quem|onde|como|qual|conte|conta|resum|aprend|lembr|fale|falar|sobre|obrig|thor|parece|serie|livro|filme)/.test(q)) return q; const b = conj.filter(v => v.length > 4 && dist(p, v, 1) < 2); return b.length ? b[0] + q.slice(p.length) : q }
const PAPO = /^(?:mostr[ae]r?|procur[ae]r?|busque|busca|ach[ae]r?|encontr[ae]r?|ver|veja) (?:quem|o que|por que|onde|quando|a cena|na internet|na wikipedia)|^(?:le|leia) (?:sobre)|^vai (?:bem|ter|sair|chover)|^(?:para que|para quem|passa quando|ver se)(?= |$)/
export const eOrdem = q => (ORDEM.test(q) || CURTA.test(q)) && !PAPO.test(q)
/** "abra o Thor, vá para a página 5 e fale mais devagar" → três ordens. */
export function partes(t) {
  if (/^\s*(?:bitoca[, ]+)?(?:aprend|lembr|guard|anot|decor|quando eu)/i.test(t)) return null
  t = t.replace(/^\s*(?:(?:ei|oi|ol[áa]|ok|hey|por favor|ent[ãa]o|agora)[, ]+)*bitoca[,.:! ]+/i, '')
  t = t.replace(/(\S+)\s+(?=(?:aument[ae]|abaix[ae]|diminu[ai]|tir[ae] o som|fal[ae] (?:mais|bem|devagar)|v[aá]i? (?:para|pra) a p[aá]gina|paus[ae])(?:\s|$))/gi, (x, w, i) => i && !/^(?:e|n[ãa]o|que|pode|bitoca|favor|ent[ãa]o|depois|a[íi]|me|voc[êe]|quero|muito)[,;.]?$/i.test(w) && !/[,;.]$/.test(w) ? w + ' e ' : x)
  const bruto = t.split(/\s*(?:[,;.]\s+|\s)(?:e\s+)?(?:depois(?:\s+disso)?|em seguida|ent[ãa]o|a[íi])\s+|\s*[;,.]\s+(?:e\s+)?|\s+e\s+/i), l = []
  for (const s of bruto) { const q = limpar(s || ''); if (!q) continue; if (!l.length || eOrdem(q) && !/^(?:ouvir|ler|para|mais|voz)$/.test(q)) l.push(s.trim()); else l[l.length - 1] = t.slice(t.indexOf(l.at(-1)), t.indexOf(s, t.indexOf(l.at(-1)) + l.at(-1).length) + s.length).trim() }
  if (l.length === 2 && /^(?:\S+ )?(?:\S+ )?(?:esta|ta) (?:muito|bem|meio)? ?(?:alt|baix|rapid|lent|devagar)/.test(limpar(l[0])) && /^(?:aument|abaix|baix|dimin|fala|mais)/.test(limpar(l[1]))) return null
  return l.length > 1 && l.length < 9 && l.every(s => eOrdem(limpar(s))) ? l : null
}

// ───────── achar o título certo ─────────
const VAZIO = new Set('a o as os um uma de do da dos das em no na e que numero n edicao edicoes capitulo cap parte volume vol revista revistas hq hqs gibi gibis quadrinho quadrinhos livro livros documento documentos pdf historia historias titulo titulos meu minha meus minhas esse essa este esta aquele aquela dessa desse desta deste todas todos'.split(' '))
const so = s => normal(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean), sing = w => w.length > 3 ? w.replace(/oes$/, 'ao').replace(/s$/, '') : w
const bate = (w, l) => l.some(x => x === w || sing(x) === sing(w) || w.length > 4 && x.length > 4 && dist(w, x, w.length > 7 ? 2 : 1) <= (w.length > 7 ? 2 : 1))
const tronco = o => { const t = normal(o.titulo).replace(/\.pdf$/, ''); return /^cap/.test(t) || /^\W*\d/.test(t) ? so(o.serie).join(' ') : so(t.replace(/\s*(?:#|n[ºo°.]\s*)?\d.*$/, '')).join(' ') || so(o.serie).join(' ') }
const ano = n => n >= 1930 && n <= 2060
/** Só entra o título que tem TODAS as palavras ditas e exatamente o número dito. */
export function titulos(alvo, lista = c.obras(), semNome) {
  const q = normal(alvo), faixa = q.match(/(\d+) (?:ao?|ate(?: o| a)?) (\d+)/), ps = so(faixa ? q.replace(faixa[0], ' ') : q), nums = ps.filter(p => /^\d+$/.test(p) && !ano(+p)).map(Number); let ws = ps.filter(p => !(/^\d+$/.test(p) && !ano(+p)) && !VAZIO.has(p)); const est = /\blivros?\b/.test(q) ? 'livro' : /\bdocumentos?\b/.test(q) ? 'doc' : ''
  if (!ws.length && !semNome) { const l = ps.filter(p => /^(?:historias?|quadrinhos|revistas?|documentos?|capitulos?|partes?|cap)$/.test(p)); if (l.length) { ws = l; if (nums.length && !lista.some(o => l.every(w => bate(w, so(o.titulo + ' ' + o.serie))))) return titulos(alvo, lista, true) } } // "os livros de história"
  if (!ws.length && !nums.length && !faixa) return []
  const r = []
  for (const o of lista) {
    const t = so(o.titulo), s = so([o.serie, o.ano].join(' ')), f = so(o.pasta); let p = 0, falta = 0, pastaSo = 0
    for (const w of ws) if (bate(w, t)) p += 1; else if (bate(w, s)) p += .9; else if (bate(w, f)) { p += .4; pastaSo++ } else falta++
    if (falta) continue
    const n = parte(o), tn = t.filter(x => /^\d+$/.test(x)).map(Number); let exato = 0
    if (faixa) { if (!(n >= +faixa[1] && n <= +faixa[2])) continue } else if (nums.length) { if (!nums.every(x => n === x || tn.includes(x))) continue; exato = nums.includes(n) ? 1 : 0 }
    const sobra = t.filter(x => !/^\d+$/.test(x) && !VAZIO.has(x) && !ws.some(w => bate(w, [x]))).length
    r.push({ o, nivel: (pastaSo ? 0 : 2) + exato, s: p / Math.max(1, ws.length) - sobra * .04 + (est && estanteDe(o) === est ? .3 : 0), sobra })
  }
  const frase = ws.join(' '), limpo = l => ' ' + l.filter(x => (ws.includes(x) || !VAZIO.has(x)) && !/^\d+$/.test(x)).join(' ') + ' '; if (frase) for (const x of r) x.dito = limpo(so(x.o.titulo)).includes(' ' + frase + ' ') ? 2 : limpo(so(x.o.serie)).includes(' ' + frase + ' ') ? 1 : 0
  const topo = Math.max(...r.map(x => x.nivel)); return r.filter(x => faixa || x.nivel === topo).sort((a, b) => b.s - a.s || String(a.o.titulo).localeCompare(b.o.titulo, 'pt', { numeric: true }))
}
const aVez = os => { const l = porPublicacao(os), v = l.filter(o => o.visto && !o.lido).sort((a, b) => b.visto - a.visto)[0]; if (v) return v; const u = l.findLastIndex(o => o.lido); return l[u + 1] || l[0] }
/** Um título, ou a lista para a pessoa escolher. */
function escolher(alvo, comecado) { for (const k of [2, 1]) { const r = escolha(alvo, k, comecado); if (!r.nada) return r } return escolha(alvo, 0, comecado) }
function escolha(alvo, dito, comecado) {
  const pos = alvo.match(/(?:^| )(primeir[ao]|ultim[ao]|mais (?:nov[ao]|recente|antig[ao]))(?= |$)/)?.[1]; let l = titulos(pos ? alvo.replace(pos, ' ') : alvo).filter(x => (x.dito || 0) >= dito); if (!l.length) return { nada: true }
  const tipo = /(?:^| )(?:hqs?|gibis?|quadrinhos?)(?= |$)/.test(alvo) ? 'hq' : /(?:^| )livros?(?= |$)/.test(alvo) ? 'livro' : '', so1 = tipo && l.filter(x => estanteDe(x.o) === tipo); if (so1 && so1.length && so1.length < l.length) l = so1 // “a HQ do Ateneu”, “o livro O Ateneu”
  const nome = so(alvo).join(' '), igual = l.filter(x => so(x.o.titulo.replace(/\.pdf$/i, '')).join(' ') === nome); if (igual.length === 1) return { o: igual[0].o }
  if (l.length === 1) return { o: l[0].o }
  if (comecado) { const v = l.map(x => x.o).filter(o => o.visto && !o.lido).sort((a, b) => b.visto - a.visto); if (v[0]) return { o: v[0] } }
  const g = new Map(); for (const x of l) { const k = tronco(x.o); g.set(k, [...(g.get(k) || []), x]) }
  if (/\d/.test(alvo.replace(/\b(?:19|20)\d\d\b/g, ''))) { const m = l.filter(x => x.s >= l[0].s - .001); return m.length === 1 && l[1].s < l[0].s - .07 ? { o: m[0].o } : { varios: l.map(x => x.o) } }
  if (g.size === 1) { const os = porPublicacao(l.map(x => x.o)); return { o: pos ? /^(?:prim|mais ant)/.test(pos) ? os[0] : os.at(-1) : aVez(os), serie: os.length } }
  return { varios: [...g.values()].sort((a, b) => b[0].s - a[0].s || b.length - a.length).map(v => { const os = porPublicacao(v.map(x => x.o)); return pos ? /^(?:prim|mais ant)/.test(pos) ? os[0] : os.at(-1) : aVez(os) }), series: g.size }
}

// ───────── o que fazer ─────────
const ok = (t, x) => ({ t: t + '.', feito: true, ...x }), nao = (t, x) => ({ t, falhou: true, ...x })
const faz = async f => { try { return ok(await f()) } catch (e) { return nao(e.message) } }
const TELA = [[/^(?:ajustes|configurac\w+|preferencias|opcoes)$/, 'ajustes'], [/^dicionario(?: de pronuncias?)?$|^pronuncias?$/, 'dicionario'], [/^(?:guia dos |lista de )?fonemas$/, 'fonemas'], [/^(?:google )?drive$/, 'meudrive'], [/^nuvem$/, 'nuvem'], [/^(?:lista de )?personagens$/, 'personagens'], [/^historico$|^que (?:eu )?(?:ja )?li$/, 'historico'], [/^novidades$|^versao$/, 'novidades'], [/^(?:guia|guia de ajuda|ajuda|manual|guia do app)$/, 'ajuda'], [/^(?:lista de )?vozes$|^dubladores$/, 'vozes'], [/^(?:revistas |hqs? |arquivos |titulos )?(?:repetid|duplicad)[ao]s$/, 'repetidas'], [/^(?:meus )?aparelhos$/, 'aparelhos'], [/^adicionar(?: arquivos)?$/, 'adicionar']]
const semArt = s => s.replace(/^(?:(?:para|pra|pro|ate|a|o|as|os|ao|na|no|nas|nos|la|em|de|do|da|meu|minha|meus|minhas|tela|janela|lista) )+/, '').trim()
const tela = s => TELA.find(([r]) => r.test(semArt(s)))?.[1]
const ESTANTE = s => /^(?:so |somente |apenas )?(?:(?:os|as|a|o|meus|minhas|todos|todas|estante|prateleira|de|dos|das) )*(livros?|documentos?|hqs?|gibis?|revistas?|quadrinhos)(?: (?:que )?(?:eu )?tenho)?$/.exec(s)?.[1]
const qualEstante = w => /^livro/.test(w) ? 'livro' : /^doc/.test(w) ? 'doc' : 'hq', NOMES = { hq: 'HQs', livro: 'livros', doc: 'documentos' }
const quais = (os, t) => ({ t, cs: os.slice(0, 6).map(o => c.cartao(o)), falhou: true })
async function abrir(alvo, pag, tenta, comecado) {
  const inteiro = /^(?:(?:o|a|um|uma|algum|alguma|meu|minha) )*(livro|documento|hq|revista|gibi|historia|leitura)$/.exec(alvo)?.[1]
  if (/ultim[ao] (?:que|livro|revista|hq|historia|leitura|coisa)|(?:que|onde) (?:eu )?(?:parei|estava|tava)|^ultim[ao]$|^leitura$|parei/.test(alvo) || inteiro) { const k = inteiro && !/hist|leit/.test(inteiro) ? qualEstante(inteiro) : '', l = c.obras().filter(o => !o.demo && o.visto && !o.lido && (!k || estanteDe(o) === k)).sort((a, b) => b.visto - a.visto); if (l[0]) return faz(() => X.abrir(l[0], { pagina: pag })); if (k) { c.acoes.estante(k); return nao(`Você não tem ${NOMES[k] === 'HQs' ? 'HQ' : inteiro} em andamento. Mostrei a estante: qual eu abro?`) } return nao('Não achei leitura em andamento. Qual título eu abro?') }
  const r = escolher(alvo, comecado); if (r.o) return faz(async () => await X.abrir(r.o, { pagina: pag }) + (r.serie > 1 ? `. É a sua vez na série, que tem ${r.serie}` : ''))
  if (r.varios) return { ...quais(r.varios, r.series ? `Tenho isso em ${r.series} séries. Qual delas?` : `Tenho ${r.varios.length} com esse número. Qual deles?`), pag }
  return tenta ? null : semTitulo(alvo)
}
export const abrirEste = (o, pagina) => faz(() => X.abrir(o, { pagina }))
const semTitulo = a => { const n = a.replace(/(^|[ -])\p{L}/gu, x => x.toUpperCase()), pt = so(a).filter(w => !VAZIO.has(w) && !/^\d+$/.test(w)), num = a.match(/\d+/)?.[0], l = num && pt.length ? titulos(pt.join(' ')) : []; return l.length ? { ...quais(porPublicacao(l.map(x => x.o)).sort((x, y) => Math.abs((parte(x) ?? 1e6) - num) - Math.abs((parte(y) ?? 1e6) - num)), `Não tenho o número ${num}. Os mais próximos são estes:`) } : nao(`Não achei “${n}” na sua estante.`, { op: [['Procurar informação sobre ' + n, 'quem é ' + a]] }) }
const vozDe = async (quem, alvo) => {
  const o = L.atual(); if (!o) return nao('Abra uma história primeiro, e eu troco a voz.')
  const nomes = Object.keys(o.elenco || {}), n = semArt(quem || ''), livro = L.umNarrador(o), d0 = L.depurar(), p = !n || /^(?:ele|ela|dele|dela|personagem|voz|quem (?:esta|ta) falando)$/.test(n) ? (livro ? 'Narrador' : d0.falas[d0.i]?.quem) : /narrad|locutor/.test(n) ? 'Narrador' : nomes.find(x => normal(x) === n) || nomes.find(x => normal(x).split(/[ -]/).includes(n))
  if (!p || !o.elenco[p]) return nao(`“${quem}” ainda não apareceu nesta história. Quem já apareceu: ${nomes.slice(0, 8).join(', ')}.`)
  if (!alvo) { L.parar(); L.estudio(p); return ok(`Abri as vozes de ${p}. Ouça e toque na que preferir`) }
  const g = /mulher|feminin|menina|moca/.test(alvo) ? 'f' : /homem|masculin|menino|rapaz/.test(alvo) ? 'm' : '', at = E.dublador(o.elenco[p].voz), idade = /menin/.test(alvo) ? 'crianca' : /idos|velh/.test(alvo) ? 'idoso' : 'adulto'
  if (g) { const l = E.DUBLADORES.filter(d => d.genero === g && d.idade === idade && !d.efeito), pref = p === 'Narrador' && l.find(d => d.id === (g === 'm' ? 'augusto' : livro ? 'helena' : 'cecilia')), v = pref && pref.id !== at?.id ? pref : l.find(d => d.id !== at?.id); return faz(() => X.trocarVoz(p, v.nome)) }
  return faz(() => X.trocarVoz(p, alvo))
}

/** Executa uma ordem. null = não é ordem que eu conheça. */
export async function comando(cru, q = limpar(cru)) {
  const o = L.atual(), d = o ? L.depurar() : {}; let m
  const pag = n => faz(() => X.controlar('ir_para_pagina', n)), leitura = f => o ? f() : nao('Nenhuma história está aberta. Qual eu abro?')
  if (/^(?:o )?que (?:tem|ha|chegou|mudou)(?: (?:de|d[ao]))? (?:novo|novidades?|nova versao)$/.test(q)) { c.acoes.novidades(); return ok('Abri as novidades') }
  // estante de Literatura e Tribunal Literário
  if (m = q.match(/^(?:(?:abr[aei]r?|jog[aou]\w*|quero|ir|va|vai|entr[ae]r?|comec[ae]r?|inici[ae]r?|mostr[ae]r?|brinc\w+)(?: (?:jogar|ir|entrar))? )?(?:(?:em|n?o|ao|para|pro|a|um) )*(?:jogo (?:d[oe] )?)?(?:tribunal(?: literario)?|julgamento)(?: (?:d[aeo]s?|com|sobre) (.+))?$/) || q.match(/^(?:julg(?:a|ar|ue)|acus(?:a|ar|e)|defend(?:e|er|a)) (?:o |a )?(.+)$/) || /^(?:jogar|quero jogar|(?:abr[aei]r? |comec[ae]r? )?(?:o |um )?jogo)$/.test(q) && [0, '']) { c.acoes.tribunal(m[1] || ''); return ok('Abri o Tribunal Literário') }
  if (/^(?:(?:abr[aei]r?|mostr[ae]r?|quero|ver|ir|va|vai|exib[ae]r?)(?: ver)? )?(?:(?:em|para|a|as|os|n?a|minha|todos) )*(?:estante (?:de |da )?)?(?:literatura(?: brasileira)?|(?:livros|obras|classicos) d[aeo] literatura(?: brasileira)?|classicos)$/.test(q)) { c.acoes.literatura(); return ok('Mostrei a estante de Literatura') }
  // perguntas sobre o que está aberto e sobre a estante
  if (/^(?:em )?(?:que|qual)(?: e)?(?: a)? pagina(?: (?:que )?(?:eu )?(?:estou|to|esta|ta|e essa|e esta|estamos))?$/.test(q)) return leitura(() => ({ t: `Página ${d.n} de ${o.total}.` }))
  if (/^qual (?:e )?(?:esse|essa|este|esta) (?:livro|revista|hq|historia|gibi|documento)$|^(?:qual|como)(?: e)?(?: o| se)? (?:nome|titulo|chama)(?: (?:d?esse|d?essa|d?este|d?esta|do|da|o|a))?(?: (?:livro|revista|hq|historia|gibi|documento))?$|^(?:o que|que (?:livro|revista|hq|historia)) (?:e (?:esse|essa|este|esta)|(?:eu )?(?:estou|to) (?:lendo|ouvindo))$/.test(q)) return leitura(() => ({ t: `Você está em ${o.titulo}.` }))
  if (/^quantas paginas (?:tem|sao|faltam|tem (?:esse|essa|este|esta|o|a) \w+)$|^quanto (?:falta|tempo falta)(?: (?:para|pra) (?:acabar|terminar|o fim))?$/.test(q)) return leitura(() => ({ t: /quantas paginas (?!faltam)/.test(q) ? `${o.titulo} tem ${o.total} páginas.` : `${o.total - d.n === 1 ? 'Falta 1 página' : `Faltam ${o.total - d.n} páginas`}. Você está na ${d.n} de ${o.total}.` }))
  if (/^quem (?:esta|ta|e que esta) falando(?: agora)?$|^quem (?:falou|disse) isso$/.test(q)) return leitura(() => ({ t: `${d.falas[d.i]?.quem || 'Ninguém'}.` }))
  if (/^o que (?:esta|ta) acontecendo$|^resum\w*(?: (?:isso|essa|esse|esta|este|a|o|historia|livro|revista|ate aqui))*$/.test(q) && o) return c.resumir(o)
  if (m = q.match(/^(?:quais|que|quantos|quantas|quant[oa]s sao)(?: sao)?(?: os| as| meus| minhas)? (livros?|documentos?|hqs?|revistas?|gibis?|quadrinhos|titulos)(?: (?:d[eoa]s?|com) (?:o |a |os |as )?(.+?))?(?: (?:que )?(?:eu )?(?:tenho|tem|possuo))?(?: (?:na|da) (?:minha )?estante)?$/)) {
    if (/^titulos?$/.test(m[1]) && !m[2]) return null; const l = m[2] ? titulos(m[2]).map(x => x.o) : c.obras().filter(x => !x.demo && (/^titulo/.test(m[1]) || estanteDe(x) === qualEstante(m[1]))), n = l.length, nm = m[2] ? ` de ${m[2].replace(/(^|[ -])\p{L}/gu, x => x.toUpperCase())}` : ''
    return n ? { t: `Você tem ${n} ${n === 1 ? 'título' : m[2] || /^titulo/.test(m[1]) ? 'títulos' : NOMES[qualEstante(m[1])]}${nm}.`, cs: porPublicacao(l).slice(0, 6).map(x => c.cartao(x)), op: n > 6 ? [['Ver todos na estante', m[2] ? 'mostre ' + m[2] : 'mostre ' + m[1]]] : null } : { t: `Você não tem nenhum${nm}.` }
  }
  if (!/^onde .*(?:botao|ajuste|cena)|^tem (?:como|que|de)/.test(q) && (m = q.match(/^(?:tenho|tem|temos|possuo|existe|cade|onde (?:esta|ta|fica|tem)) (?:o |a |os |as |algum |alguma )?(.+?)(?: (?:na|aqui).*)?$/))) { const l = titulos(m[1]).map(x => x.o); return l.length ? { t: l.length === 1 ? `Sim, você tem ${l[0].titulo}.` : `Sim, tenho ${l.length} títulos.`, cs: l.slice(0, 6).map(x => c.cartao(x)) } : /\d/.test(m[1]) ? { ...semTitulo(m[1]), falhou: false } : null }
  if (/^cont[ae]r? (?:uma |outra |alguma )?historia$/.test(q)) return c.sugerir()
  if (/^(?:nao entendi|nao ouvi|o que (?:ele|ela|voce) (?:disse|falou)|como e que e)(?:[, ]+(?:direito|bem|repet\w*|repita|fal[ae] de novo|nada|isso))*$|^fal[ae]r? (?:isso )?(?:de novo|outra vez)(?: que nao entendi)?$/.test(q) && o) return faz(() => X.controlar('repetir_fala'))
  if (/^nao gost\w+ (?:d?essa|da|desta) voz$/.test(q)) return vozDe('', '')
  if (/^(?:qual|o que)(?: foi)? .*(?:ultim[ao]|eu estava|eu tava).*(?:li|lendo|ouvindo|ouvi|leitura)$/.test(q)) { const u = c.obras().filter(x => x.visto && !x.demo).sort((a, b) => b.visto - a.visto)[0]; return u ? { t: `Foi ${u.titulo}, na página ${u.pagina || 1} de ${u.total}.`, cs: [c.cartao(u)] } : { t: 'Você ainda não leu nada neste aparelho.' } }
  if (!eOrdem(q)) { // só o nome de um título, com o número ou inteiro: a pessoa quer abrir
    if (/^(?:quem|quando|onde|como|por|qual|quais|quant|o que|conte|resum|indi|sug|aprend|lembr|obrig|nao)/.test(q) || q.split(' ').length > 12 || / (?:se )?(?:fala|pronuncia) /.test(q)) return null
    const l = titulos(q), ig = l.find(x => so(x.o.titulo).join(' ') === so(q).join(' ')); return ig || l.length && /[a-z]{3}.*\b\d{1,3}$/.test(q) ? abrir(ig ? ig.o.titulo : q, 0) : null
  }
  if (/^(?:o |a |ele |ela )?(?:musica|trilha) (?:esta|ta|ficou)/.test(q)) return faz(() => X.ajustar({ trilha: Math.max(5, (op.trilha || .3) * 100 + (/alt/.test(q) ? -20 : 20)) }))
  if (m = q.match(/^(?:(?:o|a|ele|ela|esse|essa|este|esta) )?(?:volume|som|voz|audio|leitura|fala|narrador|narracao|velocidade|ritmo)? ?(?:esta|ta|ficou|fala|le) (?:muito |bem |meio |tao |um pouco )?(rapid|lent|devagar|alt|baix)\w*(?: demais)?(?:$|[, ]+(?:aument|abaix|baix|dimin|fal|mais|e ))/)) if (!/^(?:fala|le) /.test(q) || /demais|muito/.test(q)) return faz(() => /rapid|lent|devag/.test(m[1]) ? X.ajustar({ ritmo: op.ritmo + (m[1] === 'rapid' ? -.1 : .1) }) : X.ajustar({ volume: Math.max(5, Math.round((op.volume ?? 1) * 100) + (m[1] === 'alt' ? -20 : 20)) }))
  if (/^modo /.test(q)) return { t: 'O VozHQ já é escuro, para descansar a vista. A luz em volta da página se ajusta em “Luz da sala”.', op: [['Abrir os ajustes', 'abrir os ajustes']] }

  if (/^(?:terminei|acabei|(?:ja )?(?:li|ouvi))(?: de ler)?(?: (?:esse|essa|este|esta|o|a|livro|revista|hq|historia|documento|isso|aqui|tudo))*$/.test(q)) return leitura(() => faz(() => X.marcar(o, true)))
  if (m = q.match(/^(?:mud|troc|troqu)\w* (?:o |de )?narrador (?:para|pra|pelo|pela|por)(?: o| a)? (.+)$/)) return vozDe('narrador', m[1])
  if (/^(?:termin[ae]r?|encerr[ae]r?|acab[ae]r?)(?: (?:a |de |o )?(?:leitura|ler|livro|historia|dublagem))?$/.test(q)) return leitura(() => faz(() => X.controlar('pausar')))
  if (/^(?:mud|troc|troqu|quero|escolh)\w* (?:o |de |outro )*narrador$|^(?:outro |o |mudar )?narrador$/.test(q)) return vozDe('narrador', '')
  if (m = q.match(/^(le|leia|ler|toca|toque|abr[aei]r?|dubl[ae]r?) (.+?) ((?:bem |mais |muito )?(?:devagar|rapido|lento|alto|baixo))$/)) if (titulos(m[2]).length) { const a = await comando(m[1] + ' ' + m[2]), b = a?.feito && await comando('fala ' + (/^mais|^bem/.test(m[3]) ? '' : 'mais ') + m[3]); return b?.feito ? ok(a.t + ' ' + b.t.replace(/\.$/, '')) : a }
  if (/^nao (?:par[ae]r?|paus[ae]r?)/.test(q)) return leitura(() => faz(() => X.controlar('continuar')))
  if (/^nao quero (?:mais )?(?:ouvir|ler|escutar)(?: mais)?$/.test(q)) return leitura(() => faz(() => X.controlar('pausar')))
  // ler e parar
  if (/^(?:(?:da|dar|de) (?:uma |um )(?:pausa|parada|tempo|tempinho)|stop|paus[ae]r?|par[ae]r?|espera|espere|chega|silencio|quiet[ao]|cal[ae]r?|silenci[ae]r?)(?: (?:a |de |o |com )?(?:leitura|dublagem|ler|falar|dublar|tocar|historia|livro|audio|narracao|boca|tudo|ja|ai|isso))*$/.test(q)) return leitura(() => faz(() => X.controlar('pausar')))
  if (/^(?:play|prossig[ae]|manda ver|continu[ae]r?|dubl[ae]r?|toca|toque|tocar|segue|siga|seguir|le|leia|ler|roda|retom[ae]r?|volt[ae]r? a (?:ler|dublar|tocar|falar)|inici[ae]r?|comec[ae]r?)(?: (?:a |de |o |da |do |na )?(?:leitura|dublagem|ler|lendo|dublando|tocando|historia|livro|revista|dai|daqui|disso|ai|onde (?:eu )?(?:parei|parou|estava)|de onde (?:eu )?(?:parei|parou|estava)))*$/.test(q)) return o ? faz(() => X.controlar('continuar')) : abrir('leitura')
  if (/^(?:recomec[ae]r?|rel[ae]|releia|reler)(?: |$)|^(?:comec[ae]r?|le|leia|ler|inici[ae]r?|toca|toque)(?: \w+)* (?:de novo|do (?:comeco|inicio|zero)|outra vez|novamente)$|^volt[ae]r? (?:para |pra |pro |ao |no |do )?(?:o )?(?:comeco|zero|primeira pagina)|^repet\w*(?: (?:a |o |essa |esse )?(?:historia|livro|revista|tudo|hq))$/.test(q) && !/pagina(?! \d)(?!$)|fala|frase/.test(q)) return leitura(async () => { await L.irPagina(1, 0, false); L.rodar(); return ok('Voltei ao começo, dublando') })
  if (/^(?:repete|repita|repetir|le|leia|toca|volt[ae]r?)(?: (?:a |essa |esta |isso |de novo |toda )*)?pagina(?: toda| inteira| de novo| atual)*$/.test(q) && !/^volt/.test(q)) return leitura(async () => { await L.irPagina(d.n, 0, false); L.rodar(); return ok('Repetindo a página ' + d.n) })
  if (/^(?:repete|repita|repetir)(?: (?:a |o |essa |esse |esta |ultima |que (?:voce )?)*(?:fala|frase|isso|parte|trecho|paragrafo|disse|falou))?(?: de novo)?$|^volt[ae]r? (?:essa |esta |a |uma )?(?:frase|parte)$|^repet\w* o que (?:ele|ela|voce) (?:disse|falou)$|^repita o que (?:ele|ela|voce) (?:disse|falou)$/.test(q)) return leitura(() => faz(() => X.controlar('repetir_fala')))
  if (/fala anterior$|^volt[ae]r? (?:uma |a )?fala$/.test(q)) return leitura(() => faz(() => X.controlar('fala_anterior')))
  if (/^(?:pul[ae]r?|proxima|avanc[ae]r?|pass[ae]r?|vai|va)(?: (?:essa|esta|esse|este|o|a|uma|um|para|pra|proximo|proxima|mais))* (?:fala|frase|parte|trecho|paragrafo)$/.test(q)) return leitura(() => faz(() => X.controlar('proxima_fala')))
  // páginas
  if (m = q.match(/^(?:(?:abr[aei]r?|va|vai|ir|pul[ae]r?|volt[ae]r?|avanc[ae]r?|pass[ae]r?|le|leia|coloc[ae]r?|mostr[ae]r?)(?: (?:para|pra|na|ate|a|da|direto))* )?pagina (\d+)$/)) return leitura(() => pag(+m[1]))
  if ((m = q.match(/^(?:va|vai|ir|pul[ae]r?|volt[ae]r?) (?:para |pra |ate )?(?:a |o )?(\d+)$/)) && o) return pag(+m[1])
  if (m = q.match(/^(avanc[ae]r?|pul[ae]r?|volt[ae]r?|pass[ae]r?) (\d+) paginas$/)) return leitura(() => pag(d.n + (/^volt/.test(m[1]) ? -1 : 1) * m[2]))
  if (/^(?:va|vai|ir|pul[ae]r?|avanc[ae]r?)(?: (?:para|pra|pro|ate|a|o|ao))* (?:final|fim|ultima pagina)$|^ultima pagina$/.test(q)) return leitura(() => pag(o.total))
  if (/^(?:(?:va|vai|ir|pass[ae]r?|avanc[ae]r?|pul[ae]r?|vir[ae]r?|le|leia|ler|abr[aei]r?|toca)(?: (?:para|pra|a|essa|esta|uma|de|mais))* )?(?:proxima )?(?:pagina|folha)(?: seguinte)?$|^(?:va|vai|ir) (?:para|pra) frente$|^(?:(?:le|leia|ler|toca|vai|va|abr[aei]r?|pass[ae]r?)(?: (?:para|pra|a|o))* )?proxim[ao]$|^(?:avanc[ae]r?|pass[ae]r?)$/.test(q)) return leitura(async () => d.n >= o.total ? nao('Esta já é a última página.') : { ...await pag(d.n + 1), op: q.length < 9 ? [['Era só a próxima fala', 'próxima fala']] : null })
  if (/^(?:va |vai |ir )?(?:(?:para|pra) )?(?:a )?pagina anterior$|^(?:volt[ae]r?|retorn[ae]r?)(?: (?:para|pra|a|uma|mais))* (?:pagina|folha)(?: anterior| de tras)?$|^(?:va|vai|ir|volt[ae]r?) (?:para |pra )?(?:tras|atras)$|^volt[ae]r?$|^anterior$/.test(q)) return leitura(async () => d.n <= 1 ? nao('Esta já é a primeira página.') : { ...await pag(d.n - 1), op: q.length < 9 ? [['Era só a fala anterior', 'fala anterior']] : null })
  // outra edição da mesma série
  if (/^(?:(?:abr[aei]r?|toca|toque|le|leia|va|vai|coloc[ae]r?|passa|pul[ae]r?|continu[ae]r?)(?: (?:para|pra|pro|com|a|o))* )?(?:proxim[ao]|anterior|seguinte)?\s*(?:revista|edicao|hq|gibi|livro|numero|capitulo|historia|parte)(?: (?:seguinte|anterior|proxim[ao]))?$/.test(q) && /proxim|anterior|seguinte/.test(q)) {
    const b = o || c.obras().filter(x => x.visto && !x.demo).sort((x, y) => y.visto - x.visto)[0], g = b && grupoDe(b, c.obras())?.obras || [], n = g[g.indexOf(b) + (/anterior/.test(q) ? -1 : 1)]; if (!b) return nao('Abra uma história primeiro, e eu acho a próxima dela.')
    return n ? faz(() => X.abrir(n, {})) : nao(`Não tenho ${/anterior/.test(q) ? 'edição antes' : 'a continuação'} de ${b.titulo} na sua estante.`)
  }
  // sair e telas
  if (/^(?:sai|saia|sair|fech[ae]r?)(?: (?:da|do|a|o|de|dessa|desse|essa|esse|esta|este|leitura|historia|livro|revista|hq|leitor|documento|tela|aqui|daqui|disso|ai))*$|^(?:volt[ae]r?|va|vai|ir|lev[ae]r?)(?: (?:para|pra|pro|ao|a|o|na))* (?:estante|inicio|biblioteca|tela inicial|tela principal|pagina inicial|pagina principal|tela de inicio|menu|comeco do app)$/.test(q)) { if (!o) return ok('Você já está na estante'); return { ...await faz(() => X.controlar('sair')), op: /inicio$/.test(q) ? [['Era o começo da história', 'abra ' + o.titulo + ' na página 1']] : null } }
  if (/^(?:(?:coloc[ae]r?|bot[ae]r?|poe|deix[ae]r?|lig[ae]r?|ativ[ae]r?|abr[aei]r?|sai|sair|tir[ae]r?)(?: (?:em|na|a|da|de))* )?tela cheia$/.test(q)) return leitura(() => { if ($('bTela').hidden) return nao('Neste aparelho a tela cheia não está disponível.'); $('bTela').click(); return ok(document.fullscreenElement ? 'Saí da tela cheia' : 'Tela cheia') })
  if (m = q.match(/^(?:abr[aei]r?|mostr[ae]r?|exib[ae]r?|quero|ver|va|vai|ir|entr[ae]r?|procur[ae]r?|ach[ae]r?|encontr[ae]r?|busca|tir[ae]r?|remov[ae]r?|apag[ae]r?|apague|exclu\w+|limp[ae]r?|sincroniz[ae]r?|lig[ae]r?|ligue)(?: (?:em|para|pra))? (.+)$/)) {
    const a = semArt(m[1]), verbo = q.split(' ')[0]
    if (/^(?:elenco|(?:os )?personagens d?(?:essa|esta|a|esse|este|o) (?:historia|livro|revista|hq))$/.test(a)) { if (o) { L.abrirElenco(); return ok('Abri o elenco') } c.acoes.personagens(); return ok('Abri os personagens') }
    if (/^roteiro$|^falas$/.test(a)) return leitura(() => { if ($('roteiro').hidden) $('bRoteiro').click(); return ok('Abri o roteiro') })
    const t = tela(a.replace(/^(?:todas |todos )?(?:as |os )?/, '')); if (t && (t === 'repetidas' || !/^(?:apag|remov|exclu|limp|tir)/.test(verbo))) { c.acoes[t](); return ok(t === 'repetidas' ? 'Estou conferindo as repetidas. Você escolhe quais saem' : 'Abri ' + X.TELAS[t]) }
  }
  // apagar nunca é com ele
  if (/^(?:apag[ae]r?|apague|exclu\w+|delet\w+|remov\w+)|^tir[ae]r? .+ da estante$|^limp[ae]r?/.test(q)) { if (/fila/.test(q)) return faz(() => X.enfileirar([])); if (/memoria|ensinei|aprendeu/.test(q)) return null; const a = q.replace(/^\S+ /, '').replace(/ da estante$/, ''), l = titulos(a).map(x => x.o); return nao('Eu não apago nada, por segurança. Na estante, toque nos três pontos do título e em Tirar da estante.', l.length && l.length < 7 ? { cs: l.map(x => c.cartao(x)) } : {}) }
  // som
  const muito = /muito|bastante|bem/.test(q), num = +(q.match(/(\d+(?:\.\d+)?)/)?.[1] ?? NaN)
  if (/musica|trilha/.test(q)) {
    if (!isNaN(num)) return faz(() => X.ajustar({ trilha: num })); if (/^(?:tir|deslig|desativ|par|sem|silenci|fech|remov)/.test(q)) return faz(() => X.ajustar({ trilha: 0 }))
    if (/^(?:abaix|baix|dimin|reduz|menos)|mais baix/.test(q)) return faz(() => X.ajustar({ trilha: Math.max(5, (op.trilha || .5) * 100 - 20) })); if (/^(?:aument|sob|sub|mais)|mais alt/.test(q)) return faz(() => X.ajustar({ trilha: (op.trilha || .3) * 100 + 20 }))
    if (/^(?:coloc|bot|poe|ponh|lig|ativ|toc|toq|deix|trilha|inici|quero)/.test(q)) return faz(() => X.ajustar({ trilha: 50 })); return null
  }
  if (!/^(?:abr|le|leia|ler|dubl|toc)\w* /.test(q) && /^volume|^sem som|\bsom\b|\bvolume\b|\bmudo\b|^(?:mais|fal[ae]r?|bem|muito|um pouco|menos|ouvir|escutar)(?: \w+){0,3} (?:alto|baixo)$|^(?:aument[ae]r?|abaix[ae]r?|baix[ae]r?|diminu\w+|sob[ae]|suba)(?: mais| bem| muito)*$/.test(q)) {
    const v = Math.round((op.volume ?? 1) * 100), k = muito ? 40 : 20
    if (/^(?:tir|cort|deslig|sem|silenci|zer)|mudo/.test(q)) return faz(() => X.ajustar({ volume: 0 })); if (!isNaN(num)) return faz(() => X.ajustar({ volume: num })); if (/maxim|no talo|tudo/.test(q)) return faz(() => X.ajustar({ volume: 150 })); if (/minim/.test(q)) return faz(() => X.ajustar({ volume: 10 })); if (/metade|medi[oa]/.test(q)) return faz(() => X.ajustar({ volume: 50 })); if (/normal/.test(q)) return faz(() => X.ajustar({ volume: 100 }))
    if (/^(?:volt|lig|ativ)/.test(q)) return faz(() => X.ajustar({ volume: (op.volumeAntes || 1) * 100 }))
    if (/abaix|baix|dimin|reduz|menos/.test(q)) return faz(() => X.ajustar({ volume: Math.max(5, v - k) })); if (/aument|sob|sub|alto|mais/.test(q)) return faz(() => X.ajustar({ volume: v + k })); return null
  }
  // velocidade
  if (/\b(?:velocidade|ritmo|devagar|depressa|rapid[oa]?s?|rapidinho|lent[oa]s?|lentamente|(?:des)?aceler\w*|calm[oa]\w*)\b/.test(q) && !/\bvoz\b/.test(q) && /^(?:mais|menos|velocidade|ritmo|fal|le|leia|ler|aument|dimin|reduz|aceler|desaceler|coloc|bot|deix|mud|volt|muito|bem|toca|dubl)/.test(q)) {
    const v = op.ritmo, k = muito ? .2 : .1; if (!isNaN(num)) return faz(() => X.ajustar({ ritmo: num > 3 ? num / 100 : num })); if (/normal/.test(q)) return faz(() => X.ajustar({ ritmo: 1 }))
    const lento = /devagar|lent|calm|desaceler|dimin|reduz/.test(q) !== /^menos/.test(q); return faz(() => X.ajustar({ ritmo: v + (lento ? -k : k) }))
  }
  // voz e pronúncia
  if (/^(?:fal[ae]r? errad|essa palavra |marc\w+ (?:essa |esta |a )?palavra|marque (?:essa |esta |a )?palavra)/.test(q)) return leitura(() => { L.falouErrado(); return ok('Marquei o trecho. Ele está no Dicionário, para você ensinar o certo') })
  if (/\bvoz\b/.test(q) && !/^(?:aument|abaix|baix|dimin)/.test(q)) {
    if (m = q.match(/^(?:coloc|coloqu|bot|poe|ponh|us)\w* a voz d[oea] (.+?) (?:n[oa]|para|pra)(?: o| a)? (.+)$/)) return vozDe(m[2], m[1])
    if (m = q.match(/^(?:troc|troqu|mud)\w* (?:a|essa|esta) voz (?:por|para|pra) (?:uma |um )?(?:de )?(?:voz )?(.+)$/)) return vozDe('', m[1])
    if (m = q.match(/^(?:a |uma )?voz d[aoe] (\S+)$/)) return vozDe('', m[1])
    if (m = q.match(/^(?:mud|troc|troqu|coloc|coloqu|bot|poe|ponh|us|alter|deix)\w* (?:a |uma )?voz (?:do |da |de |dos )?(?!mulher|homem|menin|masc|fem)(.+?) (?:para|pra|pela|pelo|por|como|de)(?: a| uma| o)?(?: voz)?(?: do| da| de| a| o)? (.+)$/)) return vozDe(m[1], m[2])
    if (m = q.match(/voz (?:(?:de|do|da) )?(mulher|homem|menina|menino|feminina|masculina|idoso|idosa|velho)(?: (?:n[oa]|para|pra|d[oa]) (?:o |a )?(.+))?$/)) return vozDe(m[2], m[1])
    if (m = q.match(/^(?:mud|troc|troqu|alter|escolh)\w* (?:a |de |essa |esta )?voz(?: (?:do|da|de|dele|dela) ?(.*))?$/)) return vozDe(m[1], ''); if (m = q.match(/^(?:mud|troc|troqu|us|coloc|coloqu|bot|poe|ponh)\w* (?:a |para a |pra a )?voz (?:para |pra |do |da |de )(?:o |a )?(\S+)$/)) return vozDe('', m[1]); return null
  }
  // aplicativo
  if (/^(?:atualiz[ae]r?|procur[ae]r?|busca|tem)(?: (?:o|a|por|se tem|uma|nova))*(?: (?:app|aplicativo|versao|atualizac\w+|voce|sistema|vozhq|bitoca|nova versao|versao nova))?$/.test(q) && !/^(?:procur|busca|tem)\w*$/.test(q)) { c.acoes.procurarNova(); return ok('Estou procurando a versão nova') }
  if (/^(?:sincroniz|atualiz|traz|traga|baix)\w* .*(?:nuvem|drive|estante|colecao|biblioteca)/.test(q)) { c.acoes.nuvem(); return ok('Abri a nuvem, onde a sua estante é trazida') }
  if (/^(?:envi|mand|compartilh|instal|pass|baix)\w* .*\b(?:app|aplicativo|apk|vozhq)\b/.test(q)) { if (/baix|instal/.test(q)) c.acoes.apk(); else if (/meu|minha|outro/.test(q)) c.acoes.aparelhos(); else c.acoes.compartilhar(); return ok('Abri a tela para enviar o app') }
  if (/^(?:envi|mand|compartilh)\w* /.test(q)) { const a = q.replace(/^\S+ (?:uma copia )?(?:d[oa] )?/, '').replace(/ (?:para|pra|pro) .*$/, ''), l = titulos(a).map(x => x.o); if (l.length) return nao('Para enviar uma cópia, toque nos três pontos do título, na estante, e em Enviar uma cópia.', { cs: l.slice(0, 3).map(x => c.cartao(x)) }) }
  if (/^(?:adicion|traz|traga|inclu|coloc|coloqu|envi)\w* .*(?:arquivos?|pasta|pdfs?|(?:mais|novas|novos|outras|outros) (?:revistas|hqs|livros))/.test(q)) { c.acoes.adicionar(); return ok('Escolha de onde vêm os arquivos') }
  if (m = q.match(/^(des)?mar(?:ca|que|car) (?:(?:o|a|que) )?(.*?)\s*(?:como )?(nao )?(?:ja )?lid[oa]$/)) {
    const eu = /^(?:|esse|essa|este|esta|isso|(?:esse|essa|este|esta|o|a) (?:livro|revista|hq|historia|documento))$/.test(m[2].trim()), r = eu ? o ? { o } : { nada: 1 } : escolher(m[2]); if (r.nada) return eu ? nao('Qual título eu marco?') : semTitulo(m[2]); if (r.varios || r.serie > 1) return quais(r.varios || titulos(m[2]).map(x => x.o), 'Qual deles eu marco? Diga o número.')
    return faz(() => X.marcar(r.o, !(m[1] || m[3])))
  }
  // fila
  if (m = q.match(/^(?:(?:mont[ae]r?|faz|faca|cri[ae]r?|coloc[ae]r?|coloque|bot[ae]r?|poe)(?: (?:uma|a|na|em))* )?fila (?:(?:de|com|do|da|dos|das|a|o) )*(.+)$/) || q.match(/^(?:coloc[ae]r?|coloque|bot[ae]r?|poe) (.+?) na fila$/) || q.match(/^(?:le|leia|ler|toca|toque|dubl[ae]r?|abr[aei]r?|ouvir) (.*\d+ (?:ao?|ate(?: o)?) \d+)$/)) { const l = porPublicacao(titulos(m[1]).map(x => x.o)).filter(x => !x.demo).sort((a, b) => /\d+ (?:ao?|ate) /.test(m[1]) ? parte(a) - parte(b) : 0); return l.length ? faz(() => X.maratona(l)) : semTitulo(m[1]) }
  if (m = q.match(/^(?:le|leia|ler|toca|toque|dubl[ae]r?|abr[aei]r?|ouvir) (?:o |a )?(.+?) (\d+)(?: e|,)(?: depois| em seguida)?(?: o| a)? (\d+)$/)) { const a = escolher(m[1] + ' ' + m[2]); if (a.varios) return quais(a.varios, 'De qual série?'); const b = a.o && titulos(m[1] + ' ' + m[3]).map(x => x.o).find(x => tronco(x) === tronco(a.o)); return b ? faz(() => X.maratona([a.o, b])) : semTitulo(m[1] + ' ' + (a.o ? m[3] : m[2])) }
  // mostrar, procurar
  if (m = q.match(/^(?:mostr[ae]r?|exib[ae]r?|procur[ae]r?|busca|busque|buscar|ach[ae]r?|encontr[ae]r?|ver|abr[aei]r?|filtr[ae]r?|veja)(?: (.+))?$/)) {
    const a = (m[1] || '').replace(/^(?:(?:por|pelo|pela|tudo|todos|todas)(?: (?:os|as|d[aeo]s?|que (?:e|tem|for) d[aeo]s?|sobre))* )+(?=.)/, x => /^(?:todos|todas|tudo)(?: (?:os|as))? $/.test(x) ? '' : '').trim(), e = ESTANTE(a.replace(/^me /, '')); if (/^(?:tudo|todas?|todos|(?:meus |os )*(?:arquivos|titulos)|(?:a |minha )*(?:estante|biblioteca|colecao)(?: toda| inteira)?)$/.test(a)) { c.acoes.estante(''); return ok('Mostrei a estante inteira') }
    if (e && (!/^abr/.test(q) || /s$/.test(e))) { const k = qualEstante(e); c.acoes.estante(k); return ok('Mostrei a estante de ' + NOMES[k]) }
    if (a && !/^abr/.test(q)) { const l = titulos(a).map(x => x.o); if (l.length) { if (!o) c.acoes.buscar(''); return ok(l.length === 1 ? `Achei ${l[0].titulo}` : `Achei ${l.length} títulos`, { cs: (/\d/.test(a) ? l : porPublicacao(l)).slice(0, 6).map(x => c.cartao(x)), op: l.length > 6 ? [['Ver todos na estante', () => { c.acoes.filtrar(l, a); return null }]] : null }) } return /^mostr/.test(q) ? semTitulo(a) : null }
  }
  // abrir um título: por último, para nunca atropelar outra ordem
  if (m = q.match(/^(abr[aei]r?|le|leia|ler|ouvir|ouca|escut[ae]r?|dubl[ae]r?|toca|toque|tocar|roda|rode|retom[ae]r?|continu[ae]r?|coloc[ae]r?|coloque|bot[ae]r?|poe|ponha|inici[ae]r?|comec[ae]r?|va|vai|ir|volt[ae]r?)(?: (?:a ler|a leitura d[eoa]|lendo|com|(?:para|pra) (?:tocar|ler|ouvir|rodar)|para|pra|pro))? (.+?)(?:,? (?:na|da|a partir da|em|direto na)? ?pagina (\d+))?$/)) { const fraco = /^(?:coloc|bot|poe|ponh|va|ir|volt)/.test(m[1]); return abrir(m[2].replace(/^(?:o|a|os|as|um|uma) /, x => /^(?:um|uma) $/.test(x) ? x : '').trim(), +m[3] || 0, fraco, /^(?:continu|retom)/.test(m[1])) }
  return null
}

/** Não entendeu: aponta as ordens parecidas, sem executar nada. */
const FRASES = ['pausar', 'continuar', 'próxima página', 'página anterior', 'próxima fala', 'fala anterior', 'repetir a fala', 'recomeçar do início', 'voltar para a estante', 'aumentar o volume', 'abaixar o volume', 'tirar o som', 'falar mais devagar', 'falar mais rápido', 'velocidade normal', 'ligar a trilha', 'desligar a trilha', 'mudar a voz do narrador', 'abrir o elenco', 'abrir o roteiro', 'abrir os ajustes', 'abrir o dicionário', 'abrir a nuvem', 'abrir o histórico', 'mostrar os livros', 'mostrar as HQs', 'mostrar os documentos', 'próxima edição', 'marcar como lido', 'tela cheia', 'procurar repetidas', 'atualizar o app', 'adicionar arquivos', 'ler de onde parei']
export const parecidas = q => { const ws = so(q).filter(w => !VAZIO.has(w) && w.length > 2); return FRASES.map(f => { const l = so(f); return [ws.reduce((s, w) => s + (bate(w, l) ? 1 : l.some(x => x.length > 3 && w.length > 3 && x.slice(0, 4) === w.slice(0, 4)) ? .8 : 0), 0), f] }).filter(x => x[0] > .7).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]) }
const POS = ['primeir', 'segund', 'terceir', 'quart', 'quint', 'sext']
/** Resposta a "Qual deles?": "o segundo", "a 3", "o ultimate". */
export function resposta(q, os) { q = q.replace(/^(?:abr\w+|quero|pode ser|e|esse|essa) /, ''); let i = POS.findIndex(p => new RegExp('^(?:o |a )?' + p + '[oa]$').test(q)); if (/^(?:o |a )?ultim[oa]$/.test(q)) i = os.length - 1; if (i >= 0) return os[i]; if (eOrdem(q) || q.split(' ').length > 6) return null; const l = titulos(q, os); if (l.length === 1) return l[0].o; const n = q.match(/^(?:o |a |numero )*(\d)$/)?.[1]; return n && !l.length ? os[n - 1] : null }

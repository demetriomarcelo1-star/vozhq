// VozHQ · Bitoca: ajudante que estuda a coleção sozinho e aprende com o uso. Tudo no aparelho.
import { $, el, icone, recado, op, guardarOp, corDe } from './util.js'
import * as banco from './banco.js'
import * as L from './leitor.js'
import * as A from './audio.js'
import * as IA from './ia.js'
import { VERSAO, NOVIDADES, GUIA, normal } from './guia.js'
import { natural } from './arquivos.js'
import { porPublicacao, publicada, porExtenso, faltando } from './cronologia.js'

const VAZIAS = new Set('a o as os um uma uns umas de do da dos das em no na nos nas e ou que se por para pra pro com sem ao aos eu ele ela eles elas voce voces me te meu minha seu sua isso isto esse essa este esta aquele aquela qual quais quem onde quando como porque foi era ser sao esta estao tem ter tinha ja nao sim mais muito la aqui ai so tambem entao mas quero queria pode poderia favor cena pagina revista hq gibi historia fala falas disse diz dizem falou parte momento app bitoca ver mostra mostre ache acha achar encontre encontrar procure procura procurar busca buscar buscando livro qualquer sobre'.split(' '))
/** Radical simples: "destruiu", "destrói" e "destruir" se encontram. */
const raiz = w => { w = w.replace(/(?:mente)$/, ''); if (w.length > 4) w = w.replace(/(?:ando|endo|indo|aram|eram|iram|aria|eria|iria|ava|avam|ou|eu|iu|ar|er|ir|oes|aes|ais|eis|oi|os|as|es|is|a|o|e|s|i|u)$/, ''); return w.slice(0, 7) }
const palavras = s => (normal(s).match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !VAZIAS.has(w)).map(raiz)

// ───────── memória ─────────
const NOVA = () => ({ fatos: [], cliques: {}, termos: {}, estudadas: 0 })
let mem = NOVA(), obrasDe = () => [], acoes = {}
const guardar = () => banco.salvar('geral', 'bitoca', mem).catch(e => console.warn('memória do Bitoca', e))
export const memoria = () => mem
export async function restaurar(m) { if (!m) return; const ja = new Set(mem.fatos.map(f => f.q)); mem.fatos.push(...(m.fatos || []).filter(f => f?.q && f?.r && !ja.has(f.q))); mem.cliques = { ...m.cliques, ...mem.cliques }; await guardar() }

// ───────── estudo: lê os roteiros prontos e monta o índice ─────────
let docs = [], df = new Map(), juntos = new Map(), gente = new Map(), vistos = new Map(), estudando = null
function estudarPagina(k, r) {
  if (vistos.get(k) === r) return; const i = k.lastIndexOf(':'), id = k.slice(0, i), p = +k.slice(i + 1); if (vistos.has(k)) docs = docs.filter(d => d.k !== k); vistos.set(k, r)
  const naPag = new Set()
  r.falas.forEach((f, j) => {
    const t = [...new Set(palavras(f.texto))], q = palavras(f.quem); docs.push({ k, id, p, j, quem: f.quem, texto: f.texto, emocao: f.emocao, t: new Set([...t, ...q]) })
    for (const w of new Set([...t, ...q])) df.set(w, (df.get(w) || 0) + 1)
    for (const a of t.slice(0, 14)) { let m = juntos.get(a); if (!m) juntos.set(a, m = new Map()); for (const b of t) if (a !== b) m.set(b, (m.get(b) || 0) + 1) } // palavras que andam juntas
    if (!/^Voz \d+$/.test(f.quem) && f.quem !== 'Narrador') { let g = gente.get(f.quem); if (!g) gente.set(f.quem, g = { n: 0, com: new Map(), emo: new Map(), obras: new Set() }); g.n++; g.obras.add(id); if (f.emocao !== 'Natural') g.emo.set(f.emocao, (g.emo.get(f.emocao) || 0) + 1); naPag.add(f.quem) }
  })
  for (const a of naPag) for (const b of naPag) if (a !== b) { const c = gente.get(a).com; c.set(b, (c.get(b) || 0) + 1) }
}
export function estudar() {
  return estudando ||= (async () => {
    const vivas = new Set(obrasDe().map(o => o.id)); docs = docs.filter(d => vivas.has(d.id))
    let n = 0; for (const k of await banco.chaves('roteiros')) { if (vistos.has(k) && !k.startsWith((L.atual()?.id || '\u0000') + ':')) continue; if (!vivas.has(k.slice(0, k.lastIndexOf(':')))) continue; try { const r = await banco.ler('roteiros', k); if (r?.falas) estudarPagina(k, { falas: r.falas.filter(f => f?.texto).map(f => f.quem ? f : { ...f, quem: 'Narrador' }) }) } catch (e) { console.warn('estudo', k, e) }; if (++n % 40 === 0) await new Promise(r => setTimeout(r)) }
    if (mem.estudadas !== vistos.size) { mem.estudadas = vistos.size; await guardar() }
  })().catch(e => console.warn('estudo', e)).finally(() => estudando = null)
}
/** Palavras parecidas descobertas na própria coleção (associação por coocorrência). */
function parentes(w) { const m = juntos.get(w), n = df.get(w) || 1; if (!m || n < 2) return []; return [...m].filter(([, c]) => c > 1).map(([b, c]) => [b, c / Math.sqrt(n * (df.get(b) || 1))]).filter(x => x[1] > .4).sort((a, b) => b[1] - a[1]).slice(0, 3) }
function acharFalas(q, { obra, quem } = {}) {
  const ws = [...new Set(palavras(q))]; if (!ws.length) return []; const N = docs.length + 1, pesos = new Map(ws.map(w => [w, 1]))
  for (const w of ws) for (const [b, c] of parentes(w)) if (!pesos.has(b)) pesos.set(b, c * .3)
  for (const w of ws) for (const b of mem.termos[w] || []) if (!pesos.has(b)) pesos.set(b, .5)
  const idf = w => Math.log(1 + N / ((df.get(w) || 0) + .5)), pag = new Map(); for (const d of docs) { if (obra && d.id !== obra) continue; let m = pag.get(d.k); if (!m) pag.set(d.k, m = new Set()); for (const w of ws) if (d.t.has(w)) m.add(w) }
  const max = ws.reduce((s, w) => s + idf(w), 0), out = []
  for (const d of docs) {
    if (obra && d.id !== obra || quem && normal(d.quem) !== normal(quem)) continue; let s = 0; for (const [w, p] of pesos) if (d.t.has(w)) s += p * idf(w); if (!s) continue
    for (const w of pag.get(d.k)) if (!d.t.has(w)) s += idf(w) * .45 // o resto da cena pode estar no balão ao lado
    s = s / max + (mem.cliques[ws.join(' ')]?.[d.k] || 0) * .4; out.push({ d, s })
  }
  const jafoi = new Set(); return out.sort((a, b) => b.s - a.s).filter(x => x.s > .42 && !jafoi.has(x.d.k) && jafoi.add(x.d.k)).slice(0, 4)
}
const parecido = (a, b) => { const x = new Set(palavras(a)), y = new Set(palavras(b)); if (!x.size || !y.size) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.sqrt(x.size * y.size) }
function acharObras(q) { const ws = palavras(q), nums = (q.match(/\d+/g) || []); if (!ws.length && !nums.length) return []; return obrasDe().map(o => { const t = new Set(palavras([o.titulo, o.serie, o.pasta, o.ano].join(' '))); let s = 0; for (const w of ws) if (t.has(w)) s += 1; for (const n of nums) if (new RegExp('(?:^|\\D)0*' + +n + '(?:\\D|$)').test(o.titulo)) s += .8; return { o, s: s / Math.max(1, ws.length + nums.length * .4) } }).filter(x => x.s >= .5).sort((a, b) => b.s - a.s || natural(a.o.titulo, b.o.titulo)) }
function acharAjuda(q) { const ws = new Set(palavras(q)); if (!ws.size) return []; return GUIA.map(g => { const t = palavras(g.t), k = palavras(g.k || ''), p = palavras(g.p + ' ' + (g.passos || []).join(' ')); let s = 0; for (const w of ws) s += t.includes(w) ? 1 : k.includes(w) ? .85 : p.includes(w) ? .4 : 0; return { g, s: s / Math.sqrt(ws.size) + (mem.cliques[[...ws].join(' ')]?.['guia:' + g.id] || 0) * .3 } }).filter(x => x.s > .5).sort((a, b) => b.s - a.s) }

// ───────── respostas ─────────
const nomeObra = id => obrasDe().find(o => o.id === id)?.titulo || 'obra removida', pl = (n, a, b) => `${n} ${n === 1 ? a : b}`
const cartaoObra = (o, pag, ch) => ({ capa: o.id, t: o.titulo, s: pag ? 'Página ' + pag : o.visto ? `Página ${o.pagina || 1} de ${o.total}` : o.serie, fazer: () => acoes.abrir(o, pag), ch })
let ultima = null, esperandoAula = ''
const temAlgum = s => new RegExp('(?<![a-z])(?:' + s + ')(?![a-z])')

export async function responder(texto) {
  const cru = texto.trim(), q = normal(cru).replace(/[?!.]+$/, '').replace(/^(?:ei |oi |ola |e ai )?bitoca[, ]+/, ''), aberta = L.atual(); await estudar(); let m
  // ensinar
  if (esperandoAula) { const p = esperandoAula; esperandoAula = ''; if (!/^(?:nao|deixa|esquece|cancela)/.test(q)) return ensinar(p, cru); return { t: 'Tudo bem, fica para outra hora.' } }
  if (m = cru.match(/^(?:bitoca[, ]+)?(?:aprend[ae]|lembr[ae]|guard[ae]|anot[ae]|decor[ae])(?: isso)?:?(?: que)? (.{4,})/i)) { const s = m[1].match(/^(.{2,60}?) (?:é|são|significa|quer dizer|=) (.+)$/i); return s ? ensinar(s[1], m[1]) : ensinar(m[1], m[1]) }
  if (m = cru.match(/^quando eu (?:disser|falar|perguntar) ["“]?(.+?)["”]?,? (?:responda|diga|é|quer dizer|significa|quero dizer) ["“]?(.+?)["”]?$/i)) {
    if (/quer|signif|é/i.test(m[0].slice(m[0].indexOf(m[1]) + m[1].length, m[0].lastIndexOf(m[2])))) { for (const a of palavras(m[1])) mem.termos[a] = [...new Set([...(mem.termos[a] || []), ...palavras(m[2])])].slice(-8); mem.fatos.push({ q: m[1], r: m[1] + ' quer dizer ' + m[2], em: Date.now(), alias: m[2] }); await guardar(); return { t: `Entendi: “${m[1]}” é o mesmo que “${m[2]}”. Já vale nas buscas.` } }
    return ensinar(m[1], m[2])
  }
  if (m = cru.match(/^["“]?(.{2,30}?)["”]? (?:se fala|se pronuncia|se lê|pronuncia-se|fala-se) ["“]?(.{2,40}?)["”]?[.!]?$/i)) { if (!/^como/i.test(m[1])) { const ps = L.minhasPronuncias().filter(p => p[0].toLowerCase() !== m[1].toLowerCase()); localStorage.setItem('vozhq.pron', JSON.stringify([[m[1], m[2]], ...ps])); L.recarregarPronuncias(); return { t: `Anotado. Vou falar ${m[1]} assim: “${m[2]}”.` } } }
  if (/(?:que|quanto) (?:voce |tu )?(?:ja )?(?:aprendeu|sabe|lembra)|sua memoria/.test(q) && !/sobre|fazer/.test(q)) return contar()
  if (m = q.match(/^(?:esquec[ae]|apagu?[ae] da memoria)(?: que| de| tudo)?\s*(.*)/)) { if (/tudo/.test(q)) return { t: 'Apago tudo o que você me ensinou? O que estudei nas revistas eu reaprendo sozinho.', op: [['Apagar o que ensinei', async () => { mem = { ...NOVA(), estudadas: mem.estudadas }; await guardar(); return { t: 'Pronto, memória limpa.' } }]] }; const f = mem.fatos.map(f => [parecido(f.q + ' ' + f.r, m[1]), f]).sort((a, b) => b[0] - a[0])[0]; if (f?.[0] > .3) { mem.fatos = mem.fatos.filter(x => x !== f[1]); await guardar(); return { t: `Esqueci: “${f[1].r}”.` } } return { t: 'Não achei isso na minha memória.' } }
  if (/^(?:oi|ola|e ai|bom dia|boa tarde|boa noite|opa)(?: |$)/.test(q) && q.length < 22) return { t: saudacao(), sug: sugestoes() }
  if (/^(?:obrigad|valeu|brigad)/.test(q)) return { t: 'Disponha! Minhas antenas estão sempre ligadas.' }
  // versão
  if (temAlgum('versao|novidades?|atualizacao|o que mudou|o que ha de novo').test(q) && !/como/.test(q)) return { t: `Você está na versão ${VERSAO}. O que chegou nela:`, li: NOVIDADES[0].itens, op: [['Ver todas', () => acoes.novidades()]] }
  // comandos
  if (/(?:mais|fal[ae]|leia|ler|bem) (?:rapid|depress)|aceler/.test(q)) return ritmo(1.1)
  if (/mais (?:devagar|lent|calm)|desaceler|fal[ae] devagar/.test(q)) return ritmo(.9)
  if (/(?:lig|ativ|toc|coloc|poe|bot)\w* .*(?:trilha|musica)/.test(q)) { op.trilha = .5; guardarOp(); return { t: 'Trilha de cinema ligada em 50%. Ela segue o clima da cena.' } }
  if (/(?:deslig|desativ|par|tir)\w* .*(?:trilha|musica)/.test(q)) { op.trilha = 0; guardarOp(); A.tocarTrilha(null); return { t: 'Trilha desligada.' } }
  if (/^como|^o que e|^da para|^posso|ajuda|nao consigo|nao funciona|por que/.test(q)) { const g = acharAjuda(q); if (g[0]?.s > .75) return guia(g) }
  if (/resum|o que (?:ja )?aconteceu|ate aqui|relembr/.test(q)) return resumir(acharObras(q)[0]?.o || aberta || obrasDe().filter(o => o.visto && !o.demo).sort((a, b) => b.visto - a.visto)[0] || obrasDe().find(o => o.demo))
  if (/(?:quant[oa]s?|estatistic|numeros)/.test(q)) return numeros(q)
  if (/(?:indic|suger|recomend|proxim[ao] (?:leitura|historia|hq|revista|edicao)|o que (?:eu )?(?:leio|posso ler|ler))/.test(q)) return sugerir()
  if (m = q.match(/^(?:quem (?:e|foi|era|sao)|me fal[ae] (?:do|da|sobre)|fal[ae] sobre|o que (?:voce )?sabe sobre|conhece) (?:o |a |os |as )?(.+)/)) { const r = perfil(m[1]); if (r) return r }
  if (m = q.match(/^(?:abr[aei]r?|ler?|leia|continuar?|retomar?|dubl[ae]r?|toc[ae]r?|quero (?:ler|ouvir))\s*(?:a |o |hq |revista |livro )*(.*)/)) { const alvo = m[1].replace(/pagina \d+/, '').trim(), pg = +q.match(/pagina (\d+)/)?.[1] || 0; if (!alvo && pg && aberta) return L.irPagina(pg), { t: 'Indo para a página ' + pg + '.' }; const r = alvo ? acharObras(alvo) : obrasDe().filter(o => o.visto && !o.lido).sort((a, b) => b.visto - a.visto).slice(0, 1).map(o => ({ o, s: 1 })); if (r.length === 1 || r[0] && r[0].s > (r[1]?.s || 0) + .2) { acoes.abrir(r[0].o, pg); return { t: `Abrindo ${r[0].o.titulo}.` } } if (r.length) return { t: 'Achei mais de uma. Qual delas?', cs: r.slice(0, 5).map(x => cartaoObra(x.o)) } }
  // o que foi ensinado
  const f = mem.fatos.filter(f => !f.alias).map(f => [parecido(f.q, q), f]).sort((a, b) => b[0] - a[0])[0]; if (f?.[0] > .7) { f[1].usos = (f[1].usos || 0) + 1; guardar(); return { t: f[1].r.replace(/^meu(?= )/i, 'Seu').replace(/^minha(?= )/i, 'Sua').replace(/^\p{Ll}/u, c => c.toUpperCase()), op: [['Não era isso', async () => { mem.fatos = mem.fatos.filter(x => x !== f[1]); await guardar(); esperandoAula = cru; return { t: 'Certo, apaguei. Qual é a resposta certa?' } }]] } }
  // cenas, revistas e ajuda disputam pela melhor pontuação
  const cena = /onde|quando|cena|pagina|quem (?:disse|diz|fal|grit|quebr|destr|mat|salv)|em que|momento|fala em que/.test(q), nesta = /nest|dest|aqui|atual/.test(q) && aberta?.id
  let quem = ''; for (const n of gente.keys()) if (new RegExp('(?:^| )' + normal(n) + ' (?:diz|disse|fala|falou|grita|gritou)').test(q)) quem = n
  const fs = acharFalas(quem ? q.replace(normal(quem), '') : q, { obra: nesta, quem }), os = acharObras(q), gs = acharAjuda(q)
  if (fs.length && (cena || fs[0].s > .8 && !(os[0]?.s > .8))) return cenas(fs, q)
  if (os[0]?.s > .6) return { t: os.length === 1 ? 'É esta?' : `Achei ${pl(os.length, 'título', 'títulos')}.`, cs: os.slice(0, 6).map(x => cartaoObra(x.o)), op: os.length > 6 ? [['Ver todos na estante', () => acoes.buscar(cru)]] : null }
  if (gs[0]?.s > .75) return guia(gs)
  const r = perfil(q); if (r) return r
  if (IA.disponivel() && navigator.onLine) try { return await comIA(cru, fs) } catch (e) { console.warn(e) }
  if (fs.length) return cenas(fs, q)
  ultima = cru; const naoLidas = obrasDe().filter(o => !o.demo && !vistos.has(o.id + ':1')).length
  return { t: 'Essa eu ainda não sei.' + (cena && naoLidas ? ` Só procuro cenas em páginas já lidas pelo app: estudei ${mem.estudadas} até agora.` : ''), op: [['Ensinar a resposta', () => { esperandoAula = cru; return { t: `Sou todo ouvidos. O que devo responder para “${cru}”?` } }], ...(naoLidas && cena ? [['Estudar a coleção', () => acoes.estudarColecao()]] : []), ['Abrir o guia', () => acoes.ajuda()]] }
}
async function ensinar(q, r) { mem.fatos = mem.fatos.filter(f => parecido(f.q, q) < .95); mem.fatos.push({ q, r, em: Date.now() }); await guardar(); return { t: `Aprendi. Quando perguntarem sobre “${q}”, eu respondo: “${r}”.` } }
function ritmo(k) { op.ritmo = Math.round(Math.min(1.3, Math.max(.8, op.ritmo * k)) * 100) / 100; guardarOp(); $('velocidade').textContent = String(op.ritmo).replace('.', ',') + '×'; return { t: `Ritmo em ${String(op.ritmo).replace('.', ',')}×. Vale a partir da próxima fala.` } }
const guia = gs => { const g = gs[0].g; return { t: g.t + '. ' + (g.p || ''), li: g.passos, op: [...(g.acao ? [['Me leva lá', () => acoes[g.acao]()]] : []), ...gs.slice(1, 3).filter(x => x.s > gs[0].s * .6).map(x => [x.g.t, () => { aprenderClique('guia:' + x.g.id); return guia([x]) }])] } }
function cenas(fs, q) { return { t: fs.length === 1 ? 'Encontrei a cena.' : 'Encontrei estas cenas, a mais provável primeiro.', cs: fs.map(({ d }) => { const o = obrasDe().find(o => o.id === d.id); return o && { capa: o.id, t: `${d.quem}: “${d.texto.length > 130 ? d.texto.slice(0, 128) + '…' : d.texto}”`, s: `${o.titulo}, página ${d.p}`, fazer: () => { aprenderClique(d.k, q); acoes.abrir(o, d.p, d.j) } } }).filter(Boolean) } }
/** O resultado escolhido sobe nas próximas buscas parecidas, e as palavras da pergunta ganham parentes novos. */
function aprenderClique(alvo, q = normal(ultima || '')) { const ws = [...new Set(palavras(q))], k = ws.join(' '); if (!k) return; const c = mem.cliques[k] ||= {}; c[alvo] = Math.min(3, (c[alvo] || 0) + 1); const d = docs.find(d => d.k === alvo); if (d) for (const w of ws) if (!df.has(w)) mem.termos[w] = [...new Set([...(mem.termos[w] || []), ...[...d.t].filter(x => df.get(x) < 12).slice(0, 3)])].slice(-8); const ks = Object.keys(mem.cliques); if (ks.length > 500) delete mem.cliques[ks[0]]; guardar() }
function perfil(nome) {
  const alvo = normal(nome).replace(/^(?:o|a|os|as) /, ''), n = [...gente.keys()].find(k => normal(k) === alvo) || [...gente.keys()].find(k => normal(k).split(/[ -]/).includes(alvo)), citado = docs.filter(d => new RegExp('(?:^|[^a-z])' + alvo.replace(/[^a-z0-9 -]/g, '') + '(?:[^a-z]|$)').test(normal(d.texto)))
  if (!n && citado.length < 1 || alvo.length < 3) return null; const g = gente.get(n), nm = n || nome.replace(/(^| )\p{L}/gu, c => c.toUpperCase()), linhas = []
  const narr = citado.filter(d => d.quem === 'Narrador').sort((a, b) => (/ (?:e|era|deus|conhecido|um|uma) /.test(normal(b.texto)) - / (?:e|era|deus|conhecido|um|uma) /.test(normal(a.texto))) || b.texto.length - a.texto.length)[0]
  if (g) { linhas.push(`Tem ${pl(g.n, 'fala', 'falas')} em ${[...g.obras].slice(0, 3).map(nomeObra).join(', ')}.`); const c = [...g.com].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); if (c.length) linhas.push('Divide cenas com ' + c.join(', ') + '.'); const e = [...g.emo].sort((a, b) => b[1] - a[1])[0]; if (e) linhas.push('Emoção mais comum: ' + e[0].toLowerCase() + '.') }
  if (narr) linhas.push(`O narrador conta: “${narr.texto}”`)
  const outros = citado.filter(d => d.quem !== nm && d.quem !== 'Narrador').slice(0, 1); if (outros[0]) linhas.push(`${/^Voz /.test(outros[0].quem) ? 'Alguém' : outros[0].quem} diz: “${outros[0].texto.slice(0, 160)}”`)
  const d = docs.find(d => d.quem === n) || citado[0]; return { t: `O que aprendi sobre ${nm} lendo a sua coleção:`, li: linhas, cs: d ? cenas([{ d }], alvo).cs : null }
}
async function resumir(o) {
  if (!o) return { t: 'Abra uma história primeiro, e eu resumo o que já foi lido.' }; const lim = o.lido ? 1e9 : o.pagina || 1, ds = docs.filter(d => d.id === o.id && d.p <= lim).sort((a, b) => a.p - b.p || a.j - b.j); if (ds.length < 3) return { t: `Ainda li pouco de ${o.titulo} para resumir.` }
  if (IA.disponivel() && navigator.onLine) try { return { t: await IA.conversar(`Resuma em até 5 frases, em português do Brasil, a história até aqui, sem inventar nada além das falas.\n\n${ds.slice(-160).map(d => d.quem + ': ' + d.texto).join('\n').slice(-14000)}`) } } catch (e) { console.warn(e) }
  const nar = ds.filter(d => d.quem === 'Narrador' && d.texto.length > 28 && d.texto.length < 320), esc = nar.length > 2 ? nar : ds.filter(d => d.texto.length > 45), pas = Math.max(1, esc.length / 6), li = []; for (let i = 0; i < esc.length && li.length < 6; i += pas) { const d = esc[i | 0]; li.push(`Pág. ${d.p}: ${d.quem === 'Narrador' ? '' : d.quem + ', '}“${d.texto}”`) }
  const c = {}; ds.forEach(d => !/^(?:Narrador|Voz )/.test(d.quem) && (c[d.quem] = (c[d.quem] || 0) + 1)); const ps = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]); return { t: `${o.titulo}, até a página ${Math.min(lim, o.total || lim)}.` + (ps.length ? ' Em cena: ' + ps.join(', ') + '.' : ''), li }
}
function numeros() { const os = obrasDe().filter(o => !o.demo), l = os.filter(o => o.lido).length, a = os.filter(o => o.visto && !o.lido).length, top = [...gente].sort((a, b) => b[1].n - a[1].n)[0]; return { t: 'Sua coleção em números:', li: [pl(os.length, 'título', 'títulos') + ' em ' + pl(new Set(os.map(o => o.serie)).size, 'série', 'séries'), pl(l, 'lido', 'lidos') + ', ' + a + ' em andamento', pl(vistos.size, 'página estudada', 'páginas estudadas') + ' e ' + pl(docs.length, 'fala', 'falas'), top && `Quem mais fala: ${top[0]}`].filter(Boolean) } }
function sugerir() { const os = porPublicacao(obrasDe().filter(o => !o.demo)), l = os.filter(o => o.visto && !o.lido).sort((a, b) => b.visto - a.visto)[0], u = os.filter(o => o.lido).sort((a, b) => b.visto - a.visto)[0], s = u && os.filter(o => o.serie === u.serie), p = s?.[s.indexOf(u) + 1], fav = {}; os.forEach(o => o.visto && (fav[o.serie] = (fav[o.serie] || 0) + 1)); const f = Object.entries(fav).sort((a, b) => b[1] - a[1])[0]?.[0], n = os.find(o => o.serie === f && !o.visto) || os.filter(o => !o.visto)[Math.random() * os.filter(o => !o.visto).length | 0], r = [...new Set([l, p, n].filter(Boolean))]; return r.length ? { t: l ? 'Eu começaria por onde você parou.' : 'Aposto nesta:', cs: r.slice(0, 3).map(o => cartaoObra(o)) } : { t: 'Sua estante ainda está vazia. Traga umas revistas e eu escolho.', op: [['Adicionar', () => acoes.adicionar()]] } }
function contar() { const n = Object.keys(mem.cliques).length; return { t: `Estudei ${pl(vistos.size, 'página', 'páginas')} sozinho, conheço ${pl(gente.size, 'personagem', 'personagens')} e afinei ${pl(n, 'busca', 'buscas')} com as suas escolhas.` + (mem.fatos.length ? ' Você me ensinou:' : ' Você ainda não me ensinou nada: diga “aprenda que…”.'), fatos: mem.fatos } }
async function comIA(p, fs) { const ctx = fs.map(({ d }) => `[${nomeObra(d.id)}, pág. ${d.p}] ${d.quem}: ${d.texto}`).join('\n'), t = await IA.conversar(`Você é o Bitoca, robozinho ajudante de um leitor de quadrinhos dublado. Responda em português do Brasil, em até 4 frases, sem inventar cenas. Títulos na estante: ${obrasDe().slice(0, 60).map(o => o.titulo).join('; ')}.\nTrechos lidos:\n${ctx || 'nenhum'}\nTópicos do guia: ${GUIA.map(g => g.t + ': ' + g.p).join(' | ').slice(0, 6000)}\n\nPergunta: ${p}`); return { t, op: [['Guardar resposta', () => ensinar(p, t)]], cs: fs.length ? cenas(fs.slice(0, 2), p).cs : null } }

// ───────── painel ─────────
export const cara = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-72 -128 144 140'); s.setAttribute('class', 'bitoca'); s.innerHTML = '<path d="M0-74v-34" stroke="#17110f" stroke-width="7"/><circle cx="0" cy="-114" r="11" fill="#e6392f"/><rect x="-66" y="-76" width="132" height="82" rx="30" fill="#7cc3cf" stroke="#17110f" stroke-width="6"/><rect x="-48" y="-56" width="96" height="44" rx="21" fill="#12262c"/><g class="olhos" fill="#7cf0ff"><circle cx="-20" cy="-34" r="10"/><circle cx="20" cy="-34" r="10"/></g>'; return s }
const saudacao = () => { const h = new Date().getHours(); return (h < 5 ? 'Madrugada boa para um gibi.' : h < 12 ? 'Bom dia!' : h < 18 ? 'Boa tarde!' : 'Boa noite!') + ' O que vamos achar?' }
const sugestoes = () => { const o = L.atual(), g = [...gente].sort((a, b) => b[1].n - a[1].n)[0]?.[0]; return [o ? 'Resuma até aqui' : 'O que eu leio agora?', g ? `Quem é ${g}?` : 'O que você faz?', o ? 'Mais devagar' : 'Como troco uma voz?', 'O que você aprendeu?'] }
let falarAlto = localStorage.getItem('vozhq.bitocavoz') === '1', capaDe = async () => ''
function balao(r) {
  const n = el('div', { class: 'msg dele' }, el('p', {}, r.t)); if (r.li?.length) n.append(el('ul', {}, r.li.map(x => el('li', {}, x))))
  if (r.fatos?.length) n.append(el('ul', { class: 'fatos' }, r.fatos.map(f => el('li', {}, el('span', {}, f.r), el('button', { class: 'ic', 'aria-label': 'Esquecer: ' + f.r, onclick: async e => { mem.fatos = mem.fatos.filter(x => x !== f); await guardar(); e.target.closest('li').remove() } }, icone('x'))))))
  for (const c of r.cs || []) { const im = el('img', { alt: '' }); capaDe(c.capa).then(u => u && (im.src = u)); n.append(el('button', { class: 'achado', onclick: () => { c.fazer(); if (innerWidth < 820) fecharPainel() } }, im, el('span', {}, el('b', {}, c.t), el('small', {}, c.s || '')))) }
  if (r.op?.length) n.append(el('div', { class: 'fichas' }, r.op.map(([t, f]) => el('button', { onclick: async e => { e.target.closest('.fichas').remove(); const x = await f(); if (x?.t) dizer(x) } }, t)))); if (r.sug) n.append(el('div', { class: 'fichas' }, r.sug.map(s => el('button', { onclick: () => enviar(s) }, s)))); return n
}
function dizer(r) { const c = $('conversa'), n = balao(r); c.append(n); n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (falarAlto && r.t && !L.depurar().tocando) { const f = { texto: r.t.slice(0, 260), quem: 'Bitoca', emocao: 'Alegria', forca: .4 }; A.ligar(); L.prepararTexto().then(() => A.dublar(A.preparar(f, { voz: 'orion' }, op), f)).catch(() => {}) } }
export async function enviar(t) { t = t.trim(); if (!t) return; ultima = t; $('conversa').append(el('div', { class: 'msg eu' }, t)); $('pergunta').value = ''; const p = el('div', { class: 'msg dele pensando' }, 'Procurando'); $('conversa').append(p); p.scrollIntoView({ block: 'nearest' }); let r; try { r = await responder(t) } catch (e) { console.error(e); r = { t: 'Dei um curto aqui. Tenta perguntar de outro jeito?' } } p.remove(); if (r) dizer(r) }
export function abrirPainel() { $('bitoca').hidden = false; document.body.classList.add('combitoca'); if (!$('conversa').children.length) estudar().then(() => { const nova = localStorage.getItem('vozhq.bitocaversao') !== VERSAO; dizer({ t: nova ? `Oi, eu sou o Bitoca! Acho revistas, cenas e falas, e estudo sua coleção enquanto você escuta. Já li o guia da versão ${VERSAO}.` : saudacao(), sug: sugestoes() }); localStorage.setItem('vozhq.bitocaversao', VERSAO) }); if (innerWidth > 820) $('pergunta').focus() }
export function fecharPainel() { $('bitoca').hidden = true; document.body.classList.remove('combitoca') }
export async function iniciar({ obras, capa, ...a }) {
  obrasDe = obras; capaDe = async id => { const o = obras().find(o => o.id === id); return o ? capa(o) : '' }; acoes = { ...a, bitoca: () => dizer({ t: 'Estou aqui! Pode perguntar.', sug: sugestoes() }) }; mem = { ...NOVA(), ...await banco.ler('geral', 'bitoca') }
  $('versaoBitoca').textContent = 'Guia da versão ' + VERSAO; $('caraBitoca').append(cara()); $('abrirBitoca').prepend(cara()); $('bBitoca').prepend(cara())
  $('abrirBitoca').onclick = $('bBitoca').onclick = () => $('bitoca').hidden ? abrirPainel() : fecharPainel(); $('fecharBitoca').onclick = fecharPainel
  $('formBitoca').onsubmit = e => { e.preventDefault(); enviar($('pergunta').value) }
  const v = $('vozBitoca'), pintar = () => v.setAttribute('aria-pressed', falarAlto); pintar(); v.onclick = () => { falarAlto = !falarAlto; localStorage.setItem('vozhq.bitocavoz', falarAlto ? '1' : '0'); pintar(); if (!falarAlto && !L.depurar().tocando) A.parar(); recado(falarAlto ? 'Bitoca vai responder em voz alta' : 'Bitoca em silêncio') }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (R && !window.VozNativa) { $('micBitoca').hidden = false; $('micBitoca').onclick = () => { const r = new R(); r.lang = 'pt-BR'; r.onresult = e => enviar(e.results[0][0].transcript); r.onerror = e => recado(e.error === 'not-allowed' ? 'O microfone está bloqueado neste navegador' : 'Não ouvi. O ditado precisa de internet.'); r.start(); recado('Pode falar', 4000) } }
}

// VozHQ · Diretor com IA (opcional): um modelo multimodal lê a página inteira, reconhece os personagens e dirige a cena.
const PEDIDO = (ctx) => `Você é diretor de dublagem brasileiro. Analise esta página de quadrinhos e devolva TODAS as falas na ordem correta de leitura (quadro a quadro${ctx.manga ? ', da direita para a esquerda: é mangá' : ''}).
Transcreva fielmente o texto de cada balão e recordatório em português, corrigindo só acentos e hifenização de fim de linha. Não invente texto. Ignore créditos, número de página, marcas de scan e onomatopeias desenhadas.
Descubra quem fala seguindo a ponta do rabicho até a boca ou o corpo mais próximo, e confirme pelo figurino e pelo contexto. Quem é chamado ou citado no texto ("Thor, cuidado!", "É o Hulk!") quase nunca é quem fala. Figurante não recebe nome de herói. Caixa que conta tempo, lugar ou ação de outros é "Narrador"; caixa em primeira pessoa é pensamento do personagem. Use o nome mais conhecido no Brasil. Recordatórios são "Narrador". Se não souber o nome, descreva em 2 palavras (ex.: "Policial ruivo") e use sempre o mesmo.
Obra: ${ctx.titulo || 'desconhecida'}. Personagens já vistos: ${ctx.conhecidos?.join(', ') || 'nenhum'}.
Últimas falas da página anterior: ${ctx.antes || 'nenhuma'}.
Responda SOMENTE um JSON: {"falas":[{"quem":"","texto":"","caixa":[ymin,xmin,ymax,xmax],"quadro":[ymin,xmin,ymax,xmax],"genero":"m|f","idade":"crianca|jovem|adulto|idoso","tipo":"humano|monstro|robo|divino|armadura","emocao":"${ctx.emocoes.join('|')}","forca":0.0}]}
"caixa" envolve o texto e "quadro" o quadrinho, em coordenadas de 0 a 1000 relativas à página. "forca" é a intensidade dramática de 0 a 1.`

export const cfg = () => { try { return JSON.parse(localStorage.getItem('vozhq.ia') || '{}') } catch { return {} } }
export const salvarCfg = c => { acordarIA(); localStorage.setItem('vozhq.ia', JSON.stringify(c)) }
export const disponivel = () => { const c = cfg(); return c.ligada && !!c.chave }
/** A IA também lê as páginas das HQs? É separado do Bitoca: gasta mais do limite grátis. */
export const dirige = () => disponivel() && cfg().dirigir !== false

const API = 'https://generativelanguage.googleapis.com/v1beta/'
export async function listarModelos(chave) {
  const r = await fetch(API + 'models?pageSize=200', { headers: { 'x-goog-api-key': chave } })
  if (!r.ok) throw Error(r.status === 400 || r.status === 403 ? 'O Google recusou esta chave. Confira se copiou inteira.' : 'O serviço do Google respondeu com erro ' + r.status)
  const m = ((await r.json()).models || []).filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', ''))
  return m.filter(n => /^gemini/.test(n) && !/(tts|image|audio|live|embedding|robotics|computer|omni)/.test(n)).sort((a, b) => nota(b) - nota(a))
}
const nota = n => { const v = +(n.match(/gemini-(\d+(?:\.\d+)?)/)?.[1] || 0); return v * 10 + (/latest/.test(n) ? 3 : 0) + (/flash/.test(n) && !/lite/.test(n) ? 5 : /pro/.test(n) ? 2 : 0) - (/preview|exp/.test(n) ? 1 : 0) }

// Se a IA demora ou falha, quem lê é o leitor do aparelho. Depois de um tropeço ela descansa, para não atrasar cada página.
const PRAZO = 25000; let descanso = 0, tropecos = 0
export const descansando = () => Date.now() < descanso
export const acordarIA = () => { descanso = tropecos = 0 }
export async function analisar(canvas, ctx, sinal) {
  try { const r = await lerCena(canvas, ctx, sinal); tropecos = 0; return r } catch (e) { tropecos++; descanso = Date.now() + (e.status === 429 || tropecos > 1 ? 600000 : 60000); throw e }
}
async function lerCena(canvas, ctx, sinal) {
  const k = Math.min(1, 1600 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = canvas.width * k; c.height = canvas.height * k; c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)), { chave, modelo } = cfg(), b64 = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob) })
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), PRAZO), parar = () => corte.abort(); sinal?.addEventListener('abort', parar)
  const mandar = extra => fetch(API + 'models/' + modelo + ':generateContent', { method: 'POST', signal: corte.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: PEDIDO(ctx) }] }], generationConfig: { responseMimeType: 'application/json', ...extra } }) })
  try {
    let r = await mandar(/^gemini-[3-9]/.test(modelo) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {}); if (r.status === 400) r = await mandar({}) // modelo que não aceita pensar menos
    if (!r.ok) throw Object.assign(Error(r.status === 429 ? 'O limite da IA acabou por agora' : 'A IA respondeu com erro ' + r.status), { status: r.status })
    return normalizar(lerJson((await r.json()).candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('') || ''), ctx.emocoes)
  } catch (e) { throw corte.signal.aborted ? Error('A IA demorou demais') : e instanceof TypeError ? Error('Não consegui falar com a IA') : e } finally { clearTimeout(t); sinal?.removeEventListener('abort', parar) }
}
export function lerJson(t) { t = t.replace(/^```(?:json)?|```$/gm, '').trim(); try { return JSON.parse(t) } catch { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0) throw Error('A IA não devolveu um roteiro válido'); return JSON.parse(t.slice(a, b + 1)) } }
export function normalizar(d, emocoes) {
  const caixa = b => { if (!Array.isArray(b) || b.length !== 4 || !b.every(x => Number.isFinite(+x))) return null; const [a, l, c, r] = b.map(x => Math.min(1, Math.max(0, x / 1000))); return r > l && c > a ? [l, a, r, c] : null }
  return (Array.isArray(d) ? d : d?.falas || []).filter(f => f && typeof f.texto === 'string' && /[\p{L}\d?!]/u.test(f.texto)).slice(0, 80).map(f => ({
    quem: String(f.quem || 'Narrador').slice(0, 60), texto: f.texto.replace(/\s+/g, ' ').trim().slice(0, 2000), caixa: caixa(f.caixa) || [.1, .1, .9, .2], quadro: caixa(f.quadro) || caixa(f.caixa) || [0, 0, 1, 1],
    perfil: { genero: /^[mf]$/.test(f.genero) ? f.genero : '', idade: ['crianca', 'jovem', 'adulto', 'idoso'].includes(f.idade) ? f.idade : '', tipo: ['monstro', 'robo', 'divino', 'armadura'].includes(f.tipo) ? f.tipo : '' },
    emocao: emocoes.includes(f.emocao) ? f.emocao : 'Natural', forca: Math.min(1, Math.max(.2, +f.forca || .6)), certeza: .92, ia: true,
  }))
}

/** Pergunta livre em texto. */
export async function conversar(pedido) {
  const { chave, modelo } = cfg(), r = await fetch(API + 'models/' + modelo + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify({ contents: [{ parts: [{ text: pedido }] }], generationConfig: { temperature: .4 } }) })
  if (!r.ok) throw Error('IA ' + r.status); const t = (await r.json()).candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim(); if (!t) throw Error('IA sem resposta'); return t
}

let emUso = '' // o modelo que começou o pedido termina o pedido: as assinaturas são dele
/** Uma volta do agente: manda a conversa e as ferramentas, devolve a mensagem do modelo inteira (com as assinaturas dele).
 *  No começo de um pedido, se o modelo escolhido estiver sem limite ou fora do ar, tenta até dois outros. */
export async function agir(corpo, sinal) {
  const { modelo, modelos = [] } = cfg(), meio = corpo.contents.some(c => c.parts.some(p => p.functionCall))
  const fila = meio && emUso ? [emUso] : [modelo, ...modelos.filter(m => m !== modelo && /flash/.test(m)).slice(0, 2)]; let erro
  for (const m of fila) try { const r = await umaVolta(m, corpo, sinal); emUso = m; return r } catch (e) { erro ||= e; if (sinal?.aborted || ![404, 429, 500, 503].includes(e.status)) throw e }
  throw erro
}
async function umaVolta(modelo, corpo, sinal) {
  const tempo = AbortSignal.timeout ? sinal ? AbortSignal.any?.([sinal, AbortSignal.timeout(45000)]) || sinal : AbortSignal.timeout(45000) : sinal
  let r; try { r = await fetch(API + 'models/' + modelo + ':generateContent', { method: 'POST', signal: tempo, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg().chave }, body: JSON.stringify(corpo) }) } catch (e) { throw Error(e.name === 'TimeoutError' ? 'A IA demorou demais para responder' : 'Não consegui falar com o Google') }
  if (!r.ok) throw Object.assign(Error(r.status === 429 ? 'O limite de uso da IA acabou por agora' : r.status === 400 || r.status === 403 ? 'O Google recusou o pedido. Confira a chave em Ajustes' : r.status === 404 ? 'Este modelo saiu do ar. Escolha outro em Ajustes' : 'A IA está fora do ar (erro ' + r.status + ')'), { status: r.status })
  const m = (await r.json()).candidates?.[0]?.content; if (!m?.parts?.length) throw Error('A IA não respondeu'); return { role: 'model', parts: m.parts }
}
/** Prova de verdade: a IA precisa acionar uma ferramenta, não só aceitar a chave. */
export async function provar() {
  const m = await agir({ contents: [{ role: 'user', parts: [{ text: 'Acione a ferramenta sinal_de_vida agora.' }] }], tools: [{ functionDeclarations: [{ name: 'sinal_de_vida', description: 'Confirma que a IA consegue acionar ferramentas do app.' }] }] })
  if (!m.parts.some(p => p.functionCall?.name === 'sinal_de_vida')) throw Error('Este modelo responde, mas não executa ações. Escolha outro na lista'); return emUso
}

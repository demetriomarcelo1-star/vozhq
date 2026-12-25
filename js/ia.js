// VozHQ · Diretor com IA (opcional): um modelo multimodal lê a página inteira, reconhece os personagens e dirige a cena.
const PEDIDO = (ctx) => `Você é diretor de dublagem brasileiro. Analise esta página de quadrinhos e devolva TODAS as falas na ordem correta de leitura (quadro a quadro${ctx.manga ? ', da direita para a esquerda: é mangá' : ''}).
Transcreva fielmente o texto de cada balão e recordatório em português, corrigindo só acentos e hifenização de fim de linha. Não invente texto. Ignore créditos, número de página, marcas de scan e onomatopeias desenhadas.
Descubra quem fala pela direção do rabicho do balão, pelo figurino, pelo vocativo e pelo contexto. Use o nome mais conhecido no Brasil. Recordatórios são "Narrador". Se não souber o nome, descreva em 2 palavras (ex.: "Policial ruivo") e use sempre o mesmo.
Obra: ${ctx.titulo || 'desconhecida'}. Personagens já vistos: ${ctx.conhecidos?.join(', ') || 'nenhum'}.
Últimas falas da página anterior: ${ctx.antes || 'nenhuma'}.
Responda SOMENTE um JSON: {"falas":[{"quem":"","texto":"","caixa":[ymin,xmin,ymax,xmax],"quadro":[ymin,xmin,ymax,xmax],"genero":"m|f","idade":"crianca|jovem|adulto|idoso","tipo":"humano|monstro|robo|divino|armadura","emocao":"${ctx.emocoes.join('|')}","forca":0.0}]}
"caixa" envolve o texto e "quadro" o quadrinho, em coordenadas de 0 a 1000 relativas à página. "forca" é a intensidade dramática de 0 a 1.`

export const cfg = () => { try { return JSON.parse(localStorage.getItem('vozhq.ia') || '{}') } catch { return {} } }
export const salvarCfg = c => localStorage.setItem('vozhq.ia', JSON.stringify(c))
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

export async function analisar(canvas, ctx, sinal) {
  const k = Math.min(1, 1600 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas'); c.width = canvas.width * k; c.height = canvas.height * k; c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)), pedido = PEDIDO(ctx)
  let dados
  {
    const { chave, modelo } = cfg(), b64 = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob) })
    const r = await fetch(API + 'models/' + modelo + ':generateContent', { method: 'POST', signal: sinal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: pedido }] }], generationConfig: { responseMimeType: 'application/json', temperature: .2 } }) })
    if (!r.ok) throw Error(r.status === 429 ? 'Limite gratuito da IA atingido por agora' : 'A IA respondeu com erro ' + r.status)
    dados = lerJson((await r.json()).candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '')
  }
  return normalizar(dados, ctx.emocoes)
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

/** Uma volta do agente: manda a conversa e as ferramentas, devolve a mensagem do modelo inteira (com as assinaturas dele). */
export async function agir(corpo, sinal) {
  const { chave, modelo } = cfg(), tempo = AbortSignal.timeout ? AbortSignal.any?.([sinal, AbortSignal.timeout(45000)]) || sinal : sinal
  const r = await fetch(API + 'models/' + modelo + ':generateContent', { method: 'POST', signal: tempo, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave }, body: JSON.stringify(corpo) })
  if (!r.ok) throw Error(r.status === 429 ? 'O limite grátis da IA acabou por agora' : r.status === 400 || r.status === 403 ? 'O Google recusou o pedido. Confira a chave em Ajustes' : r.status === 404 ? 'Este modelo saiu do ar. Escolha outro em Ajustes' : 'A IA está fora do ar (erro ' + r.status + ')')
  const m = (await r.json()).candidates?.[0]?.content; if (!m?.parts?.length) throw Error('A IA não respondeu'); return { role: 'model', parts: m.parts }
}

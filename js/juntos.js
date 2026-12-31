// VozHQ · Decide quem fala olhando a página inteira de uma vez: desenho, texto e conversa votam juntos.
// Cada fala tem candidatos com pontos; falas vizinhas se influenciam; sai a probabilidade de cada nome (ida e volta pela página).
export const P = {t: 48.17, teto: 4.81, mem: 5.36, visto: 0.52, equipe: -0.64, chama: -6.41, fora: -4.08, cita: -2.47, pista: 4.98, narra: 1.74, genero: 2.82, texto: 3.5, velho: 1.49, moderno: 1.73, anon: 0.69, semrosto: 0.45, longe: -2.65, perto: 1.01, vizinho: -0.49, resposta: 0.64, chamado: 2.36, chamou: 1.03, nuvem: 1.59, segue: 2.36, regra: 1.46, cena: 0.42, par: 1.13, pensa: 1.06, limite: 0.58}
const ANTIGO = /(?<!\p{L})(?:teu|tua|teus|tuas|ti|contigo|tu|vós|vosso|vossa|serdes|dever[áa]s|ousas|mortal|mortais|maligno|príncipe do mal|asgard|(?:lembra|cala|afasta|prepara|ergue)-te|\p{L}+[áe]s-(?:me|lo)|pelas barbas|encantamento|sargaço)(?!\p{L})/iu
const GIRIA = /(?<!\p{L})(?:cara|caras|uau|maneiro|irado|legal|t[ôo]|t[áa] bom|a gente|pra|galera|turma|beleza|puxa|poxa|demais|qualé|e a[íi]|n[ée]|doutor|rapazes|macacos me mordam|e-ei|ei)(?!\p{L})/iu
const ASGARD = new Set('Thor,Odin,Loki,Balder,Lady Sif,Heimdall,Fandral,Volstagg,Hogun,Freya,Hela,Malekith,Valquíria,Namor,Hércules'.split(','))
export function decidirJuntos(falas, { candidatos, sims, esperado, generoDe, citados, terceira, longe, memoria }) {
  const fs = falas.filter(f => !f.narra); if (!fs.length) return
  const nomes = [...candidatos, '?'], K = nomes.length, un = fs.map(f => {
    const s = sims(f), base = s ? Math.max(...Object.entries(s).filter(x => x[0][0] === '~' && x[0] !== '~nada').map(x => x[1])) : 0, cit = citados(f.texto), g = f.rosto?.vazio < .35 ? f.rosto.mulher : undefined
    f.temRosto = !!s
    return nomes.map(n => {
      if (f.travado || f.certeza >= .93 && f.quem) return n === f.quem ? 0 : -30
      if (n === '?') return s ? P.anon : P.semrosto
      let p = 0; const e = esperado(n); p += e === 'v' ? P.visto : e === 't' || e === null ? P.equipe : 0
      if (s && s[n] !== undefined) p += Math.max(-P.teto, Math.min(P.teto, P.t * (s[n] - base))) // quem não está na galeria não ganha nem perde pelo desenho
      if (f.lembra?.[n]) p += P.mem * f.lembra[n]
      if (f.chama?.includes(n)) p += P.chama; if (f.fora?.has(n)) p += P.fora
      if (cit.has(n) && !f.chama?.includes(n) && !(f.pista === n)) p += terceira.has(n) && new RegExp('(?<!\\p{L})' + n + ' (?:n[ãa]o|vai|quer|odeia|esmaga|[ée] )', 'iu').test(f.texto) ? 1 : P.cita
      if (f.chama?.length && memoria.pares?.[f.chama[0]] === n) p += P.par
      if (f.tipo === 'nuvem' && memoria.pensador === n) p += P.pensa
      if (f.pista === n) p += P.pista; if (f.quem === n) p += f.pelaNarracao ? P.narra : f.visto?.nome === n ? 0 : P.regra
      const sx = generoDe(n); if (sx && g !== undefined) p -= P.genero * Math.max(0, (sx === 'f' ? .5 - g : g - .5)) * 2; if (sx && f.genero && f.genero !== sx) p -= P.texto
      if (ANTIGO.test(f.texto)) p += ASGARD.has(n) ? P.velho : 0; if (GIRIA.test(f.texto) && ASGARD.has(n)) p -= P.moderno
      return p
    })
  })
  const par = fs.slice(1).map((g, i) => {
    const f = fs[i], junto = String(f.quadro) === String(g.quadro), lg = longe(f, g), segue = junto && (/^(?:…|\.\.)/.test(g.texto) || /(?:…|,)$/.test(f.texto)) && !lg
    return (a, b) => {
      if (a === '?' || b === '?') { const x = a === '?' ? b : a, q = a === '?' ? g : f; return junto && x !== '?' && (a === '?' ? f : g).chama?.includes(x) ? P.chamado * .8 : 0 }
      let p = 0; const ig = a === b
      if (segue) p += ig ? P.segue : 0
      else if (junto) { if (ig) p += lg ? P.longe : f.foco && g.foco && !f.tipo.includes('nuvem') ? P.perto * .5 : P.vizinho; else if (/\?!?$/.test(f.texto)) p += P.resposta }
      else if (ig && !lg) p += P.cena
      if (f.tipo === 'nuvem' && g.tipo === 'nuvem' && ig && !lg) p += P.nuvem
      if (junto && f.chama?.includes(b) || junto && g.chama?.includes(a)) p += P.chamado
      else if (f.chama?.includes(b)) p += P.chamou
      return p
    }
  })
  const lse = v => { const m = Math.max(...v); return m + Math.log(v.reduce((s, x) => s + Math.exp(x - m), 0)) }, tab = par.map(p => nomes.map(a => nomes.map(b => p(a, b)))), ida = [un[0]], volta = Array(fs.length)
  for (let i = 1; i < fs.length; i++) ida.push(nomes.map((_, b) => un[i][b] + lse(nomes.map((_, a) => ida[i - 1][a] + tab[i - 1][a][b]))))
  volta[fs.length - 1] = nomes.map(() => 0); for (let i = fs.length - 2; i >= 0; i--) volta[i] = nomes.map((_, a) => lse(nomes.map((_, b) => tab[i][a][b] + un[i + 1][b] + volta[i + 1][b])))
  fs.forEach((f, i) => { const v = nomes.map((_, k) => ida[i][k] + volta[i][k]), z = lse(v), o = v.map((x, k) => [Math.exp(x - z), nomes[k]]).sort((a, b) => b[0] - a[0]); f.prob = o.slice(0, 3); if (f.travado || f.certeza >= .93 && f.quem) return; const [p, n] = o[0]; if (n !== '?' && p > P.limite) { f.quem = n; f.certeza = Math.min(.92, p) } else { f.quem = ''; f.certeza = 0; f.duvida = true } })
}

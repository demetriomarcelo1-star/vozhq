// Quem fala: narração é do narrador, personagem não vira narrador, e a resposta da IA é conferida.
const path = require('path'), fs = require('fs'); let mal = 0; const ok = (n, v, x) => { if (!v) mal++; console.log(v ? 'ok ' : 'FALHOU', n, v ? '' : JSON.stringify(x)) }
;(async () => {
  const js = [path.join(__dirname, '../web/js'), path.join(__dirname, '../js')].find(p => fs.existsSync(p + '/diretor.js')), D = await import(js + '/diretor.js')
  const narra = ['Enquanto isso, no porto, a cidade dorme tranquila…', 'Segundos depois, deixando a cidade, o gigante continua sua fuga…', 'Na costa da ilha, um indivíduo olha para o mar silencioso…', 'E então, um alçapão se abre abaixo dele!']
  const fala = ['Enquanto isso, eu cuido da porta dos fundos!', 'De repente, minha cabeça começou a doer…', 'Segundos depois você já estava caído no chão!', 'Cuidado! Ele está atrás de você!', 'Enquanto você dormia, nós vigiamos a casa inteira.', 'É ele! O monstro voltou para a cidade!']
  for (const t of narra) ok('narração: ' + t.slice(0, 34), D.ehNarracao(t)); for (const t of fala) ok('fala: ' + t.slice(0, 34), !D.ehNarracao(t))
  const q = [0, 0, 1, 1], f = (quem, texto) => ({ quem, texto, quadro: q, perfil: {} }), r = D.conferirIA([f('Hulk', narra[1]), f('Thor', 'Desista agora!'), f('Thor', 'Thor! Você nunca vencerá!'), f('Loki', 'Eu sou o Loki!')]).map(x => x.quem)
  ok('IA: narração volta ao narrador', r[0] === 'Narrador', r); ok('IA: quem se apresenta continua sendo ele', r[3] === 'Loki', r)
  const b = (i, texto, tipo, y) => ({ i, texto, tipo, conf: .98, caixa: [.1, y, .4, y + .1], texto0: [.1, y, .4, y + .1], linhas: [], quadro: [0, 0, 1, 1], noQuadro: true, sat: 2, claro: 250, tamanho: 1, tracinhos: 0 }), fs2 = [b(0, narra[0], 'balao', .05), b(1, 'Thor, cuidado com a ponte!', 'balao', .3), b(2, 'Eu já vi, amigo!', 'balao', .6)]; D.atribuir(fs2, {}, [], '', 1)
  ok('página: narrador na caixa clara', fs2[0].quem === 'Narrador', fs2.map(x => x.quem)); ok('página: quem é chamado não é quem chama', fs2[1].quem !== 'Thor', fs2.map(x => x.quem)); ok('toda fala tem dono', fs2.every(x => x.quem))
  const ros = () => ({ sim: { '~homem': .3, '~robo': .3, Thor: .22, Loki: .2 }, vazio: .01, mulher: .5, melhor: 0 }), g = [{ ...b(0, 'Conseguimos, Bitoca! Olha só!', 'balao', .1), rosto: ros() }, { ...b(1, 'Missão cumprida.', 'balao', .5), rosto: ros() }]; D.atribuir(g, { elenco: { Bitoca: { n: 2 } } }, ['Bitoca'], '', 1); ok('personagem fora da galeria mantém o nome', g[1].quem === 'Bitoca', g.map(x => x.quem))
  const c = [{ ...b(0, 'Isto fui eu que corrigi.', 'balao', .2), quem: 'Vespa', travado: true, certeza: 1 }, b(1, 'Certo!', 'balao', .5)]; D.atribuir(c, {}, [], '', 1); ok('correção do dono não muda', c[0].quem === 'Vespa', c[0].quem)
  console.log(mal ? mal + ' falhas' : 'tudo certo'); process.exit(mal ? 1 : 0)
})().catch(e => { console.log('ERRO', e.stack.slice(0, 500)); process.exit(1) })

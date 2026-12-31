// Contrato: tudo o que o app oferece hoje. Se algo sumir, a versão não sai. node contrato.cjs [--aceitar "motivo"]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), URLA = process.env.VOZHQ || 'http://localhost:8123/'
const WEB = process.env.WEB || path.join(__dirname, '..', 'web'), ARQ = path.join(__dirname, 'contrato.json')
;(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ serviceWorkers: 'block' })).newPage(), erros = []; p.on('pageerror', e => erros.push(e.message))
  await p.goto(URLA); await p.waitForFunction('window.vozhqPronto', null, { timeout: 20000 })
  const js = fs.readdirSync(path.join(WEB, 'js')).filter(f => f.endsWith('.js')), agora = await p.evaluate(async js => {
    const r = { tela: [...document.querySelectorAll('[id]')].map(e => e.id), opcoes: [...document.querySelectorAll('select option[value]')].map(e => e.parentElement.id + '=' + e.value).filter(x => !/^(fPasta|voz|narr)/i.test(x)) }
    const g = await import('./js/guia.js'); r.guia = g.GUIA.map(x => x.id); r.funcoes = []
    for (const f of js.filter(f => !/worker|voltaapk/.test(f))) for (const k of Object.keys(await import('./js/' + f))) r.funcoes.push(f + ':' + k)
    const d = await new Promise(ok => { const q = indexedDB.open('vozhq-dublagem'); q.onsuccess = () => ok(q.result) }); r.banco = [d.name + ' v' + d.version, ...d.objectStoreNames]; return r
  }, js); await b.close()
  const src = js.map(f => fs.readFileSync(path.join(WEB, 'js', f), 'utf8')); const todo = src.join('\n')
  agora.comandos = [...fs.readFileSync(path.join(WEB, 'js/agente.js'), 'utf8').matchAll(/^ {2}([a-z_]+): \[['"`]/gm)].map(m => m[1]); agora.guardados = [...todo.matchAll(/['"`](vozhq\.[a-z.]+)['"`]/gi)].map(m => m[1]); agora.android = [...todo.matchAll(/VozNativa\??\.([a-zA-Z]+)/g)].map(m => m[1]); agora.botoes = [...todo.matchAll(/el\('button', [^\n]{0,400}?\}, (?:icone\([^)]*\), )?'([^'\n]{2,60})'/g)].map(m => m[1])
  agora.arquivos = fs.readdirSync(WEB, { recursive: true }).map(String).filter(f => !/^(normas|licencas|\.git)|^(CLAUDE|README)\.md$|^\.nojekyll/.test(f) && fs.statSync(path.join(WEB, f)).isFile())
  for (const k in agora) agora[k] = [...new Set(agora[k])].sort()
  const velho = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ)) : { aceitos: [], itens: {} }, some = []; for (const k in velho.itens) for (const x of velho.itens[k]) if (!(agora[k] || []).includes(x)) some.push(k + ': ' + x)
  const i = process.argv.indexOf('--aceitar'), motivo = i > 0 && process.argv[i + 1]; if (erros.length) { console.log('FALHOU erro ao abrir:', erros.join(' | ')); process.exit(1) }
  if (some.length && !motivo) { console.log('FALHOU sumiu do app:\n  ' + some.join('\n  ')); process.exit(1) }
  if (some.length) velho.aceitos.push({ dia: new Date().toISOString().slice(0, 10), motivo, itens: some })
  if (process.argv.includes('--so-ver')) return console.log('contrato inteiro'); fs.writeFileSync(ARQ, JSON.stringify({ aceitos: velho.aceitos, itens: agora }, null, 1)); console.log('ok contrato:', Object.entries(agora).map(([k, v]) => v.length + ' ' + k).join(', '))
})().catch(e => { console.log('ERRO', e.message.slice(0, 400)); process.exit(1) })

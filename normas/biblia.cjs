// Modo Bíblia: abre pela página inicial, lista os livros e mostra um capítulo.
const { chromium } = require('playwright'), URLA = process.env.VOZHQ || 'http://localhost:8123/'; let mal = 0; const ok = (n, v, x) => { if (!v) mal++; console.log(v ? 'ok ' : 'FALHOU', n, v ? '' : JSON.stringify(x)?.slice(0, 300)) }
;(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 412, height: 820 } })).newPage(); p.on('pageerror', e => { mal++; console.log('PE', e.message) }); await p.goto(URLA); await p.waitForFunction('window.vozhqPronto')
  await p.click('.daBiblia'); await p.waitForSelector('#casaBiblia', { timeout: 60000 }); const n = await p.locator('#casaBiblia details').count(); ok('lista os livros', n > 70, n)
  await p.locator('#casaBiblia summary').nth(1).click(); await p.waitForSelector('#aberturaLivro', { timeout: 15000 }); ok('abertura do livro', (await p.locator('#aberturaLivro .textoB').innerText()).length > 100); await p.locator('#aberturaLivro .capsBiblia button').filter({ hasText: /^1$/ }).first().click(); await p.waitForFunction(() => document.querySelector('#prosa')?.innerText.length > 300, null, { timeout: 30000 }).catch(() => {})
  ok('mostra o capítulo', await p.evaluate(() => document.querySelector('#prosa')?.innerText.length > 300), await p.evaluate(() => document.querySelector('#prosa')?.innerText.slice(0, 100))); ok('narrador só', await p.evaluate(() => VozHQ.L.depurar().falas.length > 0 && new Set(VozHQ.L.depurar().falas.map(f => f.quem)).size === 1))
  await b.close(); console.log(mal ? mal + ' falhas' : 'tudo certo'); process.exit(mal ? 1 : 0)
})().catch(e => { console.log('ERRO', e.message.slice(0, 400)); process.exit(1) })

// Instala no navegador, desliga o servidor e joga sem rede; depois confere a chegada de versão nova. Uso: node testes/aplicativo.cjs [pasta de imagens]
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert')
const ate = async (p, f) => { for (let i = 0; i < 80; i++) { try { if (await p.evaluate(f)) return } catch { /* recarregando */ } await new Promise(x => setTimeout(x, 100)) } throw new Error('não aconteceu: ' + f) }
const dir = process.argv[2], raiz = path.join(__dirname, '../jogo'), T = { js: 'text/javascript', html: 'text/html', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' }
let extra = '', pedidos = 0
const srv = http.createServer((q, r) => { pedidos++; let u = new URL(q.url, 'http://x').pathname.replace(/^\/jogo/, '')
  if (u === '/online.html') { r.writeHead(307, { location: '/jogo/online' }); return r.end() } // como a Cloudflare faz
  if (u === '/online') u = '/online.html'
  const f = path.join(raiz, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end() }
  let c = fs.readFileSync(f); if (u === '/sw.js' && extra) c = Buffer.from(c.toString().replace(/const VERSAO = '/, "const VERSAO = '" + extra))
  r.writeHead(200, { 'content-type': T[f.split('.').pop()] ?? 'text/plain' }); r.end(c) })
srv.listen(0, async () => {
  const url = `http://localhost:${srv.address().port}/jogo/`, b = await chromium.launch(), c = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined }), p = await c.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.setDefaultTimeout(8000)
  try {
    await p.goto(url); await p.getByRole('button', { name: 'Instalar no celular' }).click(); await p.getByText('já está guardado neste aparelho').waitFor(); if (dir) await p.screenshot({ path: dir + '/instalar.png' })
    const cdp = await c.newCDPSession(p), m = await cdp.send('Page.getAppManifest'); assert.equal(m.errors.length, 0); const i = await cdp.send('Page.getInstallabilityErrors'); assert.deepEqual(i.installabilityErrors, [])
    await new Promise(f => { srv.close(f); srv.closeAllConnections() }); const antes = pedidos
    await p.goto(url); await p.evaluate(() => document.fonts.ready); assert.ok(await p.evaluate(() => document.fonts.check("20px 'Manufacturing Consent'") && document.fonts.check("20px 'IM Fell DW Pica'")))
    await p.getByRole('button', { name: 'Conhecer os personagens' }).click(); await p.waitForFunction(() => { const l = [...document.querySelectorAll('.carta img')]; return l.length === 61 && l.every(x => x.complete && x.naturalWidth === 780) }); await p.getByRole('button', { name: 'Voltar' }).last().click()
    await p.getByRole('button', { name: 'Reunir a vila' }).click(); for (const x of ['Ana', 'Beto', 'Caio', 'Duda']) { await p.fill('#nome', x); await p.keyboard.press('Enter') }
    await p.getByRole('button', { name: 'Sortear os papéis' }).click(); await p.getByRole('button', { name: /estou só/ }).click(); await p.getByText('esta é a sua sorte').waitFor(); await p.reload(); await p.getByText('Passe o celular para').waitFor()
    await p.goto(url + 'online'); await p.getByText('Seu nome').waitFor(); assert.equal(pedidos, antes)
    // versão nova: não interrompe a partida; entra quando a tela inicial abre
    extra = 'nova-'; await new Promise(f => srv.listen(+new URL(url).port, f)); await p.goto(url); await p.getByText('Passe o celular para').waitFor(); await ate(p, async () => !!(await navigator.serviceWorker.getRegistration()).waiting)
    assert.ok((await p.evaluate(() => caches.keys())).length === 2); await p.getByRole('button', { name: 'Menu' }).click(); await p.getByRole('button', { name: 'Abandonar e mudar a mesa' }).click(); await p.getByRole('button', { name: 'Abandonar', exact: true }).click(); await p.getByRole('button', { name: /Início/ }).click(); await p.reload()
    await ate(p, async () => { const k = await caches.keys(); return k.length === 1 && k[0].includes('nova-') }); await p.getByRole('button', { name: 'Montar a mesa' }).waitFor()
    assert.deepEqual(erros, []); console.log('aplicativo ok: instalável, joga sem rede, atualiza')
  } catch (e) { console.error('FALHOU', e.message, erros); process.exitCode = 1 } finally { await b.close(); srv.close() }
})

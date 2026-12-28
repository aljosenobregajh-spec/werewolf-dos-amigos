// Partidas completas no servidor local, um navegador por pessoa. Uso: node testes/online.cjs [pessoas] [segundos] [pasta de imagens]
const { chromium, devices } = require('playwright'), { spawn } = require('child_process'), assert = require('assert')
const n = +(process.argv[2] ?? 6), limite = +(process.argv[3] ?? 45) * 1000, dir = process.argv[4], porta = 8790 + n
const espere = ms => new Promise(f => setTimeout(f, ms))
;(async () => {
  const srv = spawn('npx', ['wrangler', 'dev', '--port', porta, '--inspector-port', porta + 1000, '--persist-to', `/tmp/lobisomem-teste-${porta}`], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, detached: true })
  let log = ''; srv.stdout.on('data', x => { log += x }); srv.stderr.on('data', x => { log += x })
  const url = `http://localhost:${porta}/`, erros = new Set()
  const b = await chromium.launch(); let fim
  try {
    for (let i = 0; ; i++) { try { if ((await fetch(url + 'api/vivo')).ok) break } catch { /* subindo */ } assert(i < 60, 'servidor não subiu ' + log); await espere(400) }
    const N = ['Ana', 'Beto', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil', 'Helo', 'Igor', 'Jana', 'Kaique', 'Lara'].slice(0, n), P = []
    const nova = async () => { const c = await b.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined }), p = await c.newPage(); p.on('pageerror', e => erros.add(e.message)); p.setDefaultTimeout(5000); return p }
    const txt = p => p.locator('main').innerText(), botao = (p, nome) => p.getByRole('button', { name: nome }).first(), foto = (p, nome) => dir && p.screenshot({ path: `${dir}/on-${nome}.png` })
    P.push(await nova()); await P[0].goto(url); await botao(P[0], /Jogar online/).click(); await P[0].fill('#nome', N[0]); await foto(P[0], 'entrada'); await botao(P[0], 'Abrir uma sala').click()
    await P[0].getByText('Na sala (1)').waitFor(); const convite = P[0].url(); assert.match(convite, /\?sala=[A-Z]{5}$/)
    for (let i = 1; i < n; i++) P.push(await nova())
    await Promise.all(P.slice(1).map(async (p, i) => { await p.goto(convite); await p.fill('#nome', i === 0 ? 'ana' : N[i + 1]); await botao(p, 'Entrar na sala').click() }))
    await P[1].getByText(/Já existe ana/).waitFor(); await P[1].fill('#nome', N[1]); await botao(P[1], 'Entrar na sala').click()
    await P[0].getByText(`Na sala (${n})`).waitFor(); await foto(P[0], 'sala')
    assert.equal(await botao(P[1], 'Começar a partida').count(), 0)
    await botao(P[0], 'Regras').click(); await botao(P[0], '30 s').click(); await P[1].getByRole('button', { name: 'Regras' }).click(); await P[1].getByText('Noite: 30 segundos').waitFor()
    await botao(P[0], 'Papéis').click(); await botao(P[0], 'Mesa surpresa').click(); await foto(P[0], 'papeis')
    await botao(P[2], 'Conversa').click(); await P[2].fill('#fala', '<b>oi</b>'); await P[2].keyboard.press('Enter'); await botao(P[0], /Conversa \(1\)/).click(); await P[0].getByText('<b>oi</b>').waitFor()
    // quem digita não perde o texto quando chega novidade
    await P[2].fill('#fala', 'meio da fra'); await P[0].fill('#fala', 'tudo certo?'); await P[0].keyboard.press('Enter'); await P[2].getByText('tudo certo?').waitFor(); assert.equal(await P[2].inputValue('#fala'), 'meio da fra'); assert.equal(await P[2].evaluate(() => document.activeElement.id), 'fala'); await P[2].fill('#fala', ''); await botao(P[2], '‹ Sala').click()
    // quem conduz cai: outro assume; volta e retoma
    await P[0].goto('about:blank'); const assumiu = await Promise.any(P.slice(1).map(async p => { await botao(p, 'Começar a partida').waitFor(); return p })); await P[0].goto(convite); await P[0].getByText(`Na sala (${n})`).waitFor(); await botao(assumiu, 'Começar a partida').waitFor({ state: 'detached' })
    await botao(P[0], 'Começar a partida').click(); await Promise.all(P.map(p => p.getByText('esta é a sua sorte').waitFor())); await foto(P[1], 'papel')
    const intruso = await nova(); await intruso.goto(convite); await intruso.fill('#nome', 'Tarde'); await botao(intruso, 'Entrar na sala').click(); await intruso.getByText('Você entra na próxima').waitFor()
    fim = Date.now() + limite; let jogos = 0, recargas = 0, falas = 0; const vistos = new Set(), fins = {}, rnd = k => Math.floor(Math.random() * k)
    const vez = async (p, i) => {
      while (Date.now() < fim) {
        try {
          const t = await txt(p), titulo = (await p.locator('h1').allInnerTexts()).join(' / ')
          const ruim = t.match(/.*(\[object|undefined|NaN|\bnull\b|Algo deu errado).*/); if (ruim) erros.add(ruim[0])
          if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) erros.add('estoura: ' + titulo)
          const cena = /Quem vai à forca/.test(t) ? 'votacao' : / noite$/.test(titulo) ? 'noite' : / dia$/.test(titulo) && /já dá para votar|Vivos/.test(t) ? 'dia' : /Segundo turno/.test(titulo) ? 'segundo' : /venceu|venceram/i.test(titulo) ? 'fim' : /A vila decidiu/.test(t) ? 'sentenca' : ''
          if (cena && dir && !vistos.has(cena) && (cena !== 'noite' || await p.locator('.acao').count())) { vistos.add(cena); await foto(p, cena) }
          if (cena) vistos.add(cena)
          if (cena === 'fim') { if (i === 0) { await espere(900); fins[titulo] = (fins[titulo] ?? 0) + 1; jogos++; if (Date.now() < fim - 9000) await botao(p, /Jogar de novo/).click({ timeout: 1500 }); else fim = 0 } else await espere(400); continue }
          if (rnd(60) === 0) { recargas++; await p.reload(); await p.locator('.barra').waitFor(); continue }
          if (rnd(25) === 0) { await botao(p, /^Conversa/).click(); if (await p.locator('#fala').isVisible()) { await p.fill('#fala', 'Fala ' + ++falas); await p.keyboard.press('Enter') } if (!vistos.has('conversa')) { vistos.add('conversa'); await foto(p, 'conversa') } await botao(p, /^(‹|Jogo)/).click(); continue }
          const bs = p.locator('.corpo button.b:not([disabled])'), tx = await bs.allInnerTexts(), l = p.locator('button.linha[aria-pressed=false]'), k = await l.count()
          const conf = tx.findIndex(x => /^(Pronto|Já vi|Por mim|Continuar|Já ouvi)/.test(x)), uteis = tx.map((x, j) => j).filter(j => j !== conf && !/Conversar com|Mudar de ideia|Desfazer|Não voto/.test(tx[j]))
          if (/Mudar de ideia/.test(t) || /Seu voto:/.test(t)) { await espere(150); continue }
          if (uteis.length && rnd(4)) await bs.nth(uteis[rnd(uteis.length)]).click({ timeout: 700 })
          else if (k && rnd(3)) await l.nth(rnd(k)).click({ timeout: 700 })
          else if (conf >= 0) await bs.nth(conf).click({ timeout: 700 })
          else await espere(100)
        } catch (e) { if (!/Timeout|detached|Execution context|not attached/i.test(e.message)) erros.add(e.message.slice(0, 200)) }
      }
    }
    await Promise.all(P.map(vez))
    const falha = log.split('\n').find(x => /Exception|Error:/.test(x) && !/Request was cancelled|node:internal|undici/.test(x)); if (falha) erros.add('servidor: ' + falha) // o cancelado é do wrangler sem internet
    console.log({ n, jogos, recargas, falas, fins, cenas: [...vistos].sort().join(' '), erros: [...erros] }); process.exitCode = erros.size || !jogos ? 1 : 0
  } finally { await b.close(); try { process.kill(-srv.pid) } catch { /* já saiu */ } }
})().catch(e => { console.error('FALHOU', e.message); process.exitCode = 1 })

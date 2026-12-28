// Guarda o jogo inteiro no aparelho, para abrir sem internet. As duas linhas abaixo são escritas por `npm run app`.
const VERSAO = '22f9a1ac5a44'
const ARQUIVOS = ["app.js","arte/aldeao.png","arte/amaldicoado.png","arte/anciao.png","arte/aprendiz.png","arte/assassino.png","arte/atirador.png","arte/bandido.png","arte/bobo.png","arte/bocaGrande.png","arte/bode.png","arte/bomba.png","arte/bruxa.png","arte/cacador.png","arte/cacadorFeras.png","arte/canibal.png","arte/caoLobo.png","arte/capa.png","arte/carcereiro.png","arte/corruptor.png","arte/corvo.png","arte/crianca.png","arte/cupido.png","arte/damaVermelha.png","arte/defensor.png","arte/detetive.png","arte/doente.png","arte/domador.png","arte/durao.png","arte/feiticeira.png","arte/filhote.png","arte/flautista.png","arte/guardaCostas.png","arte/idiota.png","arte/incendiario.png","arte/lacaio.png","arte/ladrao.png","arte/licano.png","arte/lobo.png","arte/loboAlfa.png","arte/loboBerserk.png","arte/loboBranco.png","arte/loboGuardiao.png","arte/loboJunior.png","arte/loboPesadelo.png","arte/loboSombras.png","arte/loboVidente.png","arte/loboXama.png","arte/macom.png","arte/medico.png","arte/medium.png","arte/menina.png","arte/padre.png","arte/pistoleiro.png","arte/prefeito.png","arte/principe.png","arte/raposa.png","arte/recompensas.png","arte/seita.png","arte/valentao.png","arte/vidente.png","arte/videnteAura.png","arte/vila.png","arte/zumbi.png","comum.js","estilo.css","fontes/consent.woff2","fontes/fell-italica.woff2","fontes/fell.woff2","icones/favicon.png","icones/icone-192.png","icones/icone-512.png","icones/icone-apple.png","./","instalar.js","manifest.webmanifest","motor.js","online.html","online.js","papeis.js","regras.js","textos.js"]
const CAIXA = 'lobisomem-' + VERSAO

/** Sem a marca de redirecionamento: o navegador recusa abrir uma página guardada que tenha essa marca. */
const limpa = async r => r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r
self.addEventListener('install', ev => ev.waitUntil((async () => {
  const caixa = await caches.open(CAIXA)
  await Promise.all(ARQUIVOS.map(async x => {
    const r = await fetch(x, { cache: 'no-cache' })
    if (!r.ok) throw new Error(`${x}: ${r.status}`) // tudo ou nada: nunca fica pela metade
    await caixa.put(x, await limpa(r))
  }))
})()))
self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('lobisomem-') && k !== CAIXA) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('message', ev => { if (ev.data === 'trocar') self.skipWaiting() })
self.addEventListener('fetch', ev => {
  const url = new URL(ev.request.url), base = new URL('./', self.location)
  if (ev.request.method !== 'GET' || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return
  let x = url.pathname.slice(base.pathname.length)
  if (x.startsWith('api/')) return // a partida online sempre vai ao servidor
  if (x === '' || x === 'index.html') x = './'
  if (x === 'online') x = 'online.html'
  if (!ARQUIVOS.includes(x)) return
  ev.respondWith(caches.open(CAIXA).then(c => c.match(x)).then(r => r ?? fetch(ev.request)))
})

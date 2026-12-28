// Instalar como aplicativo, jogar sem internet e receber versões novas sem interromper uma partida.
import { h, b, p } from './comum.js'

export const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
export const app = { pronto: false, pedir: null }
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** `livre()`: diz se dá para recarregar agora (ninguém está jogando). `mudou()`: redesenha. */
export async function prepararApp({ livre, mudou }) {
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); app.pedir = ev; mudou() })
  addEventListener('appinstalled', () => { app.pedir = null; mudou() })
  if (!('serviceWorker' in navigator)) return
  try {
    const tinha = !!navigator.serviceWorker.controller
    let trocou = false
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !trocou && livre()) { trocou = true; location.reload() } })
    const reg = await navigator.serviceWorker.register('sw.js')
    const trocar = () => { if (reg.waiting && tinha && livre()) reg.waiting.postMessage('trocar') }
    trocar()
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', trocar))
    await navigator.serviceWorker.ready
    app.pronto = true
    navigator.storage?.persist?.().catch(() => {}) // pede para o celular não apagar o jogo guardado
    mudou()
  } catch { /* sem aplicativo: o jogo segue pelo navegador */ }
}

export function telaInstalar(voltar) {
  const passos = iphone
    ? ['Abra este endereço no Safari.', 'Toque em Compartilhar, o quadrado com a seta para cima. Se não aparecer, toque antes nos três pontos.', 'Role a lista e toque em Adicionar à Tela de Início.', 'Deixe ligada a opção Abrir como App da Web e toque em Adicionar.', 'Abra o Lobisomem uma vez pelo ícone novo, ainda com internet.']
    : ['Abra este endereço no Chrome.', 'Toque nos três pontos, no canto de cima.', 'Toque em Adicionar à tela inicial ou em Instalar app, e confirme.', 'Abra o Lobisomem uma vez pelo ícone novo, ainda com internet.']
  return [h('div.faixa', {}, h('h1', {}, 'Instalar')), h('div.corpo', {}, h('img.logo', { src: 'icones/icone-192.png', alt: 'Logo do Lobisomem' }),
    p('O jogo vira um aplicativo na sua tela inicial. Com um celular só, funciona sem internet e sem limite de partidas.'),
    app.pedir ? b('Instalar agora', async () => { const x = app.pedir; app.pedir = null; await x.prompt(); voltar() }, 'sangue') : h('ol.passos', {}, passos.map(t => h('li', {}, t))),
    p(app.pronto ? 'O jogo já está guardado neste aparelho: abre mesmo sem internet.' : 'Guardando o jogo neste aparelho…', 'aviso'),
    h('div.fim', {}, b('Voltar', voltar, 'cheio')))]
}

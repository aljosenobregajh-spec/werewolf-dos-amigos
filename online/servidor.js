// Servidor da versão online (Cloudflare Workers + um Durable Object por sala, plano gratuito).
// Os arquivos do jogo são servidos direto da pasta `jogo`; aqui só chega o que não é arquivo.
import { DurableObject } from 'cloudflare:workers'
import { criarSala, entrar, mensagem, conferir, ver, pessoa, Erro } from './sala.js'

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ' // sem I e O, que se confundem com 1 e 0
const VALIDADE = 6 * 3600e3 // sala parada por 6 horas é apagada
const MAX_LIGACOES = 60
const SILENCIO = 70e3 // sem sinal por esse tempo: a pessoa caiu, mesmo que a ligação ainda pareça aberta
const sortear = n => { const l = []; while (l.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < 240 && l.length < n) l.push(LETRAS[x % 24]); return l.join('') }
const json = (x, status = 200) => Response.json(x, { status, headers: { 'cache-control': 'no-store' } })

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origem = req.headers.get('origin')
    if (!url.pathname.startsWith('/api/')) return new Response('Página não encontrada.', { status: 404 })
    if (origem && new URL(origem).host !== url.host) return json({ erro: 'Origem não permitida.' }, 403)
    if (url.pathname === '/api/vivo') return json({ ok: true })
    if (url.pathname === '/api/sala' && req.method === 'POST') {
      for (let i = 0; i < 5; i++) {
        const codigo = sortear(5)
        if (await env.SALA.get(env.SALA.idFromName(codigo)).criar(codigo)) return json({ codigo })
      }
      return json({ erro: 'Não consegui abrir a sala. Tente de novo.' }, 503)
    }
    const m = url.pathname.match(/^\/api\/sala\/([A-Z]{5})$/)
    if (m && req.headers.get('upgrade') === 'websocket') return env.SALA.get(env.SALA.idFromName(m[1])).fetch(req)
    return json({ erro: 'Pedido desconhecido.' }, 404)
  },
}

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')) // não acorda a sala
    ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get('sala') ?? null })
  }
  async criar(codigo) {
    if (this.s) return false
    this.s = criarSala(codigo)
    await this.guardar()
    return true
  }
  async fetch() {
    const [cliente, servidor] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(servidor)
    if (!this.s) { servidor.send(JSON.stringify({ t: 'fim', erro: 'Essa sala não existe ou já foi encerrada.' })); servidor.close(4004, 'sem sala') }
    else if (this.ctx.getWebSockets().length > MAX_LIGACOES) { servidor.send(JSON.stringify({ t: 'fim', erro: 'Sala cheia.' })); servidor.close(4008, 'cheia') }
    return new Response(null, { status: 101, webSocket: cliente })
  }
  /** Quem está com a página aberta. `menos`: ligação que está fechando. */
  ligados(menos) {
    const l = new Set()
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === menos || ws.readyState !== WebSocket.OPEN) continue
      const { token, desde = 0 } = ws.deserializeAttachment() ?? {}, x = pessoa(this.s, token)
      const sinal = Math.max(desde, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) ?? 0))
      if (x && Date.now() - sinal < SILENCIO) l.add(x.pid)
    }
    return l
  }
  async webSocketMessage(ws, texto) {
    if (!this.s) return ws.close(4004, 'sem sala')
    let m
    try {
      if (typeof texto !== 'string' || texto.length > 4000) throw new Erro('Mensagem grande demais.')
      try { m = JSON.parse(texto) } catch { throw new Erro('Mensagem inválida.') }
      const agora = Date.now()
      if (m?.t === 'entrar') {
        entrar(this.s, m)
        ws.serializeAttachment({ token: m.token, desde: agora })
        conferir(this.s, agora)
      } else mensagem(this.s, ws.deserializeAttachment()?.token, m, { agora, semente: crypto.getRandomValues(new Uint32Array(1))[0], ligados: this.ligados() })
    } catch (e) {
      if (!(e instanceof Erro)) { console.error(e); return ws.send(JSON.stringify({ t: 'erro', erro: 'Algo deu errado no servidor.' })) }
      ws.send(JSON.stringify({ t: 'erro', erro: e.message, de: m?.t }))
    }
    await this.guardar()
    this.contar()
  }
  async webSocketClose(ws) { if (this.s) this.contar(ws) }
  async webSocketError(ws) { if (this.s) this.contar(ws) }
  /** Manda a cada um a sua própria visão. */
  contar(menos) {
    const agora = Date.now(), ligados = this.ligados(menos)
    for (const ws of this.ctx.getWebSockets()) {
      const token = ws.deserializeAttachment()?.token
      if (!token || ws === menos || ws.readyState !== WebSocket.OPEN) continue
      const r = ver(this.s, token, { agora, ligados })
      if (r) ws.send(JSON.stringify({ t: 'visao', r }))
      else { ws.send(JSON.stringify({ t: 'fim', erro: 'Você saiu da sala.' })); ws.close(4001, 'saiu') }
    }
  }
  async guardar() {
    const validade = Date.now() + VALIDADE
    this.ctx.storage.put('sala', this.s)
    // o despertador só é trocado quando faz diferença: cada troca conta no limite diário
    const alvo = this.s.prazo ?? validade
    if (this.s.prazo ? this.alarme !== alvo : !(this.alarme > validade - 1800e3 && this.alarme <= validade)) { this.alarme = alvo; await this.ctx.storage.setAlarm(alvo) }
  }
  async alarm() {
    this.alarme = null
    if (!this.s) return
    if (this.s.prazo) {
      if (conferir(this.s, Date.now())) this.contar()
      return this.guardar()
    }
    if (this.ctx.getWebSockets().length) return this.guardar()
    this.s = null
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }
}

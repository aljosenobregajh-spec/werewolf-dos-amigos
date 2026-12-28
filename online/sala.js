// Sala online: quem está, em que etapa, quanto tempo falta e quem pode ler o quê.
// Sem rede e sem relógio próprio: `agora` vem de fora. O estado completo nunca sai daqui; só o que `ver` devolve.
import { PAPEIS, MIN_JOGADORES, MAX_JOGADORES, criarPartida, aplicar, visao, vivos, podeVotar, bloqueado, ehMatilha, mesaPadrao, problemasDaMesa } from '../jogo/motor.js'
import { comRegras } from '../jogo/regras.js'

export const TEMPOS = { noite: [30, 45, 60, 90, 120], voto: [30, 45, 60, 90] }
const LEITURA = 60, SENTENCA = 20, DEFESA = 45, MAX_CONVERSA = 200, MAX_TEXTO = 280
export class Erro extends Error {}
const exigir = (ok, texto) => { if (!ok) throw new Erro(texto) }
const s2 = x => x * 1000

export function criarSala(codigo) {
  return { codigo, pessoas: [], proximo: 1, dono: null, papeis: [], livre: false, minutos: 5, noite: 60, voto: 60, regras: comRegras(),
    etapa: 'sala', jogo: null, assentos: [], prontos: [], prazo: null, pausa: null, conversa: [], seq: 0, partida: 0 }
}
const limpar = (x, max) => String(x ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim()
export const pessoa = (s, token) => s.pessoas.find(x => x.token === token && !x.saiu)
const emJogo = s => s.etapa !== 'sala' && s.etapa !== 'fim'
const assento = (s, pid) => s.assentos.indexOf(pid)
const mesa = s => s.pessoas.filter(x => !x.saiu)
const papeisDaMesa = s => s.livre ? s.papeis : mesa(s).length >= MIN_JOGADORES ? mesaPadrao(mesa(s).length) : []
/** Se o dono caiu, quem está há mais tempo na sala conduz até ele voltar. */
export function conduz(s, ligados) {
  const l = mesa(s)
  if (l.some(x => x.pid === s.dono && ligados.has(x.pid))) return s.dono
  return l.find(x => ligados.has(x.pid))?.pid ?? s.dono
}

export function entrar(s, { nome, token }) {
  exigir(typeof token === 'string' && /^[\w-]{16,64}$/.test(token), 'Identificação inválida.')
  const ja = pessoa(s, token)
  if (ja) return ja
  nome = limpar(nome, 14)
  exigir(nome, 'Escreva seu nome.')
  exigir(!mesa(s).some(x => x.nome.toLowerCase() === nome.toLowerCase()), `Já existe ${nome} na sala. Use um apelido.`)
  exigir(mesa(s).length < MAX_JOGADORES, `A sala já tem ${MAX_JOGADORES} pessoas.`)
  const x = { pid: s.proximo++, nome, token }
  s.pessoas.push(x)
  s.dono ??= x.pid
  return x
}

// ---------- etapas ----------
function ir(s, etapa, segundos, agora) {
  s.etapa = etapa; s.prontos = []; s.pausa = null
  s.prazo = segundos ? agora + s2(segundos) : null
}
const avancar = s => { s.jogo = aplicar(s.jogo, { tipo: 'avancar' }) }
const eleitores = s => vivos(s.jogo).filter(j => podeVotar(s.jogo, j)).map(j => j.id)
const saiu = (s, id) => !!s.pessoas.find(x => x.pid === s.assentos[id])?.saiu
/** De quem se espera uma resposta nesta etapa (ids no jogo). */
function esperados(s) {
  const l = s.etapa === 'papeis' ? s.jogo.jogadores.map(j => j.id) : s.etapa === 'votacao' ? eleitores(s) : vivos(s.jogo).map(j => j.id)
  return l.filter(id => !saiu(s, id))
}
function abrirDia(s, agora) { if (s.jogo.fase === 'fim') ir(s, 'fim', 0, agora); else ir(s, 'discussao', s.minutos * 60, agora) }
function apurar(s, agora) {
  avancar(s)
  if (s.jogo.fase === 'votacao') ir(s, 'segundo', DEFESA, agora); else ir(s, 'sentenca', SENTENCA, agora)
}
function seguinte(s, agora) {
  switch (s.etapa) {
    case 'papeis': return ir(s, 'noite', s.noite, agora)
    case 'noite': avancar(s); return abrirDia(s, agora)
    case 'discussao': avancar(s) // e abre a votação, se alguém puder votar
    case 'segundo': return eleitores(s).length ? ir(s, 'votacao', s.voto, agora) : apurar(s, agora)
    case 'votacao': return apurar(s, agora)
    case 'sentenca': return s.jogo.fase === 'fim' ? ir(s, 'fim', 0, agora) : ir(s, 'noite', s.noite, agora)
  }
}
/** Avança se o tempo acabou ou se todos já responderam. Devolve se mudou algo. */
export function conferir(s, agora) {
  let mudou = false
  for (let i = 0; i < 4 && emJogo(s); i++) {
    const l = esperados(s), feitos = l.filter(id => s.prontos.includes(id)).length
    const basta = s.etapa === 'discussao' ? feitos * 2 > l.length : feitos >= l.length // na conversa, a maioria encerra
    if (!basta && !(s.prazo && agora >= s.prazo)) break
    // todos foram embora: a partida não anda sozinha
    if (!l.length && s.assentos.every((_, id) => saiu(s, id))) { ir(s, 'sala', 0, agora); s.jogo = null; return true }
    seguinte(s, agora); mudou = true
  }
  return mudou
}

// ---------- conversa ----------
/** Canal em que a pessoa escreve agora, ou null. */
function canal(s, pid) {
  if (!emJogo(s)) return 'sala'
  const id = assento(s, pid), j = s.jogo.jogadores[id]
  if (!j) return null
  if (!j.vivo) return 'mortos'
  if (s.etapa === 'noite') {
    if (bloqueado(s.jogo, j)) return null
    if (ehMatilha(j.papel)) return 'lobos'
    return j.papel === 'medium' && !s.jogo.vilaSemPoder ? 'mortos' : null
  }
  if (s.etapa === 'discussao' || s.etapa === 'segundo') return j.corrompido === s.jogo.dia ? null : 'vila'
  return null
}
function ouvintes(s, c) {
  if (c === 'sala' || c === 'vila') return null // todos
  const medium = j => s.etapa === 'noite' && j.vivo && j.papel === 'medium' && !s.jogo.vilaSemPoder && !bloqueado(s.jogo, j)
  return s.jogo.jogadores.filter(j => c === 'lobos' ? j.vivo && ehMatilha(j.papel) : !j.vivo || medium(j)).map(j => s.assentos[j.id])
}
function escrever(s, x, texto, agora) {
  const c = canal(s, x.pid)
  exigir(c, 'Agora você não pode falar.')
  texto = limpar(texto, MAX_TEXTO)
  exigir(texto, 'Mensagem vazia.')
  exigir(agora - (x.falou ?? 0) >= 500, 'Calma: uma mensagem de cada vez.')
  x.falou = agora
  const doMedium = c === 'mortos' && s.jogo.jogadores[assento(s, x.pid)].vivo
  s.conversa.push({ n: ++s.seq, canal: c, dia: s.jogo?.dia ?? 0, de: x.pid, nome: doMedium ? 'Médium' : x.nome, doMedium, texto, para: ouvintes(s, c) })
  if (s.conversa.length > MAX_CONVERSA) s.conversa.splice(0, s.conversa.length - MAX_CONVERSA)
}

// ---------- mensagens ----------
const DO_DONO = {
  papeis(s, m) {
    if (m.papeis === null) { s.livre = false; s.papeis = []; return }
    exigir(Array.isArray(m.papeis) && m.papeis.length <= mesa(s).length && m.papeis.every(x => typeof x === 'string' && Object.hasOwn(PAPEIS, x)), 'Personagens inválidos.')
    s.papeis = [...m.papeis]; s.livre = true
  },
  config(s, m) {
    if (m.regras) s.regras = comRegras({ ...s.regras, ...m.regras })
    if (Number.isInteger(m.minutos) && m.minutos >= 0 && m.minutos <= 15) s.minutos = m.minutos
    if (TEMPOS.noite.includes(m.noite)) s.noite = m.noite
    if (TEMPOS.voto.includes(m.voto)) s.voto = m.voto
  },
  subir(s, m) {
    const l = mesa(s), k = l.findIndex(x => x.pid === m.pid)
    if (k > 0) { [l[k - 1], l[k]] = [l[k], l[k - 1]]; s.pessoas = l }
  },
  comecar(s, m, agora, semente) {
    const l = mesa(s), papeis = papeisDaMesa(s)
    exigir(l.length >= MIN_JOGADORES, `Faltam pessoas: são pelo menos ${MIN_JOGADORES}.`)
    exigir(papeis.length === l.length, 'A quantidade de personagens não bate com a de pessoas.')
    const erros = problemasDaMesa(papeis)
    exigir(!erros.length, erros.join(' '))
    s.pessoas = l; s.assentos = l.map(x => x.pid); s.conversa = []; s.partida++
    s.jogo = criarPartida({ nomes: l.map(x => x.nome), papeis, semente, verNaHora: true, regras: s.regras })
    ir(s, 'papeis', LEITURA, agora)
  },
}
const DONO_EM_JOGO = {
  pausar(s, m, agora) { exigir(s.etapa === 'discussao' && s.prazo, 'Não há relógio para pausar.'); s.pausa = s.prazo - agora; s.prazo = null },
  seguir(s, m, agora) { exigir(s.pausa, 'O relógio não está pausado.'); s.prazo = agora + s.pausa; s.pausa = null },
  maisTempo(s) { exigir(s.prazo || s.pausa, 'Esta etapa não tem relógio.'); if (s.pausa) s.pausa += s2(60); else s.prazo += s2(60) },
  pular(s, m, agora) { seguinte(s, agora) },
  encerrar(s, m, agora) { s.jogo = null; ir(s, 'sala', 0, agora) },
}

/** Aplica o que uma pessoa mandou. Lança `Erro` com o motivo, sem mudar o que importa. */
export function mensagem(s, token, m, { agora, semente, ligados }) {
  const x = pessoa(s, token)
  exigir(x, 'Entre na sala primeiro.')
  exigir(m && typeof m === 'object' && typeof m.t === 'string', 'Mensagem inválida.')
  conferir(s, agora)
  const manda = conduz(s, ligados) === x.pid, id = emJogo(s) ? assento(s, x.pid) : -1
  if (m.t === 'ver') return // só quer a situação atual
  if (m.t === 'falar') return escrever(s, x, m.texto, agora)
  if (m.t === 'sair' || m.t === 'remover') {
    const alvo = m.t === 'sair' ? x : mesa(s).find(y => y.pid === m.pid)
    exigir(m.t === 'sair' || (manda && alvo && alvo !== x), 'Só quem conduz a sala pode remover alguém.')
    if (emJogo(s)) alvo.saiu = true; else s.pessoas = s.pessoas.filter(y => y !== alvo)
    if (s.dono === alvo.pid) s.dono = mesa(s)[0]?.pid ?? null
    conferir(s, agora)
    return
  }
  if (Object.hasOwn(DO_DONO, m.t)) {
    exigir(manda, 'Só quem conduz a sala pode mudar isso.')
    exigir(!emJogo(s), 'A partida já começou.')
    if (s.etapa === 'fim' && m.t !== 'comecar') ir(s, 'sala', 0, agora)
    DO_DONO[m.t](s, m, agora, semente)
    return
  }
  if (m.t === 'sala') { exigir(manda && s.etapa === 'fim', 'Só quem conduz a sala pode voltar.'); s.jogo = null; return ir(s, 'sala', 0, agora) }
  exigir(emJogo(s), 'Não há partida agora.')
  if (Object.hasOwn(DONO_EM_JOGO, m.t)) { exigir(manda, 'Só quem conduz a sala pode fazer isso.'); DONO_EM_JOGO[m.t](s, m, agora); conferir(s, agora); return }

  exigir(id >= 0, 'Você entra na próxima partida.')
  // a etapa mudou enquanto a pessoa tocava na tela: a escolha antiga não vale para a nova
  exigir(m.e === undefined || m.e === chave(s), 'Essa etapa já passou.')
  if (m.t === 'pronto') {
    exigir(esperados(s).includes(id), 'Agora não há o que confirmar.')
    s.prontos = s.prontos.filter(y => y !== id)
    if (m.sim !== false) s.prontos.push(id)
  } else if (m.t === 'agir') {
    exigir(s.etapa === 'noite' || s.etapa === 'discussao', 'Agora não dá para agir.')
    noMotor(s, { tipo: 'agir', jogador: id, acao: m.acao, alvo: m.alvo })
    if (s.jogo.fase === 'fim') ir(s, 'fim', 0, agora)
  } else if (m.t === 'votar') {
    exigir(s.etapa === 'votacao', 'A votação não está aberta.')
    exigir(m.alvo !== null || s.jogo.regras.branco, 'A mesa combinou que todos votam em alguém.')
    noMotor(s, { tipo: 'votar', jogador: id, alvo: m.alvo })
    if (!s.prontos.includes(id)) s.prontos.push(id)
  } else exigir(false, 'Mensagem desconhecida.')
  conferir(s, agora)
}
function noMotor(s, acao) {
  const v = acao.alvo, num = x => Number.isInteger(x)
  exigir(v == null || typeof v === 'boolean' || num(v) || (typeof v === 'string' && v.length < 30) || (Array.isArray(v) && v.length <= 20 && v.every(num)), 'Alvo inválido.')
  try { s.jogo = aplicar(s.jogo, acao) } catch (e) { throw new Erro(e.message) }
}
/** Identifica a etapa atual: muda a cada noite, dia e turno. */
const chave = s => `${s.partida}-${s.etapa}-${s.jogo?.dia ?? 0}-${s.jogo?.turno ?? 1}`

// ---------- o que cada um recebe ----------
export function ver(s, token, { agora, ligados }) {
  const x = pessoa(s, token)
  if (!x) return null
  const conduzPid = conduz(s, ligados), dono = conduzPid === x.pid, id = s.jogo ? assento(s, x.pid) : -1
  const segredo = s.regras.mesaSecreta && !dono
  const r = {
    codigo: s.codigo, eu: x.pid, dono, etapa: s.etapa, e: chave(s), agora, prazo: s.prazo, pausa: s.pausa,
    pessoas: mesa(s).map(y => ({ pid: y.pid, nome: y.nome, ligado: ligados.has(y.pid), dono: y.pid === conduzPid, fora: emJogo(s) && assento(s, y.pid) < 0 })),
    config: { papeis: segredo ? null : papeisDaMesa(s), livre: s.livre, minutos: s.minutos, noite: s.noite, voto: s.voto, regras: s.regras },
    conversa: s.conversa.filter(m => !m.para || m.para.includes(x.pid)).map(({ para, doMedium, de, ...m }) => ({ ...m, meu: de === x.pid })),
    canal: canal(s, x.pid),
  }
  if (emJogo(s)) {
    const l = esperados(s)
    r.espera = { feitos: l.filter(y => s.prontos.includes(y)).length, total: l.length, eu: l.includes(id), pronto: s.prontos.includes(id) }
  }
  if (id >= 0) {
    const fim = s.etapa === 'fim', v = visao(s.jogo, id)
    // os votos só aparecem quando a votação termina; quem encerrou em 'fim' na sentença ainda não vê os papéis
    v.votos = id in s.jogo.votos ? { [id]: s.jogo.votos[id] } : {}
    if (s.jogo.fase === 'fim' && !fim) esconderFim(s, v, id)
    if (s.jogo.regras.mesaSecreta && !fim) v.composicao = null
    if (fim) v.jogadores.forEach((j, k) => { j.papelInicial = s.jogo.jogadores[k].papelInicial })
    r.v = v
  }
  return r
}
/** Na leitura da sentença a partida pode já ter acabado: não adianta os papéis nem os segredos. */
function esconderFim(s, v, id) {
  v.eventos = v.eventos.filter(y => (!y.para || y.para.includes(id)) && y.tipo !== 'fim')
  v.vencedor = null; v.vencedores = []
  v.jogadores = v.jogadores.map((j, k) => {
    const real = s.jogo.jogadores[k], time = !real.vivo && s.jogo.regras.revelar === 'time'
    return { ...j, papel: k === id || real.revelado ? j.papel : null, publico: real.revelado, time: real.revelado || time ? j.time : null }
  })
}

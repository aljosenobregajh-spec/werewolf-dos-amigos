// Bots. Toda decisão parte de visao(): o bot só sabe o que aquele jogador poderia saber.
import { PAPEIS, ehLobo, ehMatilha, ehAmeaca, visao, aplicarEm, criarRng, embaralhar, vivos, podeVotar } from './motor.js'

export const NIVEIS = {
  facil: { nome: 'Fácil', ruido: 2.2, mentira: 0.1 },
  medio: { nome: 'Médio', ruido: 1.0, mentira: 0.2 },
  dificil: { nome: 'Difícil', ruido: 0.45, mentira: 0.3 },
}

const perigoso = papel => ehAmeaca(papel)
const misturar = (...n) => n.reduce((h, x) => Math.imul(h ^ (x + 0x9e3779b9), 0x85ebca6b) ^ (h >>> 13), 0x1234567) >>> 0
const escolher = (l, rng) => l[Math.floor(rng() * l.length)]
const maiorPor = (l, f) => l.reduce((m, x) => (m === null || f(x) > f(m) ? x : m), null)

/**
 * Suspeita sobre cada jogador (positivo = parece perigoso).
 * `publico`: ignora o que só este jogador sabe; é como os outros enxergam a mesa.
 */
export function analisar(v, { ruido = 0, publico = false, chave = 0 } = {}) {
  const J = v.jogadores
  const s = J.map(() => 0)
  const papel = J.map(j => (publico ? (j.publico ? j.papel : null) : j.papel))
  const aura = J.map(() => null)
  if (!publico) for (const ev of v.eventos) if (ev.tipo === 'visao') {
    if (ev.papel) papel[ev.alvo] ??= ev.papel
    else aura[ev.alvo] = ev.aura
  }
  const falas = v.eventos.filter(x => x.tipo === 'fala')
  const alegado = {}
  for (const f of falas) if (f.fala.tipo === 'sou') alegado[f.de] = f.fala.papel
  const conta = (l, x) => l.filter(y => y === x).length

  // alegações de papel
  const mentiroso = new Set(), disputado = new Set()
  for (const [id, r] of Object.entries(alegado)) {
    const c = +id
    if (papel[c]) { if (papel[c] !== r) mentiroso.add(c); continue }
    const restam = conta(v.composicao, r) - conta(papel, r)
    const rivais = Object.entries(alegado).filter(([o, p]) => p === r && !papel[o] && J[o].vivo).length
    if (restam <= 0) { mentiroso.add(c); s[c] += 6 }
    else if (rivais > restam) { disputado.add(c); s[c] += 2 }
    else if (r !== 'aldeao') s[c] -= PAPEIS[r].time === 'vila' ? 1.5 : -3
  }
  const credito = c => {
    if (papel[c]) return PAPEIS[papel[c]].time === 'vila' ? 1 : perigoso(papel[c]) ? -0.3 : 0
    if (mentiroso.has(c)) return -0.5
    if (alegado[c] === 'vidente' || alegado[c] === 'videnteAura') return disputado.has(c) ? 0.3 : 0.7
    return 0.12
  }

  // resultados de investigação contados na conversa
  const contados = new Set()
  for (const { de, fala: f } of falas) {
    if (f.tipo !== 'vi') continue
    const k = `${de}-${f.alvo}-${f.papel ?? f.aura}`
    if (contados.has(k)) continue
    contados.add(k)
    const mau = f.papel ? perigoso(f.papel) : f.aura === 'ma'
    const real = papel[f.alvo]
    if (real) {
      const bate = f.papel ? f.papel === real || (ehLobo(f.papel) && ehLobo(real)) : f.aura === PAPEIS[real].aura
      s[de] += bate ? (mau ? -5 : -1) : 8
    } else if (f.papel === 'bobo') s[f.alvo] -= 3 * Math.max(0, credito(de))
    else s[f.alvo] += credito(de) * (mau ? 7 : f.aura === 'desconhecida' ? 0.6 : -6)
  }

  // acusações, defesas e votos: contam mais quando o papel do alvo já apareceu
  const julgar = (de, alvo, acusou, peso) => {
    const real = papel[alvo]
    if (real) {
      if (perigoso(real)) s[de] += acusou ? -0.5 * peso : 0.8 * peso
      else if (acusou && PAPEIS[real].time === 'vila') s[de] += 0.15 * peso
    } else s[alvo] += (acusou ? 0.3 : -0.3) * (0.4 + Math.max(0, credito(de)))
  }
  const ja = new Set()
  for (const ev of v.eventos) {
    if (ev.tipo === 'voto' && ev.alvo != null) julgar(ev.de, ev.alvo, true, 1)
    if (ev.tipo === 'fala' && (ev.fala.tipo === 'desconfio' || ev.fala.tipo === 'defendo')) {
      const k = `${ev.de}-${ev.fala.tipo}-${ev.fala.alvo}`
      if (!ja.has(k)) julgar(ev.de, ev.fala.alvo, ev.fala.tipo === 'desconfio', 0.6)
      ja.add(k)
    }
  }

  // o que se sabe com certeza prevalece
  J.forEach((j, i) => {
    if (papel[i]) s[i] = perigoso(papel[i]) ? 20 : papel[i] === 'bobo' ? -8 : -20
    else if (aura[i] === 'ma') s[i] += 15
    else if (aura[i] === 'boa') s[i] -= 15
    else if (aura[i] === 'desconhecida') s[i] += 0.8
    s[i] += (criarRng(misturar(chave, v.eu, i, v.dia))() * 2 - 1) * ruido
  })
  return { s, papel, aura, alegado, mentiroso, disputado }
}

const vivosMenosEu = v => v.jogadores.filter(j => j.vivo && j.id !== v.eu).map(j => j.id)
const acusacoesContraMim = v => new Set(v.eventos.filter(x => x.tipo === 'fala' && x.dia === v.dia &&
  (x.fala.tipo === 'desconfio' || (x.fala.tipo === 'vi' && (perigoso(x.fala.papel) || x.fala.aura === 'ma'))) &&
  x.fala.alvo === v.eu).map(x => x.de)).size

/** Quanto vale a pena eliminar alguém, do ponto de vista de lobos e Assassino. */
function valorDeAtaque(v, a, id, rng) {
  const real = v.jogadores[id].papel ?? a.papel[id]
  let x = rng() * 2
  if (real) x += PAPEIS[real].pontos > 0 ? PAPEIS[real].pontos : 0
  else if (a.alegado[id] && !a.mentiroso.has(id)) x += Math.max(0, PAPEIS[a.alegado[id]].pontos) * 0.8
  return x - Math.max(0, a.s[id]) * 0.3 // suspeitos a vila elimina sozinha
}

/** Escolhas da noite: [{acao, alvo}] */
export function decidirNoite(v, rng, nivel, chave) {
  const a = analisar(v, { ruido: nivel.ruido, chave })
  const r = []
  for (const op of v.acoes) {
    const alvos = op.alvos ?? []
    if (op.opcoes) { if (rng() < 0.6) r.push({ acao: op.tipo, alvo: escolher(op.opcoes, rng) }); break }
    if (op.tipo === 'incendiar') { if (rng() < 0.4) return [{ acao: 'incendiar' }]; continue }
    if (!op.alvos) { if (op.tipo !== 'renunciar' && rng() < 0.4) r.push({ acao: op.tipo }); continue }
    if (op.n) {
      if (op.tipo === 'devorar' && rng() < 0.4) continue
      r.push({ acao: op.tipo, alvo: embaralhar(alvos, rng).slice(0, op.n) })
      continue
    }
    if (op.tipo === 'ver') {
      const novos = alvos.filter(i => !a.papel[i] && !a.aura[i])
      if (!novos.length) continue
      r.push({ acao: 'ver', alvo: ehLobo(v.papel) ? escolher(novos, rng) : maiorPor(novos, i => -Math.abs(a.s[i] - 1) + rng() * 2) })
    } else if (op.tipo === 'proteger' || op.tipo === 'pocao') {
      if (op.tipo === 'pocao' && rng() < 0.4) continue
      const seguros = alvos.filter(i => a.s[i] < 3)
      if (seguros.length) r.push({ acao: op.tipo, alvo: maiorPor(seguros, i => valorDeAtaque(v, a, i, rng)) })
    } else if (op.tipo === 'veneno') {
      const alvo = maiorPor(alvos, i => a.s[i])
      if (a.s[alvo] >= 4) r.push({ acao: 'veneno', alvo })
    } else if (op.tipo === 'marcar') r.push({ acao: 'marcar', alvo: maiorPor(alvos, i => a.s[i]) })
    else if (op.tipo === 'reviver') {
      const alvo = maiorPor(alvos, i => PAPEIS[v.jogadores[i].papel]?.pontos ?? rng())
      if ((PAPEIS[v.jogadores[alvo].papel]?.pontos ?? 3) >= 3 || v.dia >= 4) r.push({ acao: 'reviver', alvo })
    } else if (op.tipo === 'atacar' || op.tipo === 'matar') {
      // lobos tendem a acompanhar quem da alcateia já votou
      const votos = Object.values(v.votosLobos)
      const peso = i => valorDeAtaque(v, a, i, rng) + votos.filter(x => x === i).length * 3
      // evita gastar ataque em quem já resistiu (imune ou bem protegido)
      const resistiu = new Set(v.eventos.filter(x => x.tipo === 'ataqueFalhou').map(x => x.alvo))
      r.push({ acao: op.tipo, alvo: maiorPor(alvos, i => peso(i) - (resistiu.has(i) ? 3 : 0)) })
    } else if (op.tipo === 'executar') { if (a.s[alvos[0]] >= 3) r.push({ acao: 'executar', alvo: alvos[0] }) }
    else if (op.tipo === 'assombrar' || op.tipo === 'visitar' ? rng() < 0.4 : true) r.push({ acao: op.tipo, alvo: escolher(alvos, rng) })
  }
  return r
}

/** Ações de dia: tiro e revelação do Prefeito. */
export function decidirDia(v, rng, nivel, chave) {
  const op = v.acoes.find(x => ['atirar', 'revelar', 'aguaBenta', 'flechar'].includes(x.tipo))
  if (!op) return null
  if (op.tipo === 'revelar') return v.dia >= 2 && rng() < 0.4 ? { acao: 'revelar' } : null
  const a = analisar(v, { ruido: nivel.ruido, chave })
  const alvo = maiorPor(op.alvos, i => a.s[i])
  return a.s[alvo] >= 5.5 ? { acao: op.tipo, alvo } : null
}

/** Falas de uma rodada de conversa. */
export function decidirFalas(v, rng, nivel, chave) {
  const minhas = v.eventos.filter(x => x.tipo === 'fala' && x.de === v.eu)
  const jaDisse = (tipo, alvo) => minhas.some(x => x.fala.tipo === tipo && x.fala.alvo === alvo && x.dia === v.dia)
  const jaContei = alvo => minhas.some(x => x.fala.tipo === 'vi' && x.fala.alvo === alvo)
  const jaAleguei = minhas.find(x => x.fala.tipo === 'sou')?.fala.papel
  const vilao = v.papel !== 'bobo' && PAPEIS[v.papel].time !== 'vila'
  const visoes = v.eventos.filter(x => x.tipo === 'visao' && x.de === v.eu)

  if (!v.vivo || v.canal === 'mortos') { // mortos contam ao Médium o que sabem
    if (v.vivo || vilao) return []
    return visoes.filter(x => !jaContei(x.alvo)).slice(-3).map(x => ({ tipo: 'vi', alvo: x.alvo, papel: x.papel, aura: x.aura }))
  }

  const falas = []
  const a = analisar(v, { ruido: nivel.ruido, chave, publico: vilao })
  const outros = vivosMenosEu(v)
  const acusado = acusacoesContraMim(v)
  const pressao = Math.max(2, Math.ceil(outros.length / 3)) // quantas acusações fazem alguém abrir o papel

  if (v.papel === 'vidente' || v.papel === 'videnteAura') {
    const mau = visoes.find(x => v.jogadores[x.alvo].vivo && (perigoso(x.papel) || x.aura === 'ma'))
    if (jaAleguei || mau || acusado >= pressao || (v.dia >= 3 && rng() < 0.35)) {
      if (!jaAleguei) falas.push({ tipo: 'sou', papel: v.papel })
      for (const x of visoes.filter(x => !jaContei(x.alvo) && v.jogadores[x.alvo].vivo)) falas.push({ tipo: 'vi', alvo: x.alvo, papel: x.papel, aura: x.aura })
    }
  } else if (v.papel === 'bobo') {
    if (!jaAleguei && v.dia >= 2 && rng() < 0.06) {
      const alvo = escolher(outros, rng)
      falas.push({ tipo: 'sou', papel: 'vidente' }, { tipo: 'vi', alvo, papel: 'lobo' })
    }
  } else if (vilao) {
    const temVidente = v.composicao.includes('vidente') && !v.jogadores.some(j => j.publico && j.papel === 'vidente')
    const jaTemFalso = Object.values(a.alegado).includes('vidente')
    // denunciado por alguém que diz ser Vidente: responde alegando ser o verdadeiro
    const denuncia = v.eventos.find(x => x.tipo === 'fala' && x.dia === v.dia && x.fala.tipo === 'vi' && x.fala.alvo === v.eu && perigoso(x.fala.papel))
    if (!jaAleguei && temVidente && denuncia && v.jogadores[denuncia.de].vivo && rng() < nivel.mentira * 2.5) {
      falas.push({ tipo: 'sou', papel: 'vidente' }, { tipo: 'vi', alvo: denuncia.de, papel: 'lobo' })
    } else if (!jaAleguei && temVidente && !jaTemFalso && v.dia >= 2 && rng() < nivel.mentira) {
      const alvo = maiorPor(outros.filter(i => !v.jogadores[i].papel), i => a.s[i] + rng())
      if (alvo !== null) falas.push({ tipo: 'sou', papel: 'vidente' }, { tipo: 'vi', alvo, papel: 'lobo' })
    } else if (!jaAleguei && acusado >= pressao) {
      const opcoes = [...new Set(v.composicao)].filter(p => PAPEIS[p].time === 'vila' && p !== 'vidente' &&
        v.composicao.filter(x => x === p).length > v.jogadores.filter(j => j.publico && j.papel === p).length)
      if (opcoes.length) falas.push({ tipo: 'sou', papel: opcoes.includes('aldeao') && rng() < 0.5 ? 'aldeao' : escolher(opcoes, rng) })
    }
  } else if (!jaAleguei && acusado >= pressao) falas.push({ tipo: 'sou', papel: v.papel })

  // vilões acusam quem já parece suspeito, sem expor o próprio time
  const candidatos = outros.filter(i => !(vilao && v.jogadores[i].papel))
  const alvo = v.papel === 'bobo' && rng() < 0.4 ? escolher(outros, rng) : maiorPor(candidatos, i => a.s[i])
  if (alvo !== null && !falas.length && !jaDisse('desconfio', alvo) && (a.s[alvo] >= 1 || rng() < 0.2)) falas.push({ tipo: 'desconfio', alvo })
  const defendido = outros.find(i => a.s[i] <= -5 && !v.jogadores[i].publico && !jaDisse('defendo', i))
  if (defendido !== undefined && v.papel !== 'vidente' && rng() < 0.4) falas.push({ tipo: 'defendo', alvo: defendido })
  return falas
}

/** Em quem votar; null = abstenção. */
export function decidirVoto(v, rng, nivel, chave) {
  const vilao = ehAmeaca(v.papel)
  const a = analisar(v, { ruido: nivel.ruido, chave, publico: vilao })
  const outros = vivosMenosEu(v).filter(i => !v.candidatos || v.candidatos.includes(i))
  const votos = Object.values(v.votos)
  const forca = i => a.s[i] + votos.filter(x => x === i).length * (vilao ? 0.8 : 0.4)
  if (v.papel === 'bobo' && rng() < 0.4) return escolher(outros, rng)
  const parceiros = outros.filter(i => !v.jogadores[i].publico && ehMatilha(v.papel) && ehMatilha(v.jogadores[i].papel))
  // parceiro perdido: às vezes vota junto para não se entregar
  const perdido = parceiros.find(i => a.s[i] >= 5)
  if (perdido !== undefined && outros.length > 4 && rng() < 0.5) return perdido
  const alvo = maiorPor(outros.filter(i => !parceiros.includes(i)), forca)
  if (alvo === null) return null
  // com pouca gente viva, não votar é entregar o jogo
  // e com um Bobo à solta, só vale executar com indício mais forte
  const boboSolto = !vilao && v.jogadores.filter(j => j.papel === 'bobo').length < v.composicao.filter(p => p === 'bobo').length
  const limiar = (outros.length <= 4 ? -3 : v.dia === 1 ? 0.7 : 0.3) + (boboSolto ? 1.2 : 0)
  return forca(alvo) >= limiar ? alvo : null
}

/** Resposta a "por que você votou em X?" */
export function responder(v, de) {
  const voto = v.eventos.findLast(x => x.tipo === 'voto' && x.de === v.eu && x.alvo != null)
  if (!voto) return null
  const outros = v.eventos.filter(x => x.tipo === 'voto' && x.dia === voto.dia && x.alvo === voto.alvo).length
  const acusado = v.eventos.some(x => x.tipo === 'fala' && x.dia === voto.dia && x.fala.tipo === 'vi' && x.fala.alvo === voto.alvo)
  return { tipo: 'motivo', alvo: voto.alvo, para: de, razao: acusado ? 'visao' : outros > 2 ? 'maioria' : 'intuicao' }
}

// ---------- condução: aplica as decisões dos bots no estado ----------

const rngDe = (e, id, extra) => criarRng(misturar(e.semente, e.dia, e.eventos.length, id, extra))
const listaBots = (e, humanos, filtro = () => true) => embaralhar(e.jogadores.filter(j => !humanos.includes(j.id) && filtro(j)), rngDe(e, 0, 7)).map(j => j.id)

export function botsNoite(e, humanos, nivel, soLobos = false) {
  if (!soLobos) for (const id of listaBots(e, humanos, j => !j.vivo)) {
    for (const fala of decidirFalas(visao(e, id), rngDe(e, id, 1), nivel, e.semente)) aplicarEm(e, { tipo: 'falar', jogador: id, fala })
  }
  for (const id of listaBots(e, humanos, j => j.vivo && (!soLobos || ehLobo(j.papel)))) {
    for (const d of decidirNoite(visao(e, id), rngDe(e, id, 2), nivel, e.semente)) aplicarEm(e, { tipo: 'agir', jogador: id, ...d })
  }
}

export function botsConversam(e, humanos, nivel, rodada = 0) {
  for (const id of listaBots(e, humanos, j => j.vivo)) {
    if (e.fase !== 'discussao') return
    if (!e.jogadores[id].vivo) continue
    const falas = decidirFalas(visao(e, id), rngDe(e, id, 10 + rodada), nivel, e.semente)
    const ditas = e.eventos.filter(x => x.tipo === 'fala' && x.dia === e.dia && x.quando === e.fase && x.de === id).length
    for (const fala of falas.slice(0, Math.max(0, 7 - ditas))) aplicarEm(e, { tipo: 'falar', jogador: id, fala })
    const d = decidirDia(visao(e, id), rngDe(e, id, 20 + rodada), nivel, e.semente)
    if (d) aplicarEm(e, { tipo: 'agir', jogador: id, ...d })
  }
}

/** `parte`: 0 = primeira metade dos bots, 1 = o resto (que já vê os votos anteriores). */
export function botsVotam(e, humanos, nivel, parte) {
  const ids = vivos(e).filter(j => podeVotar(e, j) && !humanos.includes(j.id)).map(j => j.id)
  const ordem = embaralhar(ids, criarRng(misturar(e.semente, e.dia, 99)))
  const meio = Math.ceil(ordem.length / 2)
  for (const id of parte === 0 ? ordem.slice(0, meio) : ordem.slice(meio)) {
    aplicarEm(e, { tipo: 'votar', jogador: id, alvo: decidirVoto(visao(e, id), rngDe(e, id, 30), nivel, e.semente) })
  }
}

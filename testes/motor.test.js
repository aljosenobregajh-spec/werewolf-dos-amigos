import test from 'node:test'
import assert from 'node:assert/strict'
import { criarPartida, aplicar, visao, mesaPadrao, problemasDaMesa, acoesDisponiveis, PAPEIS } from '../jogo/motor.js'
import { jogarSozinho } from './simular.js'
import { NIVEIS } from '../jogo/bots.js'

// monta partida com papéis em posições conhecidas
function mesa(papeis, dia = 2) {
  const e = criarPartida({ nomes: papeis.map((p, i) => p + i), papeis, semente: 1 })
  e.jogadores.forEach((j, i) => { j.papel = j.papelInicial = papeis[i] })
  e.dia = dia; e.eventos = []
  return e
}
const agir = (e, jogador, acao, alvo) => aplicar(e, { tipo: 'agir', jogador, acao, alvo })
const seguir = e => aplicar(e, { tipo: 'avancar' })
const votar = (e, votos) => Object.entries(votos).reduce((x, [j, a]) => aplicar(x, { tipo: 'votar', jogador: +j, alvo: a }), e)
const ateVotacao = e => seguir(seguir(e))
const A = 'aldeao'

test('há mesa válida de 3 a 20 jogadores', () => {
  for (let n = 3; n <= 20; n++) { assert.equal(mesaPadrao(n).length, n); assert.deepEqual(problemasDaMesa(mesaPadrao(n)), []) }
})
test('Médico salva do lobo e do Assassino, não do veneno', () => {
  const p = ['lobo', 'medico', 'bruxa', 'assassino', A, A, A]
  assert.ok(seguir(agir(agir(mesa(p), 0, 'atacar', 4), 1, 'proteger', 4)).jogadores[4].vivo)
  assert.ok(seguir(agir(agir(mesa(p), 3, 'matar', 4), 1, 'proteger', 4)).jogadores[4].vivo)
  assert.ok(!seguir(agir(agir(mesa(p), 2, 'veneno', 4), 1, 'proteger', 4)).jogadores[4].vivo)
})
test('Médico não repete o alvo em noites seguidas', () => {
  let e = seguir(agir(mesa(['lobo', 'medico', A, A, A, A]), 1, 'proteger', 2))
  e = seguir(seguir(e))
  assert.equal(e.fase, 'noite')
  assert.throws(() => agir(e, 1, 'proteger', 2))
  assert.doesNotThrow(() => agir(e, 1, 'proteger', 3))
})
test('poção só é gasta se houver ataque, e não quando o Médico já salvou', () => {
  const p = ['lobo', 'medico', 'bruxa', A, A, A]
  const semAtaque = seguir(agir(mesa(p), 2, 'pocao', 3))
  assert.ok(semAtaque.jogadores[2].pocao)
  const usada = seguir(agir(agir(mesa(p), 2, 'pocao', 3), 0, 'atacar', 3))
  assert.ok(usada.jogadores[3].vivo && !usada.jogadores[2].pocao)
  const dupla = seguir(agir(agir(agir(mesa(p), 2, 'pocao', 3), 0, 'atacar', 3), 1, 'proteger', 3))
  assert.ok(dupla.jogadores[3].vivo && dupla.jogadores[2].pocao)
})
test('Bruxa não envenena na 1ª noite', () => {
  assert.throws(() => agir(mesa(['lobo', 'bruxa', A, A, A], 1), 1, 'veneno', 0))
})
test('Assassino é imune aos lobos', () => {
  assert.ok(seguir(agir(mesa(['lobo', 'assassino', A, A, A]), 0, 'atacar', 1)).jogadores[1].vivo)
})
test('voto do Alfa vale 2; Lobo Vidente só ataca após abrir mão do poder', () => {
  const p = ['lobo', 'loboAlfa', 'loboVidente', A, A, A, A, A]
  const e = agir(agir(mesa(p), 0, 'atacar', 3), 1, 'atacar', 4)
  assert.ok(!seguir(e).jogadores[4].vivo)
  assert.throws(() => agir(e, 2, 'atacar', 3))
  const r = agir(e, 2, 'renunciar')
  assert.equal(agir(r, 2, 'atacar', 3).noite[2].atacar, 3)
})
test('Lobo Vidente vira Lobisomem quando é o último lobo', () => {
  const e = votar(ateVotacao(mesa(['lobo', 'loboVidente', A, A, A, A, A])), { 2: 0, 3: 0, 4: 0, 5: 0 })
  assert.equal(seguir(e).jogadores[1].papel, 'lobo')
})
test('Caçador leva o marcado; Bobo morto assim não vence', () => {
  let e = agir(agir(mesa(['lobo', 'cacador', 'bobo', A, A, A]), 1, 'marcar', 2), 0, 'atacar', 1)
  e = seguir(e)
  assert.ok(!e.jogadores[1].vivo && !e.jogadores[2].vivo)
  assert.equal(e.vencedor, null)
})
test('Bobo executado vence na hora', () => {
  const e = seguir(votar(ateVotacao(mesa(['lobo', 'bobo', A, A, A])), { 0: 1, 2: 1, 3: 1 }))
  assert.equal(e.vencedor, 'bobo'); assert.deepEqual(e.vencedores, [1])
})
test('empate ou menos de 50% não executa', () => {
  const p = ['lobo', A, A, A, A, A]
  assert.equal(seguir(votar(ateVotacao(mesa(p)), { 0: 1, 1: 0, 2: 0, 3: 1 })).jogadores.filter(j => !j.vivo).length, 0)
  assert.equal(seguir(votar(ateVotacao(mesa(p)), { 1: 0, 2: 0 })).jogadores.filter(j => !j.vivo).length, 0)
  assert.equal(seguir(votar(ateVotacao(mesa(p)), { 1: 0, 2: 0, 3: 0 })).vencedor, 'vila')
})
test('Prefeito revelado vale 2 votos', () => {
  let e = seguir(mesa(['lobo', 'prefeito', A, A, A, A]))
  e = seguir(agir(e, 1, 'revelar'))
  assert.equal(seguir(votar(e, { 1: 0, 2: 0 })).vencedor, 'vila')
})
test('Pistoleiro: 1 tiro por dia e papel revelado', () => {
  const e = agir(seguir(mesa(['lobo', 'pistoleiro', A, A, A, A, A])), 1, 'atirar', 2)
  assert.ok(e.jogadores[1].revelado && !e.jogadores[2].vivo)
  assert.throws(() => agir(e, 1, 'atirar', 3))
})
test('Médium revive 1 da vila, mesmo morrendo na mesma noite', () => {
  let e = mesa(['lobo', 'medium', A, A, A, A, A])
  Object.assign(e.jogadores[2], { vivo: false, revelado: true })
  e = seguir(agir(agir(e, 1, 'reviver', 2), 0, 'atacar', 1))
  assert.ok(e.jogadores[2].vivo && !e.jogadores[1].vivo)
})
test('vitórias de lobos e do Assassino', () => {
  assert.equal(seguir(agir(mesa(['lobo', A, A]), 0, 'atacar', 1)).vencedor, 'lobos')
  assert.equal(seguir(agir(mesa(['lobo', 'assassino', A]), 1, 'matar', 2)).vencedor, 'assassino')
  const vivo = seguir(agir(mesa(['lobo', 'lobo', 'assassino', A, A]), 0, 'atacar', 3))
  assert.equal(vivo.vencedor, null, 'lobos não vencem com o Assassino vivo')
})
test('três ciclos sem morte: empate', () => {
  let e = mesa(['lobo', A, A, A])
  for (let i = 0; i < 9; i++) e = seguir(e)
  assert.equal(e.vencedor, 'empate')
})
test('a visão não entrega segredos', () => {
  let e = agir(mesa(['lobo', 'vidente', A, A, A, A]), 1, 'ver', 0)
  assert.deepEqual(visao(e, 0).votosLobos, {})
  e = seguir(agir(e, 0, 'atacar', 2))
  const v = visao(e, 3)
  assert.deepEqual(v.jogadores.filter(j => j.papel).map(j => j.id), [2, 3])
  assert.ok(!v.eventos.some(x => x.tipo === 'visao' || x.tipo === 'segredo'))
  assert.ok(!('semente' in v) && !('rng' in v))
  assert.equal(visao(e, 1).eventos.find(x => x.tipo === 'visao').papel, 'lobo')
})
test('aplicar não altera o estado original e morto não age', () => {
  const e = mesa(['lobo', A, A, A, A]); const antes = JSON.stringify(e)
  const d = seguir(agir(e, 0, 'atacar', 1))
  assert.equal(JSON.stringify(e), antes)
  assert.deepEqual(acoesDisponiveis(d, 1), [])
  assert.throws(() => aplicar(d, { tipo: 'falar', jogador: 1, fala: { tipo: 'desconfio', alvo: 0 } }))
})
test('mesma semente, mesma partida', () => {
  assert.deepEqual(jogarSozinho(mesaPadrao(12), 42), jogarSozinho(mesaPadrao(12), 42))
})
test('mesas aleatórias terminam sem erro em todos os níveis', () => {
  const ids = Object.keys(PAPEIS); let jogadas = 0
  for (let i = 0; i < 1200; i++) {
    const n = 3 + i % 18
    const papeis = Array.from({ length: n }, (_, k) => ids[(i * 7 + k * k * 3 + k * (i % 5)) % ids.length])
    if (problemasDaMesa(papeis).length) continue
    const e = jogarSozinho(papeis, i, Object.values(NIVEIS)[i % 3]); jogadas++
    assert.ok(e.vencedor)
  }
  assert.ok(jogadas > 500, `só ${jogadas}`)
})
test('verNaHora: a resposta sai ao escolher, uma vez por noite', () => {
  const p = ['lobo', 'vidente', 'loboVidente', A, A, A, A, A]
  let e = mesa(p); e.verNaHora = true
  e = agir(e, 1, 'ver', 0)
  assert.equal(visao(e, 1).eventos.find(x => x.tipo === 'visao').papel, 'lobo')
  assert.throws(() => agir(e, 1, 'ver', 3))
  e = agir(e, 2, 'ver', 1)
  assert.throws(() => agir(e, 2, 'renunciar'))
  assert.equal(seguir(e).eventos.filter(x => x.tipo === 'visao').length, 2)
})

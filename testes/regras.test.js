// Regras da casa.
import test from 'node:test'
import assert from 'node:assert/strict'
import { criarPartida, aplicar, visao, podeVotar, acoesDisponiveis, problemasDaMesa, PAPEIS } from '../jogo/motor.js'
import { REGRAS, REGRAS_PADRAO, comRegras } from '../jogo/regras.js'
import { publico } from '../jogo/textos.js'
import { jogarSozinho } from './simular.js'
const A = 'aldeao', L = 'lobo'
function mesa(papeis, regras, dia = 2) {
  const e = criarPartida({ nomes: papeis.map((p, i) => 'J' + i), papeis: papeis.map(() => A).fill(L, 0, 1), semente: 5, regras })
  e.jogadores.forEach((j, i) => { j.papel = j.papelInicial = papeis[i] }); e.dia = dia; e.eventos = []
  return e
}
const agir = (e, jogador, acao, alvo) => aplicar(e, { tipo: 'agir', jogador, acao, alvo })
const seguir = (e, n = 1) => { for (; n--;) e = aplicar(e, { tipo: 'avancar' }); return e }
const votar = (e, votos) => { for (const [j, a] of Object.entries(votos)) e = aplicar(e, { tipo: 'votar', jogador: +j, alvo: a }); return seguir(e) }
const vivo = (e, i) => e.jogadores[i].vivo
const sete = [L, A, A, A, A, A, A]

test('valor desconhecido volta ao padrão', () => assert.deepEqual(comRegras({ voto: 'x', branco: 3 }), REGRAS_PADRAO))
test('revelar: personagem, time ou nada, em todo lugar que alguém enxerga', () => {
  for (const revelar of ['papel', 'time', 'nada']) {
    const e = votar(seguir(agir(mesa(['vidente', L, L, A, A, A, A, A], { revelar }), 1, 'atacar', 0), 2), { 3: 2, 4: 2, 5: 2, 6: 2 })
    assert.ok(!vivo(e, 0) && !vivo(e, 2))
    const v = visao(e, 3), t = JSON.stringify(v.eventos) + v.eventos.map(x => publico(x, i => 'J' + i)).join()
    assert.equal(v.jogadores[0].papel, revelar === 'papel' ? 'vidente' : null)
    assert.equal(v.jogadores[2].time, revelar === 'nada' ? null : 'lobos')
    assert.equal(/vidente/i.test(t), revelar === 'papel'); assert.ok(!t.includes('undefined'))
    assert.equal(visao(e, 1).jogadores[2].papel, L) // o parceiro continua sabendo
  }
})
test('sem revelar, a causa da morte não entrega Caçador nem Seita', () => {
  const e = votar(seguir(agir(mesa(['cacador', L, A, A, A, A, A], { revelar: 'nada' }), 0, 'marcar', 3), 2), { 2: 0, 4: 0, 5: 0, 6: 0 })
  const t = visao(e, 2).eventos.map(x => publico(x, i => 'J' + i)).join(); assert.ok(!vivo(e, 3)); assert.ok(!/Caçador/.test(t) && /J3 morreu junto/.test(t))
})
test('Médium às cegas: pode errar e perde o poder', () => {
  let e = mesa(['medium', L, L, A, A, A, A], { revelar: 'nada' }); e.jogadores[2].vivo = e.jogadores[3].vivo = false
  assert.deepEqual(acoesDisponiveis(e, 0).find(a => a.tipo === 'reviver').alvos, [2, 3])
  const x = seguir(agir(e, 0, 'reviver', 2)); assert.ok(!vivo(x, 2) && x.jogadores[0].reviveu); assert.ok(visao(x, 0).eventos.some(y => y.tipo === 'naoReviveu')); assert.ok(!visao(x, 1).eventos.some(y => y.tipo === 'naoReviveu'))
  assert.ok(vivo(seguir(agir(e, 0, 'reviver', 3)), 3))
})
test('voto anônimo não guarda quem votou, nem no estado final', () => {
  for (const voto of ['contagem', 'resultado']) {
    let e = seguir(mesa(sete, { voto }), 2); e = aplicar(e, { tipo: 'votar', jogador: 1, alvo: 0 }); assert.deepEqual(visao(e, 2).votos, {})
    e = votar(e, { 2: 0, 3: 0, 4: 0 }); assert.equal(e.vencedor, 'vila')
    assert.ok(!e.eventos.some(x => x.tipo === 'voto')); assert.deepEqual(e.votos, {})
    assert.equal(e.eventos.some(x => x.tipo === 'contagem'), voto === 'contagem'); assert.equal(e.eventos.find(x => x.tipo === 'executado').votos, voto === 'contagem' ? 4 : undefined)
  }
})
test('maioria: metade dos vivos ou o mais votado', () => {
  assert.ok(vivo(votar(seguir(mesa(sete, {}), 2), { 2: 1, 3: 1 }), 1)); assert.ok(!vivo(votar(seguir(mesa(sete, { maioria: 'mais' }), 2), { 2: 1, 3: 1 }), 1))
  assert.ok(votar(seguir(mesa(sete, { maioria: 'mais' }), 2), {}).jogadores.every(j => j.vivo))
})
test('segundo turno: só entre empatados, vale o mais votado, outro empate salva', () => {
  const e = votar(seguir(mesa(sete, { empate: 'segundo' }), 2), { 3: 1, 4: 1, 5: 2, 6: 2 })
  assert.equal(e.fase, 'votacao'); assert.deepEqual(e.candidatos, [1, 2]); assert.throws(() => aplicar(e, { tipo: 'votar', jogador: 0, alvo: 4 }))
  const f = votar(e, { 3: 1 }); assert.ok(!vivo(f, 1)); assert.equal(f.fase, 'noite'); assert.equal(f.candidatos, null)
  const g = votar(e, { 3: 1, 4: 2 }); assert.ok(vivo(g, 1) && vivo(g, 2)); assert.equal(g.fase, 'noite')
})
test('empate: sorteio mata um só; o Bode vem antes de tudo', () => {
  const e = votar(seguir(mesa(sete, { empate: 'sorteio' }), 2), { 3: 1, 4: 2 }); assert.equal(+vivo(e, 1) + +vivo(e, 2), 1)
  for (const empate of ['segundo', 'sorteio']) { const b = votar(seguir(mesa([L, A, A, 'bode', A, A, A], { empate }), 2), { 4: 1, 5: 2 }); assert.ok(!vivo(b, 3) && vivo(b, 1) && vivo(b, 2)); assert.equal(b.fase, 'noite') }
})
test('primeiro dia: noite calma e dia sem forca, sem contar para o empate', () => {
  const e = mesa(sete, { noiteCalma: true, semForca: true }, 1); assert.ok(!acoesDisponiveis(e, 0).some(a => a.tipo === 'atacar'))
  const v = seguir(e, 2); assert.ok(v.jogadores.every(j => !podeVotar(v, j))); const n = seguir(v); assert.equal(n.dia, 2); assert.equal(n.semMorte, 0)
  assert.ok(n.eventos.find(x => x.tipo === 'semExecucao').primeiroDia); assert.ok(acoesDisponiveis(n, 0).some(a => a.tipo === 'atacar'))
  const c = seguir(agir(mesa([L, 'corvo', A, A, A], { semForca: true, maioria: 'mais' }, 1), 1, 'marcarVoto', 2), 3); assert.ok(vivo(c, 2))
})
test('Médico protege a si só com a regra', () => {
  const p = [L, 'medico', A, A, A]; assert.throws(() => agir(mesa(p, {}), 1, 'proteger', 1))
  assert.ok(vivo(seguir(agir(agir(mesa(p, { medicoASi: true }), 1, 'proteger', 1), 0, 'atacar', 1)), 1))
})
test('todas as combinações de regras terminam, com qualquer mesa', () => {
  const ids = Object.keys(PAPEIS), chaves = Object.keys(REGRAS), usadas = new Set()
  for (let i = 0; i < 2600; i++) {
    let k = i * 7 % 2592; const regras = {}
    for (const c of chaves) { const o = REGRAS[c].opcoes; regras[c] = o[k % o.length][0]; k = Math.floor(k / o.length) }
    const n = 4 + i % 13, papeis = [L]
    for (let q = 1; q < n; q++) papeis.push(q % 3 ? ids[(i * 13 + q * 17 + (i >> 4)) % ids.length] : A)
    if (problemasDaMesa(papeis).length) continue
    const e = jogarSozinho(papeis, i, undefined, i % 2 === 0, regras); usadas.add(JSON.stringify(regras)); assert.equal(e.fase, 'fim')
  }
  assert.ok(usadas.size > 1200, usadas.size + ' combinações')
})

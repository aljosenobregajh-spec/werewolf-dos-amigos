// Um teste por personagem da segunda leva.
import test from 'node:test'
import assert from 'node:assert/strict'
import { criarPartida, aplicar, visao, acoesDisponiveis, problemasDaMesa, mesaSurpresa, PAPEIS } from '../jogo/motor.js'
import { jogarSozinho } from './simular.js'

const A = 'aldeao', L = 'lobo'
function mesa(papeis, dia = 2) {
  const e = criarPartida({ nomes: papeis.map((p, i) => p + i), papeis: papeis.map(() => A).fill(L, 0, 1), semente: 5 })
  e.composicao = papeis
  e.jogadores.forEach((j, i) => { j.papel = j.papelInicial = papeis[i] })
  e.dia = dia; e.eventos = []
  return e
}
const agir = (e, jogador, acao, alvo) => aplicar(e, { tipo: 'agir', jogador, acao, alvo })
const seguir = (e, n = 1) => { for (; n--;) e = aplicar(e, { tipo: 'avancar' }); return e }
const votar = (e, alvo, quem) => { e = e.fase === 'votacao' ? e : seguir(e); for (const j of quem) e = aplicar(e, { tipo: 'votar', jogador: j, alvo }); return seguir(e) }
const vivo = (e, i) => e.jogadores[i].vivo
const tipo = (e, i, t) => visao(e, i).eventos.findLast(x => x.tipo === t)
const pode = (e, i, t) => acoesDisponiveis(e, i).some(a => a.tipo === t)

test('Aprendiz vira Vidente quando ela morre', () => {
  assert.equal(seguir(agir(mesa([L, 'vidente', 'aprendiz', A, A, A]), 0, 'atacar', 1)).jogadores[2].papel, 'vidente')
})
test('Detetive, Raposa, Feiticeira e Menina', () => {
  const p = [L, 'detetive', 'raposa', 'licano', A, A, 'feiticeira', 'vidente', 'menina', A]
  assert.equal(tipo(seguir(agir(mesa(p), 1, 'comparar', [0, 3])), 1, 'comparou').mesmo, true)
  assert.equal(tipo(seguir(agir(mesa(p), 1, 'comparar', [0, 4])), 1, 'comparou').mesmo, false)
  assert.throws(() => agir(mesa(p), 1, 'comparar', [0]))
  const f = seguir(agir(mesa(p), 2, 'farejar', 6)); assert.equal(tipo(f, 2, 'farejou').achou, false); assert.equal(f.jogadores[2].faro, false)
  assert.equal(tipo(seguir(agir(mesa(p), 2, 'farejar', 9)), 2, 'farejou').achou, true)
  assert.equal(tipo(seguir(agir(mesa(p), 6, 'procurar', 7)), 6, 'procurou').achou, true)
  const m = tipo(seguir(agir(mesa(p), 8, 'espiar')), 8, 'espiou'); assert.ok(m.alvos.includes(0) && m.alvos.length === 2)
})
test('Domador: o urso rosna só com lobo ao lado', () => {
  const rosna = p => seguir(mesa(p)).eventos.some(x => x.tipo === 'urso')
  assert.ok(rosna(['domador', L, A, A, A])); assert.ok(!rosna(['domador', A, L, A, A]))
})
test('Defensor pode proteger a si; Guarda-costas cai no 2º golpe', () => {
  assert.ok(vivo(seguir(agir(agir(mesa([L, 'defensor', A, A, A]), 1, 'proteger', 1), 0, 'atacar', 1)), 1))
  let e = seguir(agir(agir(mesa([L, 'guardaCostas', A, A, A, A]), 1, 'proteger', 2), 0, 'atacar', 2))
  assert.ok(vivo(e, 1) && vivo(e, 2))
  e = seguir(agir(agir(seguir(e, 2), 1, 'proteger', 2), 0, 'atacar', 2))
  assert.ok(!vivo(e, 1) && vivo(e, 2))
})
test('Valentão: ninguém morre e os dois se conhecem', () => {
  const e = seguir(agir(agir(mesa([L, 'valentao', A, A, A]), 1, 'proteger', 2), 0, 'atacar', 2))
  assert.ok(vivo(e, 2)); assert.equal(tipo(e, 1, 'brigou').papel, L); assert.equal(tipo(e, 0, 'brigou').papel, 'valentao')
})
test('Caçador de Feras: vale na noite seguinte e mata o lobo', () => {
  const p = [L, L, 'cacadorFeras', A, A, A, A, A]
  let e = agir(mesa(p), 2, 'armar', 3)
  assert.ok(!vivo(seguir(agir(e, 0, 'atacar', 3)), 3))
  e = seguir(agir(seguir(e, 3), 0, 'atacar', 3))
  assert.ok(vivo(e, 3) && !vivo(e, 0))
})
test('Carcereiro: o preso não age, fica a salvo e pode ser executado', () => {
  const e = seguir(agir(mesa([L, L, 'carcereiro', A, A, A, A]), 2, 'prender', 0), 3)
  assert.deepEqual(acoesDisponiveis(e, 0), []); assert.equal(visao(e, 0).bloqueio, 'preso')
  assert.ok(!vivo(seguir(agir(e, 2, 'executar', 0)), 0))
  assert.ok(!pode(e, 1, 'nada') && pode(e, 1, 'atacar'))
})
test('Dama Vermelha escapa em casa e morre visitando o perigo', () => {
  const p = [L, 'damaVermelha', A, A, A, A, A]
  assert.ok(vivo(seguir(agir(agir(mesa(p), 1, 'visitar', 2), 0, 'atacar', 1)), 1))
  assert.ok(!vivo(seguir(agir(mesa(p), 1, 'visitar', 0)), 1))
  assert.ok(!vivo(seguir(agir(agir(mesa(p), 1, 'visitar', 2), 0, 'atacar', 2)), 1))
})
test('Corvo soma dois votos', () => {
  const e = seguir(agir(mesa([L, 'corvo', A, A, A, A]), 1, 'marcarVoto', 0))
  assert.equal(votar(e, 0, [1]).vencedor, 'vila')
})
test('Atirador e Padre: acertar inocente custa a vida', () => {
  const dia = alvo => seguir(agir(mesa([L, 'atirador', A, A, A, A]), 1, 'mirar', alvo))
  assert.equal(agir(dia(0), 1, 'flechar', 0).vencedor, 'vila')
  const e = agir(dia(2), 1, 'flechar', 2); assert.ok(!vivo(e, 1) && vivo(e, 2))
  const p = seguir(mesa([L, 'padre', A, A, A, A]))
  assert.equal(agir(p, 1, 'aguaBenta', 0).vencedor, 'vila'); assert.ok(!vivo(agir(p, 1, 'aguaBenta', 2), 1))
})
test('Boca Grande revela o marcado', () => {
  const e = seguir(agir(agir(mesa([L, 'bocaGrande', A, A, A]), 1, 'marcar', 0), 0, 'atacar', 1))
  assert.ok(e.jogadores[0].revelado && e.eventos.some(x => x.tipo === 'contou' && x.papel === L))
})
test('Cupido: um morre, o outro também; casal misto vence', () => {
  const p = [L, 'cupido', A, A, A, A, A]
  let e = agir(mesa(p, 1), 1, 'casar', [2, 3])
  e = seguir(agir(e, 0, 'atacar', 2)); assert.ok(!vivo(e, 2) && !vivo(e, 3))
  let c = seguir(agir(mesa([L, 'cupido', A, A], 1), 1, 'casar', [0, 2]))
  c.jogadores[1].vivo = false
  assert.equal(votar(c, 3, [0, 2]).vencedor, 'casal')
})
test('Maçons se conhecem; um só é recusado', () => {
  assert.equal(visao(mesa([L, 'macom', 'macom', A]), 1).jogadores[2].papel, 'macom')
  assert.equal(problemasDaMesa([L, 'macom', A, A]).length, 1)
})
test('Príncipe e Idiota escapam da forca; Idiota perde o voto', () => {
  assert.ok(vivo(votar(seguir(mesa([L, 'principe', A, A, A])), 1, [0, 2, 3, 4]), 1))
  let e = votar(seguir(mesa([L, 'idiota', A, A, A])), 1, [0, 2, 3, 4]); assert.ok(vivo(e, 1))
  e = seguir(e, 2); assert.throws(() => aplicar(e, { tipo: 'votar', jogador: 1, alvo: 0 }))
  assert.ok(!vivo(votar(e, 1, [0, 2, 3, 4]), 1))
})
test('Ancião resiste uma vez; morto pela vila, os poderes acabam', () => {
  const p = [L, 'anciao', 'vidente', A, A, A, A]
  let e = seguir(agir(mesa(p), 0, 'atacar', 1)); assert.ok(vivo(e, 1))
  e = votar(e, 1, [0, 2, 3, 4]); assert.ok(e.vilaSemPoder); assert.deepEqual(acoesDisponiveis(e, 2), [])
})
test('Durão aguenta até o anoitecer', () => {
  const e = seguir(agir(mesa([L, 'durao', A, A, A, A]), 0, 'atacar', 1)); assert.ok(vivo(e, 1)); assert.ok(!vivo(seguir(e, 2), 1))
})
test('Doente deixa os lobos sem ataque; Filhote dá dois', () => {
  assert.ok(!pode(seguir(agir(mesa([L, 'doente', A, A, A, A]), 0, 'atacar', 1), 3), 0, 'atacar'))
  let e = votar(seguir(mesa([L, 'filhote', A, A, A, A, A, A])), 1, [2, 3, 4, 5]); assert.ok(pode(e, 0, 'atacar2'))
  e = seguir(agir(agir(e, 0, 'atacar', 2), 0, 'atacar2', 3)); assert.ok(!vivo(e, 2) && !vivo(e, 3))
})
test('Bode morre no empate', () => {
  let e = seguir(mesa([L, 'bode', A, A, A, A]), 2)
  for (const [j, a] of [[0, 2], [2, 0]]) e = aplicar(e, { tipo: 'votar', jogador: j, alvo: a })
  assert.ok(!vivo(seguir(e), 1))
})
test('Licano e Xamã enganam a Vidente', () => {
  assert.equal(tipo(seguir(agir(mesa([L, 'vidente', 'licano', A, A]), 1, 'ver', 2)), 1, 'visao').papel, L)
  let e = seguir(agir(mesa(['loboXama', 'vidente', A, A, A, A]), 0, 'disfarcar', 2), 3)
  assert.equal(tipo(seguir(agir(e, 1, 'ver', 2)), 1, 'visao').papel, L)
})
test('Amaldiçoado, Criança Selvagem e Cão-Lobo viram lobo', () => {
  let e = seguir(agir(mesa([L, 'amaldicoado', A, A, A, A]), 0, 'atacar', 1)); assert.ok(vivo(e, 1) && e.jogadores[1].papel === L)
  e = seguir(agir(agir(mesa([L, 'crianca', A, A, A, A, A], 1), 1, 'modelo', 2), 0, 'atacar', 2)); assert.equal(e.jogadores[1].papel, L)
  assert.ok(pode(agir(mesa([L, 'caoLobo', A, A, A, A], 1), 1, 'caminho', L), 1, 'atacar'))
})
test('Ladrão troca a carta e já age', () => {
  const m = mesa([L, 'ladrao', A, A, A], 1); m.jogadores[1].sobras = ['vidente', A]
  const e = agir(m, 1, 'roubar', 'vidente'); assert.ok(pode(e, 1, 'ver')); assert.throws(() => agir(m, 1, 'roubar', L))
})
test('Lobo Júnior leva o marcado', () => {
  const e = seguir(agir(mesa([L, 'loboJunior', A, A, A, A, A]), 1, 'marcar', 2)); assert.ok(!vivo(votar(e, 1, [2, 3, 4, 5]), 2))
})
test('Lobo Pesadelo impede a Vidente na noite seguinte', () => {
  const e = seguir(agir(mesa(['loboPesadelo', 'vidente', A, A, A]), 0, 'assombrar', 1), 3); assert.equal(visao(e, 1).bloqueio, 'pesadelo'); assert.ok(!pode(e, 1, 'ver'))
})
test('Lobo das Sombras: voto dobrado e escondido', () => {
  const e = votar(seguir(agir(mesa(['loboSombras', L, A, A, A, A, A]), 0, 'escurecer')), 2, [0, 1])
  assert.ok(!vivo(e, 2)); assert.ok(!visao(e, 3).eventos.some(x => x.tipo === 'voto'))
})
test('Lobo Berserk atravessa a proteção', () => {
  let e = agir(agir(mesa(['loboBerserk', 'medico', A, A, A, A, A]), 1, 'proteger', 2), 0, 'enfurecer')
  e = seguir(agir(e, 0, 'atacar', 2)); assert.ok(!vivo(e, 1) && !vivo(e, 2))
})
test('Lobo Guardião salva da forca uma vez', () => {
  const e = votar(seguir(agir(mesa([L, 'loboGuardiao', A, A, A, A, A]), 1, 'salvarForca', 0)), 0, [2, 3, 4, 5]); assert.ok(vivo(e, 0)); assert.ok(!pode(e, 1, 'salvarForca'))
})
test('Lacaio conhece os lobos e não conta como lobo', () => {
  const m = mesa([L, 'lacaio', A, A, A]); assert.equal(visao(m, 1).jogadores[0].papel, L); assert.equal(visao(m, 0).jogadores[1].papel, null)
  assert.equal(votar(seguir(m), 0, [2, 3, 4]).vencedor, 'vila')
  assert.deepEqual(seguir(agir(mesa([L, 'lacaio', A]), 0, 'atacar', 2)).vencedores, [0, 1])
})
test('Caçador de Recompensas', () => {
  const m = mesa([L, 'recompensas', A, A, A, A]); m.jogadores[1].presa = 2
  assert.equal(votar(seguir(m), 2, [0, 1, 3]).vencedor, 'recompensas')
  assert.equal(seguir(agir(m, 0, 'atacar', 2)).jogadores[1].papel, 'lacaio')
})
test('Incendiário ignora proteção; Canibal guarda fome', () => {
  let e = seguir(agir(mesa(['incendiario', 'medico', A, A, A, A, A]), 0, 'encharcar', [2, 3]), 3)
  e = seguir(agir(agir(e, 1, 'proteger', 2), 0, 'incendiar')); assert.ok(!vivo(e, 2) && !vivo(e, 3))
  const c = seguir(mesa(['canibal', A, A, A, A, A]), 3); assert.equal(c.jogadores[0].fome, 2)
  const d = seguir(agir(c, 0, 'devorar', [1, 2])); assert.ok(!vivo(d, 1) && !vivo(d, 2)); assert.equal(d.jogadores[0].fome, 1)
})
test('Corruptor cala e mata ao anoitecer', () => {
  let e = seguir(agir(mesa(['corruptor', 'pistoleiro', A, A, A]), 0, 'corromper', 1)); assert.ok(vivo(e, 1) && !pode(e, 1, 'atirar'))
  e = seguir(e); assert.throws(() => aplicar(e, { tipo: 'votar', jogador: 1, alvo: 0 })); assert.ok(!vivo(seguir(e), 1))
})
test('Homem-Bomba atinge o alvo e os vizinhos', () => {
  const e = seguir(agir(mesa(['bomba', A, A, A, A, A, A]), 0, 'plantar', 3), 4); assert.deepEqual([1, 2, 3, 4, 5].map(i => vivo(e, i)), [true, false, false, false, true])
})
test('Lobo Branco trai em noite par e vence sozinho', () => {
  const m = mesa([L, 'loboBranco', A]); assert.equal(visao(m, 0).jogadores[1].papel, L)
  assert.equal(seguir(agir(m, 1, 'trair', 0)).vencedor, 'loboBranco'); m.dia = 3; assert.ok(!pode(m, 1, 'trair'))
})
test('Bandido recruta e depois mata', () => {
  let e = seguir(agir(mesa(['bandido', A, A, A, A, A]), 0, 'recrutar', 1)); assert.equal(e.jogadores[1].papel, 'bandido')
  e = seguir(agir(seguir(e, 2), 1, 'assaltar', 2)); assert.ok(!vivo(e, 2)); assert.equal(seguir(agir(mesa(['bandido', L, A, A, A, A]), 0, 'recrutar', 1)).jogadores[1].papel, L)
})
test('Zumbi: a mordida pega na noite seguinte', () => {
  let e = seguir(agir(mesa(['zumbi', A, A]), 0, 'morder', 1)); assert.equal(e.jogadores[1].papel, A)
  e = seguir(agir(seguir(e, 2), 0, 'morder', 2)); assert.equal(e.jogadores[1].papel, 'zumbi'); assert.equal(seguir(e, 3).vencedor, 'zumbi')
})
test('Seita converte só a vila e cai com o Líder; Flautista encanta', () => {
  let e = seguir(agir(mesa(['seita', A, A, L, A, A, A]), 0, 'converter', 1)); assert.equal(e.jogadores[1].seita, 0)
  assert.equal(tipo(e, 1, 'convertido').de, 0); assert.ok(!vivo(votar(e, 0, [2, 3, 4, 5]), 1))
  assert.equal(seguir(agir(mesa(['seita', L, A, A]), 0, 'converter', 1)).jogadores[1].seita, null)
  e = seguir(agir(mesa(['flautista', A, L]), 0, 'encantar', [1, 2])); assert.equal(e.vencedor, 'flautista')
})
test('todo personagem foi jogado em mesas aleatórias, sem erro, nos dois modos', () => {
  const ids = Object.keys(PAPEIS), usados = new Set(), venceu = {}
  assert.equal(ids.length, 61)
  for (let i = 0; i < 2500; i++) {
    const n = 4 + i % 17, papeis = [L]
    for (let k = 1; k < n; k++) papeis.push(k % 3 ? ids[(i * 13 + k * 17 + (i >> 4)) % ids.length] : A)
    if (papeis.includes('macom')) papeis[papeis.lastIndexOf(A)] = 'macom'
    if (problemasDaMesa(papeis).length) continue
    const e = jogarSozinho(papeis, i, undefined, i % 2 === 0)
    papeis.forEach(p => usados.add(p)); venceu[e.vencedor] = (venceu[e.vencedor] ?? 0) + 1
    assert.ok(e.jogadores.every(j => PAPEIS[j.papel]))
  }
  assert.equal(usados.size, 61); console.log(JSON.stringify(venceu))
})
test('mesa surpresa é sempre válida', () => {
  for (let i = 0; i < 900; i++) { const n = 3 + i % 18, m = mesaSurpresa(n, i); assert.equal(m.length, n); assert.deepEqual(problemasDaMesa(m), []) }
})

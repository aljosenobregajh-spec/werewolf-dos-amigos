// Sala online: etapas, tempo, conversa e, principalmente, o que cada um recebe.
import test from 'node:test'
import assert from 'node:assert/strict'
import { criarSala, entrar, mensagem, conferir, ver, conduz } from '../online/sala.js'
import { PAPEIS, problemasDaMesa } from '../jogo/motor.js'
import { REGRAS } from '../jogo/regras.js'

const tk = i => `token-de-teste-${String(i).padStart(4, '0')}`
function sala(n, papeis) {
  const s = criarSala('ABCDE'), c = { agora: 1e6, semente: 7, ligados: new Set() }
  for (let i = 0; i < n; i++) c.ligados.add(entrar(s, { nome: 'J' + i, token: tk(i) }).pid)
  const m = (i, x) => mensagem(s, tk(i), x, c), v = i => ver(s, tk(i), c)
  if (papeis) m(0, { t: 'papeis', papeis })
  const todos = () => { for (let i = 0; i < n; i++) try { m(i, { t: 'pronto' }) } catch { /* morto ou etapa mudou */ } }
  const quem = p => s.jogo.jogadores.findIndex(j => j.papel === p)
  return { s, c, m, v, todos, quem }
}
const seis = ['lobo', 'vidente', 'medium', 'aldeao', 'aldeao', 'aldeao']

test('entrar: nome repetido, sala cheia, volta com o mesmo token', () => {
  const { s } = sala(3)
  assert.throws(() => entrar(s, { nome: ' j1 ', token: tk(9) }), /apelido/); assert.throws(() => entrar(s, { nome: '', token: tk(9) })); assert.throws(() => entrar(s, { nome: 'X', token: 'a' }))
  assert.equal(entrar(s, { nome: 'Outro', token: tk(1) }).nome, 'J1'); assert.equal(s.pessoas.length, 3)
  for (let i = 3; i < 20; i++) entrar(s, { nome: 'J' + i, token: tk(i) })
  assert.throws(() => entrar(s, { nome: 'X', token: tk(30) }), /20/)
})
test('só quem conduz muda a sala; se cair, outro assume e depois devolve', () => {
  const { s, c, m } = sala(5)
  assert.throws(() => m(1, { t: 'comecar' })); assert.throws(() => m(1, { t: 'config', minutos: 2 })); m(0, { t: 'config', minutos: 2, noite: 45, regras: { voto: 'contagem', x: 1 } })
  assert.equal(s.minutos, 2); assert.equal(s.regras.voto, 'contagem'); assert.ok(!('x' in s.regras))
  c.ligados.delete(1); assert.equal(conduz(s, c.ligados), 2); m(1, { t: 'config', minutos: 3 }); assert.equal(s.minutos, 3); c.ligados.add(1); assert.throws(() => m(1, { t: 'comecar' }))
  assert.throws(() => m(0, { t: 'papeis', papeis: Array(6).fill('lobo') })); assert.throws(() => m(0, { t: 'papeis', papeis: ['constructor'] })); assert.throws(() => m(0, { t: 'toString' }))
})
test('ninguém recebe papel, voto, token ou escolha dos outros', () => {
  const { s, m, v, todos, quem } = sala(6, seis)
  m(0, { t: 'comecar' }); todos(); assert.equal(s.etapa, 'noite')
  const L = quem('lobo'), V = quem('vidente'), alvo = [0, 1, 2, 3, 4, 5].find(i => i !== L && i !== V)
  m(L, { t: 'agir', acao: 'atacar', alvo }); m(V, { t: 'agir', acao: 'ver', alvo: L })
  for (let i = 0; i < 6; i++) {
    const r = v(i), t = JSON.stringify(r)
    assert.ok(!t.includes('token-de')); assert.ok(!/semente|"rng"|sobras/.test(t))
    for (const j of r.v.jogadores) if (j.id !== i) assert.equal(j.papel, null)
    assert.equal(r.v.eventos.some(x => x.tipo === 'visao'), i === V); assert.deepEqual(r.v.votosLobos, i === L ? { [L]: alvo } : {})
  }
  todos(); assert.equal(s.etapa, 'discussao'); todos(); assert.equal(s.etapa, 'votacao')
  const viv = s.jogo.jogadores.filter(j => j.vivo).map(j => j.id), a = viv.find(i => i !== L); m(a, { t: 'votar', alvo: L })
  for (const i of viv) assert.deepEqual(v(i).v.votos, i === a ? { [a]: L } : {})
})
test('na sentença final os papéis ainda estão escondidos; no fim aparecem', () => {
  const { s, c, m, v, todos, quem } = sala(6, seis)
  m(0, { t: 'config', regras: { revelar: 'nada' } }); m(0, { t: 'comecar' }); todos(); todos(); todos()
  const L = quem('lobo'); for (let i = 0; i < 6; i++) if (s.etapa === 'votacao') m(i, { t: 'votar', alvo: i === L ? (L + 1) % 6 : L })
  assert.equal(s.etapa, 'sentenca'); assert.equal(s.jogo.fase, 'fim')
  const r = v((L + 1) % 6); assert.ok(r.v.jogadores.every(j => j.id === (L + 1) % 6 || j.papel === null)); assert.equal(r.v.vencedor, null); assert.ok(!r.v.eventos.some(x => x.para && !x.para.includes((L + 1) % 6)))
  c.agora += 21e3; conferir(s, c.agora); assert.equal(s.etapa, 'fim'); assert.ok(v(0).v.jogadores.every(j => j.papel && j.papelInicial)); assert.equal(v(0).v.vencedor, 'vila')
  m(0, { t: 'sala' }); assert.equal(s.etapa, 'sala'); assert.equal(v(0).v, undefined)
})
test('o tempo avança sozinho; pausa, mais tempo e pular são de quem conduz', () => {
  const { s, c, m } = sala(6, seis); m(0, { t: 'comecar' })
  c.agora += 61e3; assert.ok(conferir(s, c.agora)); assert.equal(s.etapa, 'noite'); c.agora += 59e3; assert.ok(!conferir(s, c.agora)); c.agora += 2e3; conferir(s, c.agora); assert.equal(s.etapa, 'discussao')
  assert.throws(() => m(1, { t: 'pausar' })); m(0, { t: 'pausar' }); c.agora += 1e7; assert.ok(!conferir(s, c.agora)); m(0, { t: 'maisTempo' }); m(0, { t: 'seguir' }); assert.equal(s.prazo - c.agora, 360e3)
  m(0, { t: 'pular' }); assert.equal(s.etapa, 'votacao'); assert.throws(() => m(1, { t: 'agir', acao: 'x', e: 'velha' }), /já passou/)
})
test('a maioria encerra a conversa; sem relógio também', () => {
  const { s, m, todos } = sala(6, seis); m(0, { t: 'config', minutos: 0 }); m(0, { t: 'comecar' }); todos(); todos(); assert.equal(s.prazo, null)
  for (const i of [0, 1, 2]) m(i, { t: 'pronto' }); assert.equal(s.etapa, 'discussao'); m(3, { t: 'pronto' }); assert.equal(s.etapa, 'votacao')
})
test('conversa: lobos e mortos em segredo, Médium anônimo', () => {
  const { s, c, m, v, todos, quem } = sala(6, seis); m(0, { t: 'comecar' }); todos()
  const L = quem('lobo'), M = quem('medium'), V = quem('vidente'), outro = [0, 1, 2, 3, 4, 5].find(i => ![L, M, V].includes(i))
  const falar = (i, texto) => { c.agora += 600; m(i, { t: 'falar', texto }) }, le = (i, t) => v(i).conversa.some(x => x.texto === t)
  falar(L, 'uivo'); assert.ok(le(L, 'uivo') && !le(outro, 'uivo') && !le(M, 'uivo')); assert.throws(() => falar(outro, 'oi'), /não pode falar/)
  m(L, { t: 'agir', acao: 'atacar', alvo: outro }); todos(); assert.equal(s.etapa, 'discussao')
  falar(outro, 'fui morto'); assert.ok(!le(L, 'fui morto') && !le(M, 'fui morto') && le(outro, 'fui morto')); falar(V, '  bom \n dia '); assert.ok(le(L, 'bom dia') && le(outro, 'bom dia'))
  assert.throws(() => m(V, { t: 'falar', texto: 'rápido' }), /Calma/)
  todos(); todos(); if (s.etapa === 'sentenca') todos(); assert.equal(s.etapa, 'noite')
  falar(outro, 'psiu'); assert.ok(le(M, 'psiu') && !le(V, 'psiu')); falar(M, 'quem foi?')
  const x = v(outro).conversa.find(y => y.texto === 'quem foi?'); assert.equal(x.nome, 'Médium'); assert.ok(!JSON.stringify(x).includes('J' + M)); assert.deepEqual(Object.keys(x).sort(), ['canal', 'dia', 'meu', 'n', 'nome', 'texto'])
})
test('mesa secreta: só quem conduz vê os personagens', () => {
  const { m, v } = sala(6, seis); m(0, { t: 'config', regras: { mesaSecreta: true } }); assert.deepEqual(v(0).config.papeis, seis); assert.equal(v(1).config.papeis, null)
  m(0, { t: 'comecar' }); assert.equal(v(1).v.composicao, null)
})
test('quem entra no meio espera; quem sai não trava a partida', () => {
  const { s, c, m, v } = sala(6, seis); m(0, { t: 'comecar' }); c.ligados.add(entrar(s, { nome: 'Tarde', token: tk(6) }).pid)
  assert.equal(v(6).v, undefined); assert.ok(v(6).pessoas.at(-1).fora); assert.equal(v(6).canal, null); assert.throws(() => m(6, { t: 'pronto' }), /próxima/)
  m(5, { t: 'sair' }); assert.equal(v(5), null); for (let i = 0; i < 5; i++) m(i, { t: 'pronto' }); assert.equal(s.etapa, 'noite'); assert.equal(s.assentos.length, 6)
  m(0, { t: 'sair' }); assert.equal(s.dono, 2); assert.throws(() => m(2, { t: 'remover', pid: 4 })); m(1, { t: 'encerrar' }); assert.equal(v(1).pessoas.length, 5)
})
test('partidas completas ao acaso, com lixo no meio, sem vazar segredo', () => {
  const ids = Object.keys(PAPEIS), fins = {}
  for (let k = 0; k < 160; k++) {
    let a = k * 7919 + 3; const rnd = n => { a = (a * 1103515245 + 12345) % 2147483648; return Math.floor(a / 2147483648 * n) }
    const n = 5 + k % 12, papeis = ['lobo']; while (papeis.length < n) papeis.push(rnd(3) ? ids[rnd(ids.length)] : 'aldeao')
    if (problemasDaMesa(papeis).length) continue
    const { s, c, m, v } = sala(n, papeis); m(0, { t: 'config', minutos: k % 4, regras: Object.fromEntries(Object.entries(REGRAS).map(([x, r]) => [x, r.opcoes[rnd(r.opcoes.length)][0]])) }); m(0, { t: 'comecar' })
    let passos = 0
    while (s.etapa !== 'fim') {
      assert.ok(++passos < 4000, 'não termina')
      const i = rnd(n), r = v(i), tenta = x => { try { m(i, x) } catch (e) { assert.equal(e.name === 'TypeError' || e.name === 'RangeError', false, e.stack) } }
      for (const j of r.v.jogadores) if (j.papel && j.id !== i && !j.publico) assert.ok(['lobos', 'solo', 'vila'].includes(PAPEIS[j.papel].time) && (r.v.papel === 'lacaio' || PAPEIS[r.v.papel].matilha || ['macom', 'bandido', 'zumbi'].includes(r.v.papel)))
      for (const x of r.v.eventos) assert.ok(!x.para || x.para.includes(i), x.tipo)
      const q = rnd(12)
      if (q === 0) tenta({ t: 'agir', acao: ['ver', 'atacar', '__proto__', 'revelar'][rnd(4)], alvo: [null, -1, 99, 'lobo', [1, 1], {}][rnd(6)] })
      else if (q === 1) tenta({ t: 'falar', texto: 'oi' })
      else if (q === 2) { c.agora += 40e3; conferir(s, c.agora) }
      else if (r.v.acoes.length && q < 8) { const x = r.v.acoes[rnd(r.v.acoes.length)], l = x.alvos ?? []; tenta({ t: 'agir', acao: x.tipo, alvo: x.opcoes ? x.opcoes[0] : !x.alvos ? undefined : x.n ? [l[rnd(l.length)], l[rnd(l.length)]] : l[rnd(l.length)] }) }
      else if (s.etapa === 'votacao') tenta({ t: 'votar', alvo: rnd(n) }); else tenta({ t: 'pronto', e: r.e })
      c.agora += 700
    }
    fins[s.jogo.vencedor] = (fins[s.jogo.vencedor] ?? 0) + 1
  }
  assert.ok(Object.keys(fins).length > 3); console.log(JSON.stringify(fins))
})

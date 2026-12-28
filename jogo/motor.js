// Regras do jogo. Sem tela, sem rede e sem bots: recebe estado + ação, devolve novo estado.

export const PAPEIS = {
  aldeao: { nome: 'Aldeão', time: 'vila', aura: 'boa', pontos: 1, texto: 'Sem poder: conversa e vota.' },
  vidente: { nome: 'Vidente', time: 'vila', aura: 'boa', pontos: 7, texto: 'A cada noite descobre o papel de 1 jogador.' },
  videnteAura: { nome: 'Vidente de Aura', time: 'vila', aura: 'boa', pontos: 3, texto: 'A cada noite descobre se a aura de 1 jogador é boa, má ou desconhecida.' },
  medico: { nome: 'Médico', time: 'vila', aura: 'boa', pontos: 4, texto: 'A cada noite protege 1 jogador. Não pode ser ele mesmo nem o mesmo da noite anterior.' },
  bruxa: { nome: 'Bruxa', time: 'vila', aura: 'desconhecida', pontos: 4, texto: '1 poção que protege (só é gasta se a pessoa for atacada) e 1 veneno, proibido na 1ª noite.' },
  cacador: { nome: 'Caçador', time: 'vila', aura: 'boa', pontos: 3, texto: 'Marca alguém. Se o Caçador morrer, o marcado morre junto.' },
  prefeito: { nome: 'Prefeito', time: 'vila', aura: 'boa', pontos: 2, texto: 'De dia pode se revelar; daí em diante o voto dele vale 2.' },
  medium: { nome: 'Médium', time: 'vila', aura: 'desconhecida', pontos: 4, texto: 'Ouve os mortos à noite e pode reviver 1 pessoa da vila, uma vez.' },
  pistoleiro: { nome: 'Pistoleiro', time: 'vila', aura: 'desconhecida', pontos: 5, texto: '2 balas, no máximo 1 por dia. O primeiro tiro revela quem ele é.' },
  lobo: { nome: 'Lobisomem', time: 'lobos', aura: 'ma', pontos: -6, texto: 'À noite vota com a alcateia em quem atacar.' },
  loboAlfa: { nome: 'Lobo Alfa', time: 'lobos', aura: 'desconhecida', pontos: -7, texto: 'Lobo cujo voto noturno vale 2.' },
  loboVidente: { nome: 'Lobo Vidente', time: 'lobos', aura: 'ma', pontos: -8, texto: 'A cada noite descobre 1 papel, mas não vota no ataque. Pode abrir mão disso e virar Lobisomem (automático se for o último lobo).' },
  bobo: { nome: 'Bobo', time: 'solo', aura: 'desconhecida', pontos: -2, texto: 'Vence sozinho se for executado na votação.' },
  assassino: { nome: 'Assassino em Série', time: 'solo', aura: 'desconhecida', pontos: -6, texto: 'Mata 1 por noite e é imune aos lobos. Vence se restar só ele, ou ele e mais um.' },
}

export const OBJETIVO = {
  vila: 'Vence quando não restar nenhum lobo nem o Assassino.',
  lobos: 'Vence quando os lobos forem metade dos vivos ou mais, com o Assassino morto.',
}

export const MIN_JOGADORES = 3
export const MAX_JOGADORES = 20
// Em mesas pequenas ninguém ataca na 1ª noite; senão a partida acabaria antes do 1º dia.
export const MESA_PEQUENA = 4
const MAX_FALAS_DIA = 8
const MAX_CICLOS_SEM_MORTE = 3

export const ehLobo = papel => PAPEIS[papel]?.time === 'lobos'
export const somaPontos = papeis => papeis.reduce((s, p) => s + PAPEIS[p].pontos, 0)

/** Mesa pronta para qualquer quantidade de jogadores. */
export function mesaPadrao(n) {
  // composições escolhidas por simulação (npm run simular)
  const mesas = {
    3: ['lobo'],
    4: ['lobo', 'cacador'],
    5: ['lobo', 'vidente'],
    6: ['lobo', 'vidente', 'cacador'],
    7: ['lobo', 'lobo', 'vidente', 'medico'],
    8: ['lobo', 'lobo', 'vidente', 'medico'],
    9: ['lobo', 'lobo', 'vidente', 'cacador', 'bobo'],
    10: ['lobo', 'lobo', 'loboAlfa', 'vidente', 'medico', 'cacador'],
    11: ['lobo', 'lobo', 'loboAlfa', 'vidente', 'cacador', 'bobo'],
    12: ['lobo', 'lobo', 'loboAlfa', 'vidente', 'cacador', 'bobo'],
    13: ['lobo', 'lobo', 'loboAlfa', 'loboVidente', 'vidente', 'medico', 'bruxa', 'cacador'],
    14: ['lobo', 'lobo', 'lobo', 'loboAlfa', 'loboVidente', 'vidente', 'medico', 'bruxa', 'cacador', 'prefeito'],
    15: ['lobo', 'lobo', 'loboAlfa', 'loboVidente', 'vidente', 'medico', 'bruxa', 'cacador', 'assassino'],
    16: ['lobo', 'lobo', 'lobo', 'loboAlfa', 'loboVidente', 'vidente', 'medico', 'bruxa', 'cacador', 'prefeito', 'medium', 'assassino'],
  }
  const base = [...(mesas[Math.min(n, 16)] ?? mesas[3])]
  if (n >= 19) base.push('lobo')
  while (base.length < n) base.push('aldeao')
  return base
}

/** Devolve a lista de problemas da mesa; vazia = pode jogar. */
export function problemasDaMesa(papeis) {
  const p = []
  if (papeis.length < MIN_JOGADORES) p.push(`São necessários pelo menos ${MIN_JOGADORES} jogadores.`)
  if (papeis.length > MAX_JOGADORES) p.push(`O máximo é ${MAX_JOGADORES} jogadores.`)
  const lobos = papeis.filter(ehLobo).length
  if (!lobos && !papeis.includes('assassino')) p.push('Falta uma ameaça: coloque ao menos 1 lobo ou o Assassino.')
  if (!papeis.some(x => PAPEIS[x].time === 'vila')) p.push('Falta alguém da vila.')
  if (!papeis.includes('assassino') && lobos * 2 >= papeis.length) p.push('Lobos demais: eles já começariam vencendo.')
  return p
}

// ---------- sorteio com semente ----------

export function criarRng(semente) {
  let a = semente >>> 0
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  f.posicao = () => a
  return f
}
export function embaralhar(lista, rng) {
  const l = [...lista]
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(rng() * (i + 1))
    ;[l[i], l[k]] = [l[k], l[i]]
  }
  return l
}
function sortear(e, lista) {
  const rng = criarRng(e.rng)
  const x = lista[Math.floor(rng() * lista.length)]
  e.rng = rng.posicao()
  return x
}

// ---------- criação ----------

/** `verNaHora`: a Vidente recebe a resposta ao escolher, sem poder trocar (celular passado de mão em mão). */
export function criarPartida({ nomes, papeis, semente, verNaHora = false }) {
  const erros = problemasDaMesa(papeis)
  if (nomes.length !== papeis.length) erros.push('Quantidade de nomes diferente da de papéis.')
  if (erros.length) throw new Error(erros.join(' '))
  const rng = criarRng(semente)
  const sorteados = embaralhar(papeis, rng)
  const e = {
    semente, verNaHora, rng: rng.posicao(), composicao: [...papeis], fase: 'noite', dia: 1,
    jogadores: nomes.map((nome, id) => ({
      id, nome, papel: sorteados[id], papelInicial: sorteados[id], vivo: true, revelado: false,
      pocao: true, veneno: true, balas: 2, atirouNoDia: 0, reviveu: false, marcado: null, protegeu: null,
    })),
    noite: {}, votos: {}, eventos: [], semMorte: 0, mortesNoCiclo: 0, vencedor: null, vencedores: [],
  }
  anotar(e, { tipo: 'fase', fase: 'noite' })
  ajustarLoboVidente(e)
  return e
}

export const vivos = e => e.jogadores.filter(j => j.vivo)
/** `para`: ausente = todos; lista = só esses jogadores. */
const anotar = (e, ev) => e.eventos.push({ dia: e.dia, quando: e.fase, ...ev })
const idsLobos = e => e.jogadores.filter(j => ehLobo(j.papel)).map(j => j.id)

// ---------- o que cada um pode fazer ----------

export function acoesDisponiveis(e, id) {
  const j = e.jogadores[id]
  if (!j?.vivo || e.fase === 'fim') return []
  const outros = vivos(e).filter(x => x.id !== id).map(x => x.id)
  const presas = vivos(e).filter(x => !ehLobo(x.papel)).map(x => x.id)
  const semAtaque = e.dia === 1 && e.jogadores.length <= MESA_PEQUENA
  const a = []
  const add = (tipo, rotulo, alvos) => { if (!alvos || alvos.length) a.push({ tipo, rotulo, alvos: alvos ?? null }) }
  if (e.fase === 'noite') {
    const jaViu = e.verNaHora && e.noite[id]?.ver !== undefined
    if (j.papel === 'vidente' && !jaViu) add('ver', 'Descobrir o papel de', outros)
    if (j.papel === 'videnteAura' && !jaViu) add('ver', 'Descobrir a aura de', outros)
    if (j.papel === 'medico') add('proteger', 'Proteger', outros.filter(x => x !== j.protegeu))
    if (j.papel === 'bruxa' && j.pocao) add('pocao', 'Dar a poção de proteção a', outros)
    if (j.papel === 'bruxa' && j.veneno && e.dia > 1) add('veneno', 'Envenenar', outros)
    if (j.papel === 'medium' && !j.reviveu) {
      add('reviver', 'Reviver', e.jogadores.filter(x => !x.vivo && PAPEIS[x.papel].time === 'vila').map(x => x.id))
    }
    if ((j.papel === 'lobo' || j.papel === 'loboAlfa') && !semAtaque) add('atacar', 'Votar no ataque a', presas)
    if (j.papel === 'loboVidente' && !jaViu) {
      add('ver', 'Descobrir o papel de', presas)
      add('renunciar', 'Abrir mão do poder e virar Lobisomem', null)
    }
    if (j.papel === 'assassino' && !semAtaque) add('matar', 'Matar', outros)
  }
  if (e.fase === 'discussao') {
    if (j.papel === 'prefeito' && !j.revelado) add('revelar', 'Revelar que sou o Prefeito', null)
    if (j.papel === 'pistoleiro' && j.balas > 0 && j.atirouNoDia !== e.dia) add('atirar', 'Atirar em', outros)
  }
  if (j.papel === 'cacador' && (e.fase === 'noite' || e.fase === 'discussao')) add('marcar', 'Marcar para levar junto', outros)
  return a
}

/** Onde a fala de alguém é ouvida agora: 'todos', 'mortos' ou null (não pode falar). */
export function canalDeFala(e, id) {
  const j = e.jogadores[id]
  if (e.fase === 'discussao' && j.vivo) return 'todos'
  if (e.fase === 'noite' && (!j.vivo || j.papel === 'medium')) return 'mortos'
  return null
}

// ---------- aplicar ação ----------

export function aplicar(estado, acao) {
  const e = structuredClone(estado)
  aplicarEm(e, acao)
  return e
}

/** Igual a `aplicar`, mas altera o próprio objeto (usado na simulação, por velocidade). */
export function aplicarEm(e, acao) {
  if (e.fase === 'fim') throw new Error('A partida já acabou.')
  if (acao.tipo === 'avancar') return avancar(e)
  const j = e.jogadores[acao.jogador]
  if (!j) throw new Error('Jogador inexistente.')
  if (acao.tipo === 'agir') return agir(e, j, acao)
  if (acao.tipo === 'falar') return falar(e, j, acao.fala)
  if (acao.tipo === 'votar') return votar(e, j, acao.alvo)
  throw new Error(`Ação desconhecida: ${acao.tipo}`)
}

function agir(e, j, { acao, alvo }) {
  const op = acoesDisponiveis(e, j.id).find(a => a.tipo === acao)
  if (!op) throw new Error(`${j.nome} não pode fazer "${acao}" agora.`)
  if (alvo == null && op.alvos) { // desistir da escolha
    if (acao === 'marcar') j.marcado = null
    else if (e.noite[j.id]) delete e.noite[j.id][acao]
    return
  }
  if (op.alvos && !op.alvos.includes(alvo)) throw new Error('Alvo inválido.')
  if (acao === 'marcar') { j.marcado = alvo; return }
  if (acao === 'renunciar') { virarLobo(e, j); return }
  if (acao === 'revelar') { j.revelado = true; anotar(e, { tipo: 'prefeito', de: j.id }); return }
  if (acao === 'atirar') {
    j.balas--; j.atirouNoDia = e.dia; j.revelado = true
    anotar(e, { tipo: 'tiro', de: j.id, alvo })
    matar(e, [{ id: alvo, causa: 'tiro' }])
    verificarFim(e)
    return
  }
  ;(e.noite[j.id] ??= {})[acao] = alvo
  if (acao === 'ver' && e.verNaHora) anotarVisao(e, j, e.jogadores[alvo])
}

function falar(e, j, fala) {
  const canal = canalDeFala(e, j.id)
  if (!canal) throw new Error(`${j.nome} não pode falar agora.`)
  const alvoOk = Number.isInteger(fala.alvo) && !!e.jogadores[fala.alvo]
  const ok = {
    sou: () => !!PAPEIS[fala.papel],
    vi: () => alvoOk && (!!PAPEIS[fala.papel] || ['boa', 'ma', 'desconhecida'].includes(fala.aura)),
    desconfio: () => alvoOk, defendo: () => alvoOk, pergunta: () => alvoOk, motivo: () => alvoOk,
  }[fala.tipo]?.()
  if (!ok) throw new Error('Fala inválida.')
  const ditas = e.eventos.filter(v => v.tipo === 'fala' && v.dia === e.dia && v.quando === e.fase && v.de === j.id).length
  if (ditas >= MAX_FALAS_DIA) throw new Error('Limite de falas nesta fase.')
  const ev = { tipo: 'fala', de: j.id, fala }
  if (canal === 'mortos') ev.para = e.jogadores.filter(x => !x.vivo || x.papel === 'medium').map(x => x.id)
  anotar(e, ev)
}

function votar(e, j, alvo) {
  if (e.fase !== 'votacao' || !j.vivo) throw new Error(`${j.nome} não pode votar agora.`)
  if (alvo == null) { delete e.votos[j.id]; return }
  if (alvo === j.id || !e.jogadores[alvo]?.vivo) throw new Error('Voto inválido.')
  e.votos[j.id] = alvo
}

function avancar(e) {
  if (e.fase === 'noite') return resolverNoite(e)
  if (e.fase === 'discussao') { e.fase = 'votacao'; e.votos = {}; anotar(e, { tipo: 'fase', fase: 'votacao' }); return }
  if (e.fase === 'votacao') return resolverVotacao(e)
}

// ---------- noite ----------

function anotarVisao(e, quem, alvo) {
  const achado = quem.papel === 'videnteAura' ? { aura: PAPEIS[alvo.papel].aura } : { papel: alvo.papel }
  anotar(e, { tipo: 'visao', de: quem.id, alvo: alvo.id, ...achado, para: ehLobo(quem.papel) ? idsLobos(e) : [quem.id] })
}

function resolverNoite(e) {
  const J = e.jogadores
  const escolha = (papel, acao) => vivos(e)
    .filter(j => j.papel === papel && e.noite[j.id]?.[acao] !== undefined)
    .map(j => ({ quem: j, alvo: J[e.noite[j.id][acao]] }))
  const segredo = dados => anotar(e, { tipo: 'segredo', para: [], ...dados })

  // proteções
  const protegidos = new Set()
  for (const j of vivos(e)) j.protegeu = null
  for (const { quem, alvo } of escolha('medico', 'proteger')) { protegidos.add(alvo.id); quem.protegeu = alvo.id; segredo({ acao: 'proteger', de: quem.id, alvo: alvo.id }) }
  const pocoes = new Map(escolha('bruxa', 'pocao').map(({ quem, alvo }) => [alvo.id, quem]))

  // investigações: enxergam o estado do início da noite
  if (!e.verNaHora) for (const p of ['vidente', 'videnteAura', 'loboVidente']) {
    for (const { quem, alvo } of escolha(p, 'ver')) anotarVisao(e, quem, alvo)
  }

  // ataques
  const mortes = []
  const atacar = (alvo, causa, de) => {
    if (causa === 'lobos' && alvo.papel === 'assassino') { segredo({ acao: 'imune', alvo: alvo.id }); return false }
    if (protegidos.has(alvo.id)) { segredo({ acao: 'salvo', alvo: alvo.id, por: 'medico' }); return false }
    if (pocoes.has(alvo.id)) {
      const bruxa = pocoes.get(alvo.id)
      if (bruxa.pocao) anotar(e, { tipo: 'pocaoUsada', alvo: alvo.id, para: [bruxa.id] })
      bruxa.pocao = false
      return false
    }
    mortes.push({ id: alvo.id, causa, de })
    return true
  }
  for (const { quem, alvo } of escolha('assassino', 'matar')) atacar(alvo, 'assassino', quem.id)
  const votos = new Map()
  for (const { alvo } of escolha('lobo', 'atacar')) votos.set(alvo.id, (votos.get(alvo.id) ?? 0) + 1)
  for (const { alvo } of escolha('loboAlfa', 'atacar')) votos.set(alvo.id, (votos.get(alvo.id) ?? 0) + 2)
  if (votos.size) {
    const max = Math.max(...votos.values())
    const presa = J[sortear(e, [...votos].filter(([, v]) => v === max).map(([id]) => id))]
    if (!atacar(presa, 'lobos')) anotar(e, { tipo: 'ataqueFalhou', alvo: presa.id, para: idsLobos(e) })
  }
  for (const { quem, alvo } of escolha('bruxa', 'veneno')) { quem.veneno = false; mortes.push({ id: alvo.id, causa: 'veneno', de: quem.id }) }
  const revividos = escolha('medium', 'reviver')

  e.noite = {}
  e.fase = 'discussao'
  anotar(e, { tipo: 'fase', fase: 'discussao' })
  if (!matar(e, mortes)) anotar(e, { tipo: 'ninguemMorreu' })
  for (const { quem, alvo } of revividos) {
    quem.reviveu = true
    if (alvo.vivo) continue
    alvo.vivo = true
    anotar(e, { tipo: 'reviveu', alvo: alvo.id })
  }
  verificarFim(e)
}

/** Mata todos de uma vez e segue as mortes em cadeia. Devolve quantos morreram. */
function matar(e, lista) {
  let total = 0
  while (lista.length) {
    const cadeia = []
    for (const { id, causa, de } of lista) {
      const j = e.jogadores[id]
      if (!j.vivo) continue
      j.vivo = false; j.revelado = true
      total++
      const publica = ['voto', 'tiro', 'cacador'].includes(causa) ? causa : 'noite'
      anotar(e, { tipo: 'morte', alvo: id, papel: j.papel, causa: publica })
      if (publica === 'noite') anotar(e, { tipo: 'segredo', acao: 'morte', alvo: id, causa, de, para: [] })
      if (j.papel === 'cacador' && j.marcado != null) cadeia.push({ id: j.marcado, causa: 'cacador', de: id })
    }
    lista = cadeia
  }
  e.mortesNoCiclo += total
  ajustarLoboVidente(e)
  return total
}

function virarLobo(e, j) {
  j.papel = 'lobo'
  delete e.noite[j.id]
  anotar(e, { tipo: 'virouLobo', de: j.id, para: idsLobos(e) })
}
function ajustarLoboVidente(e) {
  const l = vivos(e).filter(j => ehLobo(j.papel))
  if (l.length && l.every(j => j.papel === 'loboVidente')) virarLobo(e, l[0])
}

// ---------- votação ----------

export const pesoDoVoto = j => (j.papel === 'prefeito' && j.revelado ? 2 : 1)

function resolverVotacao(e) {
  const total = new Map()
  for (const j of vivos(e)) {
    const alvo = e.votos[j.id]
    anotar(e, { tipo: 'voto', de: j.id, alvo: alvo ?? null })
    if (alvo !== undefined) total.set(alvo, (total.get(alvo) ?? 0) + pesoDoVoto(j))
  }
  const max = Math.max(0, ...total.values())
  const lideres = [...total].filter(([, v]) => v === max).map(([id]) => id)
  if (lideres.length === 1 && max >= vivos(e).length / 2) {
    const alvo = e.jogadores[lideres[0]]
    const eraBobo = alvo.papel === 'bobo'
    anotar(e, { tipo: 'executado', alvo: alvo.id, votos: max })
    matar(e, [{ id: alvo.id, causa: 'voto' }])
    if (eraBobo) return encerrar(e, 'bobo', [alvo.id])
  } else anotar(e, { tipo: 'semExecucao', empate: lideres.length > 1 })
  if (verificarFim(e)) return
  e.semMorte = e.mortesNoCiclo ? 0 : e.semMorte + 1
  e.mortesNoCiclo = 0
  if (e.semMorte >= MAX_CICLOS_SEM_MORTE) return encerrar(e, 'empate', [])
  e.dia++
  e.fase = 'noite'
  e.votos = {}
  anotar(e, { tipo: 'fase', fase: 'noite' })
}

// ---------- vitória ----------

function verificarFim(e) {
  const v = vivos(e)
  const lobos = v.filter(j => ehLobo(j.papel))
  const assassinos = v.filter(j => j.papel === 'assassino')
  const doTime = t => e.jogadores.filter(j => PAPEIS[j.papel].time === t).map(j => j.id)
  if (!v.length) return encerrar(e, 'empate', [])
  if (assassinos.length === 1 && v.length <= 2) return encerrar(e, 'assassino', [assassinos[0].id])
  if (assassinos.length) return false
  if (lobos.length && lobos.length * 2 >= v.length) return encerrar(e, 'lobos', doTime('lobos'))
  if (!lobos.length) {
    if (v.some(j => PAPEIS[j.papel].time === 'vila')) return encerrar(e, 'vila', doTime('vila'))
    return encerrar(e, 'empate', [])
  }
  return false
}
function encerrar(e, vencedor, vencedores) {
  e.fase = 'fim'; e.vencedor = vencedor; e.vencedores = vencedores
  anotar(e, { tipo: 'fim', vencedor })
  return true
}

// ---------- visão de cada jogador ----------

/** Só o que o jogador `id` pode saber. Tela e bots devem usar isto, nunca o estado. */
export function visao(e, id) {
  const eu = e.jogadores[id]
  const fim = e.fase === 'fim'
  const souLobo = ehLobo(eu.papel)
  return {
    eu: id, nome: eu.nome, papel: eu.papel, vivo: eu.vivo, dia: e.dia, fase: e.fase,
    composicao: e.composicao, vencedor: e.vencedor, vencedores: e.vencedores,
    jogadores: e.jogadores.map(j => ({
      id: j.id, nome: j.nome, vivo: j.vivo,
      papel: fim || j.id === id || j.revelado || (souLobo && ehLobo(j.papel)) ? j.papel : null,
      publico: fim || j.revelado,
    })),
    eventos: e.eventos.filter(v => fim || !v.para || v.para.includes(id)),
    recursos: { pocao: eu.pocao, veneno: eu.veneno, balas: eu.balas, reviveu: eu.reviveu, marcado: eu.marcado },
    escolhas: { ...e.noite[id] },
    votos: { ...e.votos },
    votosLobos: souLobo && e.fase === 'noite'
      ? Object.fromEntries(e.jogadores.filter(j => ehLobo(j.papel) && e.noite[j.id]?.atacar !== undefined).map(j => [j.id, e.noite[j.id].atacar]))
      : {},
    acoes: acoesDisponiveis(e, id),
    canal: canalDeFala(e, id),
  }
}

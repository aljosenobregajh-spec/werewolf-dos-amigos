// Regras do jogo. Sem tela, sem rede e sem bots: recebe estado + ação, devolve novo estado.

import { PAPEIS, ehLobo, ehMatilha, ehAmeaca } from './papeis.js'
import { comRegras } from './regras.js'
export { PAPEIS, BASICOS, OBJETIVO, objetivo, ehLobo, ehMatilha, ehAmeaca } from './papeis.js'

export const MIN_JOGADORES = 3
export const MAX_JOGADORES = 20
// Em mesas pequenas ninguém ataca na 1ª noite; senão a partida acabaria antes do 1º dia.
export const MESA_PEQUENA = 4
const MAX_FALAS_DIA = 8
const MAX_CICLOS_SEM_MORTE = 3

const FOME_MAXIMA = 5
const SEITA_MAXIMA = 5
const SO_SOZINHO = ['assassino', 'incendiario', 'corruptor', 'canibal', 'bomba', 'loboBranco'] // vencem com no máximo 2 vivos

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

/** Mesma mesa, com personagens trocados por outros do mesmo time e de força parecida. */
export function mesaSurpresa(n, semente) {
  const rng = criarRng(semente)
  for (let t = 0; t < 40; t++) {
    const mesa = [], grupo = id => (ehLobo(id) ? 'lobo' : ehAmeaca(id) ? 'ameaca' : PAPEIS[id].time)
    for (const id of mesaPadrao(n)) {
      const outros = Object.keys(PAPEIS).filter(x => x !== 'macom' && !mesa.includes(x) && grupo(x) === grupo(id) && Math.abs(PAPEIS[x].pontos - PAPEIS[id].pontos) <= 2)
      mesa.push(outros.length && rng() < 0.6 ? outros[Math.floor(rng() * outros.length)] : id)
    }
    if (!problemasDaMesa(mesa).length) return mesa
  }
  return mesaPadrao(n)
}

/** Devolve a lista de problemas da mesa; vazia = pode jogar. */
export function problemasDaMesa(papeis) {
  const p = []
  if (papeis.length < MIN_JOGADORES) p.push(`São necessários pelo menos ${MIN_JOGADORES} jogadores.`)
  if (papeis.length > MAX_JOGADORES) p.push(`O máximo é ${MAX_JOGADORES} jogadores.`)
  const lobos = papeis.filter(ehLobo).length, outras = papeis.filter(x => ehAmeaca(x) && !ehLobo(x))
  if (!lobos && !outras.length) p.push('Falta uma ameaça: ponha ao menos um lobo ou um solitário perigoso.')
  if (!papeis.some(x => PAPEIS[x].time === 'vila')) p.push('Falta alguém da vila.')
  if (!outras.length && lobos * 2 >= papeis.length) p.push('Lobos demais: eles já começariam vencendo.')
  if (!lobos && outras.every(x => x === 'bandido') && outras.length * 2 >= papeis.length && outras.length) p.push('Bandidos demais: eles já começariam vencendo.')
  if (papeis.filter(x => x === 'macom').length === 1) p.push('Um Maçom sozinho não conhece ninguém: ponha dois ou mais.')
  if (!lobos && !papeis.includes('loboBranco') && papeis.some(x => PAPEIS[x].humano)) p.push('Lacaio e Feiticeira precisam de um lobo na mesa.')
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
export function criarPartida({ nomes, papeis, semente, verNaHora = false, regras }) {
  const erros = problemasDaMesa(papeis)
  if (nomes.length !== papeis.length) erros.push('Quantidade de nomes diferente da de papéis.')
  if (erros.length) throw new Error(erros.join(' '))
  const rng = criarRng(semente)
  const sorteados = embaralhar(papeis, rng)
  const e = {
    semente, verNaHora, regras: comRegras(regras), turno: 1, candidatos: null, rng: rng.posicao(), composicao: [...papeis], fase: 'noite', dia: 1,
    jogadores: nomes.map((nome, id) => ({
      id, nome, papel: sorteados[id], papelInicial: sorteados[id], vivo: true, revelado: false,
      pocao: true, veneno: true, balas: 2, atirouNoDia: 0, reviveu: false, marcado: null, protegeu: null,
      flechas: 2, mira: null, agua: true, algema: true, faro: true, golpes: 0, briga: true, resistencia: true,
      pesadelos: 2, sombras: true, furia: true, guarda: true, salva: null, fome: 1, armadilha: null, bomba: null,
      presa: null, modelo: null, sobras: null, par: [], seita: null, encantadoPor: [], oleo: [], mordido: null,
      preso: 0, presoPor: null, pesadelo: 0, disfarce: 0, corrompido: 0, ferido: 0, corvo: 0, semVoto: false,
    })),
    noite: {}, votos: {}, eventos: [], semMorte: 0, mortesNoCiclo: 0, vencedor: null, vencedores: [],
    vilaSemPoder: false, lobosDoentes: 0, presaDupla: 0, sombras: 0,
  }
  for (const j of e.jogadores) preparar(e, j)
  anotar(e, { tipo: 'fase', fase: 'noite' })
  ajustarLoboVidente(e)
  return e
}

export const vivos = e => e.jogadores.filter(j => j.vivo)
/** `para`: ausente = todos; lista = só esses jogadores. */
const anotar = (e, ev) => e.eventos.push({ dia: e.dia, quando: e.fase, ...ev })
const idsLobos = e => e.jogadores.filter(j => ehMatilha(j.papel)).map(j => j.id)
const segredo = (e, dados) => anotar(e, { tipo: 'segredo', para: [], ...dados })
const avisar = (e, j, tipo, dados = {}) => anotar(e, { tipo, para: [j.id], ...dados })

/** O que alguns papéis recebem ao começar (ou ao serem roubados pelo Ladrão). */
function preparar(e, j) {
  if (j.papel === 'recompensas') {
    j.presa = sortear(e, vivos(e).filter(x => x.id !== j.id && PAPEIS[x.papel].time === 'vila').map(x => x.id)) ?? null
    if (j.presa === null) j.papel = 'lacaio'
  }
  if (j.papel === 'ladrao') {
    const opcoes = [...new Set(e.composicao)].filter(x => x !== 'ladrao' && x !== 'macom')
    j.sobras = []
    for (let k = 0; k < 2 && opcoes.length; k++) j.sobras.push(opcoes.splice(opcoes.indexOf(sortear(e, opcoes)), 1)[0])
  }
}

/** Os dois vizinhos vivos na roda, na ordem em que os nomes foram postos. */
function vizinhos(e, id) {
  const l = vivos(e).map(j => j.id).filter(x => x !== id)
  if (l.length <= 2) return l
  return [l.filter(x => x < id).at(-1) ?? l.at(-1), l.find(x => x > id) ?? l[0]]
}

/** Como a pessoa parece para quem investiga. */
function aparencia(e, j) {
  if (j.papel === 'licano' || j.papel === 'loboBranco' || j.disfarce === e.dia) return 'lobo'
  return j.papel
}
export const bloqueado = (e, j) => (e.fase !== 'noite' ? null : j.preso === e.dia ? 'preso' : j.pesadelo === e.dia ? 'pesadelo' : null)
/** No primeiro dia a vila pode ter combinado de só conversar. */
export const semForcaHoje = e => e.regras.semForca && e.dia === 1
const noiteSemAtaque = e => e.dia === 1 && (e.regras.noiteCalma || e.jogadores.length <= MESA_PEQUENA)
export const podeVotar = (e, j) => !semForcaHoje(e) && j.vivo && !j.semVoto && j.corrompido !== e.dia

// ---------- o que cada um pode fazer ----------

export function acoesDisponiveis(e, id) {
  const j = e.jogadores[id]
  if (!j?.vivo || e.fase === 'fim' || bloqueado(e, j)) return []
  const P = PAPEIS[j.papel]
  if (P.time === 'vila' && e.vilaSemPoder) return []
  const todos = vivos(e).map(x => x.id), outros = todos.filter(x => x !== id)
  const semAtaque = noiteSemAtaque(e)
  const feitas = e.noite[id] ?? {}
  const a = []
  // extra.n = quantos alvos no máximo; extra.min = no mínimo; extra.opcoes = escolha que não é de pessoas
  const add = (tipo, rotulo, alvos, extra = {}) => {
    if (alvos && alvos.length < (extra.min ?? 1)) return
    a.push({ tipo, rotulo, alvos: alvos ?? null, ...extra })
  }
  const investigar = (tipo, rotulo, alvos, extra) => { if (!e.verNaHora || feitas[tipo] === undefined) add(tipo, rotulo, alvos, extra) }
  if (e.fase === 'noite') {
    const presas = vivos(e).filter(x => !ehMatilha(x.papel)).map(x => x.id)
    const outrosDoPapel = outros.filter(x => e.jogadores[x].papel !== j.papel)
    if (P.ataca && !semAtaque && e.lobosDoentes !== e.dia) {
      add('atacar', 'Votar no ataque a', presas)
      if (e.presaDupla === e.dia && presas.length > 1) add('atacar2', 'Segunda vítima', presas)
    }
    ;({
      vidente: () => investigar('ver', 'Descobrir o papel de', outros),
      videnteAura: () => investigar('ver', 'Descobrir a aura de', outros),
      detetive: () => investigar('comparar', 'Comparar', outros, { n: 2, min: 2 }),
      raposa: () => { if (j.faro) investigar('farejar', 'Farejar', outros) },
      menina: () => investigar('espiar', 'Espiar a alcateia', null),
      feiticeira: () => investigar('procurar', 'Perguntar se é a Vidente', outros),
      medico: () => add('proteger', 'Proteger', (e.regras.medicoASi ? todos : outros).filter(x => x !== j.protegeu)),
      defensor: () => add('proteger', 'Proteger', todos.filter(x => x !== j.protegeu)),
      guardaCostas: () => add('proteger', 'Proteger', outros),
      valentao: () => { if (j.briga) add('proteger', 'Proteger', outros) },
      cacadorFeras: () => add('armar', 'Pôr a armadilha na casa de', todos),
      bruxa: () => {
        if (j.pocao) add('pocao', 'Dar a poção de proteção a', outros)
        if (j.veneno && e.dia > 1) add('veneno', 'Envenenar', outros)
      },
      carcereiro: () => {
        const preso = vivos(e).find(x => x.preso === e.dia && x.presoPor === id)
        if (preso && j.algema) add('executar', 'Executar o preso', [preso.id])
        add('prender', 'Prender na próxima noite', outros)
      },
      damaVermelha: () => add('visitar', 'Visitar', outros),
      corvo: () => add('marcarVoto', 'Marcar com dois votos', outros),
      atirador: () => { if (j.flechas) add('mirar', 'Mirar em', outros) },
      medium: () => { if (!j.reviveu) add('reviver', 'Reviver', e.jogadores.filter(x => !x.vivo && (e.regras.revelar === 'nada' || PAPEIS[x.papel].time === 'vila')).map(x => x.id)) },
      cupido: () => { if (e.dia === 1) add('casar', 'Unir', todos, { n: 2, min: 2 }) },
      crianca: () => { if (e.dia === 1) add('modelo', 'Escolher como modelo', outros) },
      caoLobo: () => { if (e.dia === 1) add('caminho', 'Escolher o caminho', null, { opcoes: ['lobo'] }) },
      ladrao: () => { if (e.dia === 1 && j.sobras?.length) add('roubar', 'Trocar de carta', null, { opcoes: j.sobras }) },
      loboVidente: () => {
        investigar('ver', 'Descobrir o papel de', presas)
        if (feitas.ver === undefined) add('renunciar', 'Abrir mão do poder e virar Lobisomem', null)
      },
      loboXama: () => add('disfarcar', 'Fazer parecer lobo', presas),
      loboPesadelo: () => { if (j.pesadelos) add('assombrar', 'Impedir de agir', presas) },
      loboSombras: () => { if (j.sombras) add('escurecer', 'Escurecer a próxima votação', null) },
      loboBerserk: () => { if (j.furia && !semAtaque) add('enfurecer', 'Enfurecer a alcateia', null) },
      loboGuardiao: () => { if (j.guarda) add('salvarForca', 'Salvar da forca', todos) },
      loboBranco: () => { if (e.dia % 2 === 0) add('trair', 'Matar um lobo', outros.filter(x => ehMatilha(e.jogadores[x].papel))) },
      assassino: () => { if (!semAtaque) add('matar', 'Matar', outros) },
      incendiario: () => {
        const limpos = outros.filter(x => !j.oleo.includes(x))
        add('encharcar', 'Encharcar', limpos, { n: Math.min(2, limpos.length) })
        if (!semAtaque && j.oleo.some(x => e.jogadores[x].vivo)) add('incendiar', 'Pôr fogo', null)
      },
      corruptor: () => { if (!semAtaque) add('corromper', 'Corromper', outros) },
      canibal: () => { if (!semAtaque) add('devorar', 'Devorar', outros, { n: Math.min(j.fome, outros.length) }) },
      bomba: () => { if (!j.bomba) add('plantar', 'Esconder a bomba com', outros) },
      bandido: () => {
        const bando = vivos(e).filter(x => x.papel === 'bandido').length
        if (bando < 2) add('recrutar', 'Recrutar', outrosDoPapel)
        else if (!semAtaque) add('assaltar', 'Matar', outrosDoPapel)
      },
      zumbi: () => add('morder', 'Morder', outrosDoPapel.filter(x => e.jogadores[x].mordido === null)),
      seita: () => { if (vivos(e).filter(x => x.seita === id).length < SEITA_MAXIMA) add('converter', 'Converter', outros.filter(x => e.jogadores[x].seita !== id)) },
      flautista: () => { const l = outros.filter(x => !e.jogadores[x].encantadoPor.includes(id)); add('encantar', 'Encantar', l, { n: Math.min(2, l.length) }) },
    })[j.papel]?.()
  }
  if (e.fase === 'discussao' && j.corrompido !== e.dia) {
    if (j.papel === 'prefeito' && !j.revelado) add('revelar', 'Revelar que sou o Prefeito', null)
    if (j.papel === 'pistoleiro' && j.balas > 0 && j.atirouNoDia !== e.dia) add('atirar', 'Atirar em', outros)
    if (j.papel === 'padre' && j.agua) add('aguaBenta', 'Jogar água benta em', outros)
    if (j.papel === 'atirador' && j.flechas && e.jogadores[j.mira]?.vivo) add('flechar', 'Disparar em', [j.mira])
  }
  if (['cacador', 'loboJunior', 'bocaGrande'].includes(j.papel) && (e.fase === 'noite' || e.fase === 'discussao')) add('marcar', 'Marcar', outros)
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

const IMEDIATAS = ['ver', 'comparar', 'farejar', 'espiar', 'procurar']

/** `alvo`: id, lista de ids (ações com n > 1) ou o nome da opção. null desiste; em ações sem alvo, false desiste. */
function agir(e, j, { acao, alvo }) {
  const op = acoesDisponiveis(e, j.id).find(a => a.tipo === acao)
  if (!op) throw new Error(`${j.nome} não pode fazer "${acao}" agora.`)
  if (alvo === false || (alvo == null && (op.alvos || op.opcoes))) { // desistir da escolha
    if (acao === 'marcar') j.marcado = null
    else if (e.noite[j.id]) delete e.noite[j.id][acao]
    return
  }
  if (op.n) {
    const l = [...new Set([alvo].flat())]
    if (l.length < (op.min ?? 1) || l.length > op.n || l.some(x => !op.alvos.includes(x))) throw new Error('Alvos inválidos.')
    alvo = l
  } else if (op.alvos && !op.alvos.includes(alvo)) throw new Error('Alvo inválido.')
  if (op.opcoes && !op.opcoes.includes(alvo)) throw new Error('Opção inválida.')
  const X = e.jogadores[alvo]
  if (acao === 'marcar') { j.marcado = alvo; return }
  if (acao === 'renunciar' || acao === 'caminho') { virarLobo(e, j); return }
  if (acao === 'roubar') {
    j.papel = alvo; j.sobras = null
    delete e.noite[j.id]
    segredo(e, { acao: 'roubou', de: j.id, papel: alvo })
    if (ehMatilha(alvo)) anotar(e, { tipo: 'virouLobo', de: j.id, para: idsLobos(e) })
    preparar(e, j)
    return
  }
  if (acao === 'revelar') { j.revelado = true; anotar(e, { tipo: 'prefeito', de: j.id }); return }
  if (acao === 'atirar') {
    j.balas--; j.atirouNoDia = e.dia; j.revelado = true
    anotar(e, { tipo: 'tiro', de: j.id, alvo })
    matar(e, [{ id: alvo, causa: 'tiro' }])
    verificarFim(e)
    return
  }
  if (acao === 'aguaBenta') {
    j.agua = false; j.revelado = true
    anotar(e, { tipo: 'agua', de: j.id, alvo })
    matar(e, [{ id: ehMatilha(X.papel) ? alvo : j.id, causa: 'agua' }])
    verificarFim(e)
    return
  }
  if (acao === 'flechar') {
    j.flechas--; j.mira = null; j.revelado = true
    anotar(e, { tipo: 'flecha', de: j.id, alvo })
    matar(e, [{ id: PAPEIS[X.papel].time === 'vila' ? j.id : alvo, causa: 'flecha' }])
    verificarFim(e)
    return
  }
  const n = (e.noite[j.id] ??= {})
  if (acao === 'incendiar') delete n.encharcar
  if (acao === 'encharcar') delete n.incendiar
  n[acao] = alvo ?? true
  if (e.verNaHora && IMEDIATAS.includes(acao)) investigar(e, j, acao, alvo)
}

/** Responde a uma investigação, só para quem perguntou (ou para a alcateia). */
function investigar(e, j, acao, alvo) {
  const J = e.jogadores
  if (acao === 'ver') return anotarVisao(e, j, J[alvo])
  if (acao === 'comparar') {
    const t = alvo.map(x => { const p = aparencia(e, J[x]); return PAPEIS[p].time === 'solo' ? p : PAPEIS[p].time })
    avisar(e, j, 'comparou', { de: j.id, alvos: alvo, mesmo: t[0] === t[1] })
  }
  if (acao === 'farejar') {
    const trio = [alvo, ...vizinhos(e, alvo)], achou = trio.some(x => ehMatilha(aparencia(e, J[x])))
    if (!achou) j.faro = false
    avisar(e, j, 'farejou', { de: j.id, alvos: trio, achou })
  }
  if (acao === 'procurar') avisar(e, j, 'procurou', { de: j.id, alvo, achou: ['vidente', 'videnteAura', 'aprendiz'].includes(J[alvo].papel) })
  if (acao === 'espiar') {
    const l = vivos(e).filter(x => x.id !== j.id)
    const lobo = sortear(e, l.filter(x => ehMatilha(x.papel)).map(x => x.id)), outro = sortear(e, l.filter(x => !ehMatilha(x.papel)).map(x => x.id))
    avisar(e, j, 'espiou', { de: j.id, alvos: [lobo, outro].filter(x => x !== undefined).sort((a, b) => a - b), achou: lobo !== undefined })
    if (lobo !== undefined && sortear(e, [0, 1, 2, 3]) === 0) anotar(e, { tipo: 'espiadaVista', de: j.id, para: idsLobos(e) })
  }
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
  if (e.fase !== 'votacao' || !podeVotar(e, j)) throw new Error(`${j.nome} não pode votar agora.`)
  if (alvo == null) { delete e.votos[j.id]; return }
  if (alvo === j.id || !e.jogadores[alvo]?.vivo || (e.candidatos && !e.candidatos.includes(alvo))) throw new Error('Voto inválido.')
  e.votos[j.id] = alvo
}

function avancar(e) {
  if (e.fase === 'noite') return resolverNoite(e)
  if (e.fase === 'discussao') { e.fase = 'votacao'; e.votos = {}; e.turno = 1; e.candidatos = null; anotar(e, { tipo: 'fase', fase: 'votacao' }); return }
  if (e.fase === 'votacao') return resolverVotacao(e)
}

// ---------- noite ----------

function anotarVisao(e, quem, alvo) {
  const papel = aparencia(e, alvo)
  const achado = quem.papel === 'videnteAura' ? { aura: PAPEIS[papel].aura } : { papel }
  anotar(e, { tipo: 'visao', de: quem.id, alvo: alvo.id, ...achado, para: ehMatilha(quem.papel) ? idsLobos(e) : [quem.id] })
}

/** O mais votado de um grupo; empate se resolve por sorteio. */
function maisVotado(e, votos) {
  const soma = new Map()
  for (const [alvo, peso] of votos) soma.set(alvo, (soma.get(alvo) ?? 0) + peso)
  if (!soma.size) return null
  const max = Math.max(...soma.values())
  return e.jogadores[sortear(e, [...soma].filter(([, v]) => v === max).map(([id]) => id))]
}

function resolverNoite(e) {
  const J = e.jogadores, ativos = vivos(e).filter(j => !bloqueado(e, j))
  /** Quem fez `acao` esta noite: [quem, alvo]. */
  const fez = (acao, papel) => ativos.filter(j => e.noite[j.id]?.[acao] !== undefined && (!papel || j.papel === papel)).map(j => [j, e.noite[j.id][acao]])

  // proteções
  const protegidos = new Map(), guardas = new Map(), valentes = new Map(), visitas = new Map(fez('visitar').map(([q, a]) => [q.id, a]))
  const repetidos = new Map(vivos(e).map(j => [j.id, null]))
  for (const [q, a] of fez('proteger')) {
    if (q.papel === 'guardaCostas') guardas.set(a, q)
    else if (q.papel === 'valentao') valentes.set(a, q)
    else { protegidos.set(a, q); repetidos.set(q.id, a) }
    segredo(e, { acao: 'proteger', de: q.id, alvo: a })
  }
  for (const [id, a] of repetidos) J[id].protegeu = a
  for (const j of vivos(e)) {
    if (j.preso === e.dia) protegidos.set(j.id, null)
    if (e.vilaSemPoder) continue
    if (j.papel === 'guardaCostas') guardas.set(j.id, j)
    if (j.papel === 'valentao' && j.briga) valentes.set(j.id, j)
  }
  const pocoes = new Map(fez('pocao').map(([q, a]) => [a, q]))
  const armadilhas = vivos(e).filter(j => j.papel === 'cacadorFeras' && j.armadilha && j.armadilha.dia < e.dia && !e.vilaSemPoder)

  // investigações: enxergam o estado do início da noite
  if (!e.verNaHora) for (const acao of IMEDIATAS) for (const [q, a] of fez(acao)) investigar(e, q, acao, a)

  // ataques
  const mortes = [], morre = (alvo, causa, de) => mortes.push({ id: alvo.id, causa, de })
  /** `furia`: ignora proteções e mata quem protegia. Devolve se o alvo caiu (ou virou lobo). */
  const atacar = (alvo, causa, de, furia = false) => {
    const lobos = causa === 'lobos', falha = (acao, dados) => { segredo(e, { acao, alvo: alvo.id, ...dados }); return false }
    if (lobos && PAPEIS[alvo.papel].imune) return falha('imune')
    if (alvo.preso === e.dia) return falha('preso')
    if (visitas.has(alvo.id)) return falha('fora')
    const escudos = [protegidos.get(alvo.id), guardas.get(alvo.id), valentes.get(alvo.id)].filter(q => q && q.id !== alvo.id)
    if (furia) for (const q of escudos) morre(q, 'furia', de)
    else {
      if (protegidos.has(alvo.id)) return falha('salvo', { de: protegidos.get(alvo.id).id })
      const guarda = guardas.get(alvo.id)
      if (guarda) {
        guarda.golpes++
        avisar(e, guarda, 'golpe', { golpes: guarda.golpes })
        if (guarda.golpes >= 2) morre(guarda, causa, de)
        if (guarda !== alvo || guarda.golpes < 2) return falha('escudo', { de: guarda.id })
        return true
      }
      const valente = valentes.get(alvo.id)
      if (valente?.briga) {
        valente.briga = false
        if (de != null) { avisar(e, valente, 'brigou', { alvo: de, papel: J[de].papel }); avisar(e, J[de], 'brigou', { alvo: valente.id, papel: valente.papel }) }
        return falha('briga', { de: valente.id })
      }
      const dono = armadilhas.find(j => j.armadilha?.alvo === alvo.id)
      if (dono) {
        dono.armadilha = null
        if (lobos && de != null) morre(J[de], 'armadilha', dono.id)
        avisar(e, dono, 'disparou', { alvo: alvo.id })
        return falha('armadilha', { de: dono.id })
      }
      if (pocoes.has(alvo.id)) {
        const bruxa = pocoes.get(alvo.id)
        if (bruxa.pocao) avisar(e, bruxa, 'pocaoUsada', { alvo: alvo.id })
        bruxa.pocao = false
        return false
      }
    }
    if (lobos && alvo.papel === 'anciao' && alvo.resistencia && !e.vilaSemPoder) { alvo.resistencia = false; return falha('anciao') }
    if (lobos && alvo.papel === 'amaldicoado') { virarLobo(e, alvo); return true }
    if (alvo.papel === 'durao' && !alvo.ferido && !e.vilaSemPoder) { alvo.ferido = e.dia; avisar(e, alvo, 'ferido'); return falha('durao') }
    morre(alvo, causa, de)
    return true
  }

  for (const [q, a] of fez('matar')) atacar(J[a], 'assassino', q.id)
  for (const [q, l] of fez('devorar')) { q.fome -= l.length; for (const a of l) atacar(J[a], 'canibal', q.id) }
  for (const j of vivos(e)) if (j.papel === 'canibal') j.fome = Math.min(FOME_MAXIMA, j.fome + 1)
  const assaltos = fez('assaltar'), roubado = maisVotado(e, assaltos.map(([, a]) => [a, 1]))
  if (roubado) atacar(roubado, 'bandido', assaltos.find(([, a]) => a === roubado.id)[0].id)
  for (const j of vivos(e)) if (j.papel === 'bomba' && j.bomba && j.bomba.dia < e.dia) {
    const { alvo } = j.bomba
    j.bomba = null
    for (const x of [alvo, ...vizinhos(e, alvo)]) if (J[x].vivo && x !== j.id) atacar(J[x], 'bomba', j.id)
  }
  for (const [q, a] of fez('trair')) atacar(J[a], 'branco', q.id)

  const furias = fez('enfurecer')
  for (const [q] of furias) q.furia = false
  const presas = []
  for (const acao of ['atacar', 'atacar2']) {
    const votos = fez(acao)
    const presa = maisVotado(e, votos.filter(([, a]) => !presas.includes(a)).map(([q, a]) => [a, q.papel === 'loboAlfa' ? 2 : 1]))
    if (!presa) continue
    presas.push(presa.id)
    const mordeu = votos.find(([, a]) => a === presa.id)[0]
    if (!atacar(presa, 'lobos', mordeu.id, furias.length > 0)) anotar(e, { tipo: 'ataqueFalhou', alvo: presa.id, para: idsLobos(e) })
  }
  for (const [q, a] of fez('veneno')) { q.veneno = false; morre(J[a], 'veneno', q.id) }
  for (const [q, a] of fez('executar')) { q.algema = false; morre(J[a], 'prisao', q.id) }
  for (const [q] of fez('incendiar')) { for (const a of q.oleo) if (J[a].vivo) morre(J[a], 'fogo', q.id); q.oleo = [] }
  for (const [q, a] of fez('visitar')) if (ehAmeaca(J[a].papel) || mortes.some(m => m.id === a)) morre(q, 'visita', a)

  // o que muda sem matar
  let mudou = 0
  const caiu = id => mortes.some(m => m.id === id)
  for (const j of vivos(e)) if (j.mordido !== null && j.mordido < e.dia && !caiu(j.id)) { virar(e, j, 'zumbi'); j.mordido = null; mudou++ }
  const mordida = maisVotado(e, fez('morder').map(([, a]) => [a, 1]))
  if (mordida && !PAPEIS[mordida.papel].imune && !protegidos.has(mordida.id) && !visitas.has(mordida.id) && mordida.papel !== 'zumbi') { mordida.mordido = e.dia; avisar(e, mordida, 'mordido'); mudou++ }
  for (const [q, a] of fez('recrutar')) {
    const deu = PAPEIS[J[a].papel].time === 'vila' && !caiu(a)
    if (deu) { virar(e, J[a], 'bandido'); mudou++ }
    avisar(e, q, 'recrutou', { alvo: a, deu })
  }
  for (const [q, a] of fez('converter')) {
    const deu = PAPEIS[J[a].papel].time === 'vila'
    if (deu) { if (J[a].seita === null) mudou++; J[a].seita = q.id; avisar(e, J[a], 'convertido', { de: q.id }) }
    avisar(e, q, 'converteu', { alvo: a, deu })
  }
  for (const [q, l] of fez('encantar')) {
    for (const a of l) { J[a].encantadoPor.push(q.id); mudou++ }
    const todos = J.filter(x => x.encantadoPor.includes(q.id)).map(x => x.id)
    anotar(e, { tipo: 'encantados', alvos: todos, para: todos })
  }
  for (const [q, l] of fez('encharcar')) q.oleo.push(...l)
  for (const [q, l] of fez('casar')) {
    for (const [a, b] of [l, [...l].reverse()]) { J[a].par.push(b); avisar(e, J[a], 'casal', { alvo: b }) }
    segredo(e, { acao: 'casou', de: q.id, alvos: l })
  }
  for (const [q, a] of fez('modelo')) q.modelo = a
  for (const [q, a] of fez('armar')) if (q.armadilha?.alvo !== a) q.armadilha = { alvo: a, dia: e.dia }
  for (const [q, a] of fez('plantar')) q.bomba = { alvo: a, dia: e.dia }
  for (const [q, a] of fez('mirar')) q.mira = a
  // valem a partir de agora ou da próxima noite
  for (const [q, a] of fez('prender')) { J[a].preso = e.dia + 1; J[a].presoPor = q.id }
  for (const [q, a] of fez('assombrar')) { J[a].pesadelo = e.dia + 1; q.pesadelos-- }
  for (const [, a] of fez('disfarcar')) J[a].disfarce = e.dia + 1
  for (const [q] of fez('escurecer')) { q.sombras = false; e.sombras = e.dia }
  for (const j of J) j.salva = null
  for (const [q, a] of fez('salvarForca')) q.salva = a
  const revividos = fez('reviver'), corvos = fez('marcarVoto'), corrompidos = fez('corromper')
  if (mudou) e.semMorte = -1 // houve progresso, mesmo sem mortes

  e.noite = {}
  e.fase = 'discussao'
  anotar(e, { tipo: 'fase', fase: 'discussao' })
  if (!matar(e, mortes)) anotar(e, { tipo: 'ninguemMorreu' })
  for (const [quem, id] of revividos) {
    quem.reviveu = true
    if (J[id].vivo) continue
    if (PAPEIS[J[id].papel].time !== 'vila') { avisar(e, quem, 'naoReviveu', { alvo: id }); continue }
    Object.assign(J[id], { vivo: true, par: [], seita: null, ferido: 0, mordido: null })
    anotar(e, { tipo: 'reviveu', alvo: id })
  }
  for (const [, a] of corvos) if (J[a].vivo) { J[a].corvo = e.dia; anotar(e, { tipo: 'corvo', alvo: a }) }
  for (const [q, a] of corrompidos) if (J[a].vivo && q.vivo) { J[a].corrompido = e.dia; anotar(e, { tipo: 'corrompido', alvo: a }) }
  if (!e.vilaSemPoder && vivos(e).some(j => j.papel === 'domador' && vizinhos(e, j.id).some(x => ehMatilha(J[x].papel)))) anotar(e, { tipo: 'urso' })
  if (e.sombras === e.dia) anotar(e, { tipo: 'sombras' })
  verificarFim(e)
}

/** Mata todos de uma vez e segue as mortes em cadeia. Devolve quantos morreram. */
function matar(e, lista) {
  let total = 0
  const causas = new Map()
  while (lista.length) {
    const cadeia = []
    for (const { id, causa, de } of lista) {
      const j = e.jogadores[id]
      if (!j.vivo) continue
      j.vivo = false
      if (e.regras.revelar === 'papel') j.revelado = true
      total++
      causas.set(id, causa)
      const publica = ['voto', 'tiro', 'cacador', 'loboJunior', 'agua', 'flecha', 'casal', 'bode', 'ferida', 'corrompido', 'seita'].includes(causa) ? causa : 'noite'
      anotar(e, { tipo: 'morte', alvo: id, causa: publica, ...(j.revelado ? { papel: j.papel } : e.regras.revelar === 'time' && { time: PAPEIS[j.papel].time }) })
      if (publica === 'noite') anotar(e, { tipo: 'segredo', acao: 'morte', alvo: id, causa, de, para: [] })
      if (['cacador', 'loboJunior'].includes(j.papel) && j.marcado != null && !(j.papel === 'cacador' && e.vilaSemPoder)) cadeia.push({ id: j.marcado, causa: j.papel, de: id })
      for (const par of j.par) cadeia.push({ id: par, causa: 'casal', de: id })
      if (j.papel === 'seita') for (const x of e.jogadores) if (x.seita === id) cadeia.push({ id: x.id, causa: 'seita', de: id })
      if (j.papel === 'bocaGrande' && e.jogadores[j.marcado]?.vivo && !e.vilaSemPoder) {
        e.jogadores[j.marcado].revelado = true
        anotar(e, { tipo: 'contou', de: id, alvo: j.marcado, papel: e.jogadores[j.marcado].papel })
      }
      if (j.papel === 'anciao' && ['voto', 'tiro', 'flecha', 'veneno', 'cacador', 'prisao'].includes(causa) && !e.vilaSemPoder) { e.vilaSemPoder = true; anotar(e, { tipo: 'semPoder' }) }
      if (j.papel === 'doente' && causa === 'lobos') { e.lobosDoentes = e.dia + 1; anotar(e, { tipo: 'lobosDoentes', para: idsLobos(e) }) }
      if (j.papel === 'filhote') { e.presaDupla = e.dia + 1; anotar(e, { tipo: 'vinganca', para: idsLobos(e) }) }
    }
    lista = cadeia
  }
  e.mortesNoCiclo += total
  if (total) ajustarPapeis(e, causas)
  ajustarLoboVidente(e)
  return total
}

/** Papéis que mudam quando alguém morre. */
function ajustarPapeis(e, causas) {
  const morto = id => id !== null && !e.jogadores[id].vivo
  for (const j of vivos(e)) {
    if (j.papel === 'aprendiz' && !e.vilaSemPoder && [...causas.keys()].some(x => e.jogadores[x].papel === 'vidente')) { j.papel = 'vidente'; avisar(e, j, 'virou', { de: j.id, papel: 'vidente' }) }
    if (j.papel === 'crianca' && morto(j.modelo)) virarLobo(e, j)
    if (j.papel === 'recompensas' && morto(j.presa) && causas.get(j.presa) !== 'voto') { j.papel = 'lacaio'; avisar(e, j, 'virou', { de: j.id, papel: 'lacaio' }) }
  }
}
/** Muda alguém para um bando (Zumbi, Bandido) e avisa o bando todo. */
function virar(e, j, papel) {
  j.papel = papel
  anotar(e, { tipo: 'virou', de: j.id, papel, para: e.jogadores.filter(x => x.papel === papel).map(x => x.id) })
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
  const J = e.jogadores, total = new Map(), escuro = e.sombras === e.dia, forca = !semForcaHoje(e), { turno, candidatos } = e, R = e.regras
  if (forca) for (const j of vivos(e)) {
    if (j.corvo === e.dia && (!candidatos || candidatos.includes(j.id))) total.set(j.id, (total.get(j.id) ?? 0) + 2)
    if (!podeVotar(e, j)) continue
    const alvo = e.votos[j.id]
    // voto anônimo não fica registrado em lugar nenhum, nem para o fim da partida
    if (R.voto === 'nomes') anotar(e, { tipo: 'voto', de: j.id, alvo: alvo ?? null, turno, ...(escuro && { para: [] }) })
    if (alvo !== undefined) total.set(alvo, (total.get(alvo) ?? 0) + (escuro && ehMatilha(j.papel) ? 2 : pesoDoVoto(j)))
  }
  if (forca && R.voto === 'contagem' && !escuro) anotar(e, { tipo: 'contagem', turno, total: [...total].sort((a, b) => b[1] - a[1]) })
  const max = Math.max(0, ...total.values())
  let lideres = [...total].filter(([, v]) => v === max).map(([id]) => id)
  const empate = lideres.length > 1, bode = empate && !e.vilaSemPoder && vivos(e).find(j => j.papel === 'bode')
  e.votos = {}
  if (empate && !bode && R.empate === 'segundo' && turno === 1) {
    e.turno = 2; e.candidatos = lideres.sort((a, b) => a - b)
    anotar(e, { tipo: 'segundoTurno', alvos: e.candidatos })
    return
  }
  const sorteado = empate && !bode && R.empate === 'sorteio'
  if (sorteado) { lideres = [sortear(e, lideres)]; anotar(e, { tipo: 'sorteio', alvo: lideres[0] }) }
  if (lideres.length === 1 && (sorteado || turno === 2 || R.maioria === 'mais' || max >= vivos(e).length / 2)) {
    const alvo = J[lideres[0]], guardiao = vivos(e).find(j => j.papel === 'loboGuardiao' && j.guarda && j.salva === alvo.id)
    if (guardiao) { guardiao.guarda = false; anotar(e, { tipo: 'forcaFalhou', alvo: alvo.id }) }
    else if (alvo.papel === 'principe' && !e.vilaSemPoder) { alvo.revelado = true; anotar(e, { tipo: 'principe', alvo: alvo.id }) }
    else if (alvo.papel === 'idiota' && !alvo.semVoto && !e.vilaSemPoder) { alvo.revelado = alvo.semVoto = true; anotar(e, { tipo: 'perdoado', alvo: alvo.id }) }
    else {
      const eraBobo = alvo.papel === 'bobo'
      const cacando = vivos(e).filter(j => j.papel === 'recompensas' && j.presa === alvo.id)
      anotar(e, { tipo: 'executado', alvo: alvo.id, ...(R.voto !== 'resultado' && !escuro && { votos: max }) })
      matar(e, [{ id: alvo.id, causa: 'voto' }])
      if (eraBobo) return encerrar(e, 'bobo', [alvo.id])
      if (cacando.length) return encerrar(e, 'recompensas', cacando.map(j => j.id))
    }
  } else {
    anotar(e, { tipo: 'semExecucao', empate, ...(!forca && { primeiroDia: true }) })
    if (bode) matar(e, [{ id: bode.id, causa: 'bode' }])
  }
  // ao anoitecer: feridos e corrompidos
  matar(e, vivos(e).flatMap(j => (j.ferido === e.dia ? [{ id: j.id, causa: 'ferida' }] : j.corrompido === e.dia ? [{ id: j.id, causa: 'corrompido' }] : [])))
  if (verificarFim(e)) return
  if (forca) e.semMorte = e.mortesNoCiclo ? 0 : e.semMorte + 1
  e.mortesNoCiclo = 0
  if (e.semMorte >= MAX_CICLOS_SEM_MORTE) return encerrar(e, 'empate', [])
  e.dia++
  e.fase = 'noite'
  e.votos = {}; e.turno = 1; e.candidatos = null
  anotar(e, { tipo: 'fase', fase: 'noite' })
}

// ---------- vitória ----------

function verificarFim(e) {
  const v = vivos(e), n = v.length
  const doTime = t => e.jogadores.filter(j => PAPEIS[j.papel].time === t).map(j => j.id)
  const comPapel = p => v.filter(j => j.papel === p)
  if (!n) return encerrar(e, 'empate', [])
  // casal de times diferentes
  if (n === 2 && v[0].par.includes(v[1].id) && (PAPEIS[v[0].papel].time !== PAPEIS[v[1].papel].time || (PAPEIS[v[0].papel].time === 'solo' && v[0].papel !== v[1].papel))) return encerrar(e, 'casal', v.map(j => j.id))
  for (const l of comPapel('seita')) if (v.every(j => j === l || j.seita === l.id)) return encerrar(e, 'seita', v.map(j => j.id))
  for (const f of comPapel('flautista')) if (v.every(j => j === f || j.encantadoPor.includes(f.id))) return encerrar(e, 'flautista', [f.id])
  if (v.every(j => j.papel === 'zumbi')) return encerrar(e, 'zumbi', v.map(j => j.id))
  const sozinhos = v.filter(j => SO_SOZINHO.includes(j.papel))
  if (sozinhos.length === 1 && n <= 2) return encerrar(e, sozinhos[0].papel, [sozinhos[0].id])
  const ameacas = v.filter(j => ehAmeaca(j.papel))
  if (!ameacas.length) {
    if (v.some(j => PAPEIS[j.papel].time === 'vila')) return encerrar(e, 'vila', doTime('vila'))
    return encerrar(e, 'empate', [])
  }
  const metade = ameacas.length * 2 >= n
  if (metade && ameacas.every(j => ehLobo(j.papel))) return encerrar(e, 'lobos', doTime('lobos'))
  if (metade && ameacas.every(j => j.papel === 'bandido')) return encerrar(e, 'bandido', e.jogadores.filter(j => j.papel === 'bandido').map(j => j.id))
  return false
}
function encerrar(e, vencedor, vencedores) {
  e.fase = 'fim'; e.vencedor = vencedor; e.vencedores = vencedores
  anotar(e, { tipo: 'fim', vencedor })
  return true
}

// ---------- visão de cada jogador ----------

/** Papel de `j` que `eu` conhece por ser do mesmo bando. */
function conhece(eu, j) {
  if ((ehMatilha(eu.papel) || eu.papel === 'lacaio') && ehMatilha(j.papel)) return j.papel === 'loboBranco' ? 'lobo' : j.papel
  if (['macom', 'bandido', 'zumbi'].includes(eu.papel) && j.papel === eu.papel) return j.papel
  return null
}
const VOTO_DE_GRUPO = { bandido: 'assaltar', zumbi: 'morder' }

/** Só o que o jogador `id` pode saber. Tela e bots devem usar isto, nunca o estado. */
export function visao(e, id) {
  const eu = e.jogadores[id]
  const fim = e.fase === 'fim'
  const grupo = eu.vivo && e.fase === 'noite' ? (PAPEIS[eu.papel].matilha ? 'atacar' : VOTO_DE_GRUPO[eu.papel]) : null
  const meuGrupo = j => (PAPEIS[eu.papel].matilha ? ehMatilha(j.papel) : j.papel === eu.papel)
  const nomeVivo = x => x !== null && x !== undefined && e.jogadores[x].vivo
  return {
    eu: id, nome: eu.nome, papel: eu.papel, vivo: eu.vivo, dia: e.dia, fase: e.fase,
    composicao: e.composicao, vencedor: e.vencedor, vencedores: e.vencedores,
    jogadores: e.jogadores.map(j => ({
      id: j.id, nome: j.nome, vivo: j.vivo,
      papel: fim || j.id === id || j.revelado ? j.papel : conhece(eu, j),
      publico: fim || j.revelado,
      time: j.revelado || fim || (!j.vivo && e.regras.revelar === 'time') ? PAPEIS[j.papel].time : null,
    })),
    eventos: e.eventos.filter(v => fim || !v.para || v.para.includes(id)),
    recursos: { pocao: eu.pocao, veneno: eu.veneno, balas: eu.balas, reviveu: eu.reviveu, marcado: eu.marcado,
      flechas: eu.flechas, mira: eu.mira, fome: eu.fome, pesadelos: eu.pesadelos, faro: eu.faro },
    bloqueio: bloqueado(e, eu), semPoder: e.vilaSemPoder && PAPEIS[eu.papel].time === 'vila',
    lobosDoentes: e.lobosDoentes === e.dia && ehMatilha(eu.papel),
    par: eu.par.filter(nomeVivo), presa: eu.presa, modelo: eu.modelo, armadilha: eu.armadilha?.alvo ?? null, bomba: eu.bomba?.alvo ?? null,
    oleo: eu.oleo.filter(nomeVivo), seita: eu.papel === 'seita' ? e.jogadores.filter(j => j.vivo && j.seita === id).map(j => j.id) : [], lider: eu.seita,
    encantados: eu.papel === 'flautista' ? e.jogadores.filter(j => j.vivo && j.encantadoPor.includes(id)).map(j => j.id) : [],
    podeVotar: podeVotar(e, eu),
    escolhas: { ...e.noite[id] },
    votos: e.regras.voto === 'nomes' ? { ...e.votos } : id in e.votos ? { [id]: e.votos[id] } : {},
    regras: e.regras, turno: e.turno, candidatos: e.candidatos,
    votosLobos: grupo // o que o bando já escolheu nesta noite
      ? Object.fromEntries(e.jogadores.filter(j => j.vivo && meuGrupo(j) && e.noite[j.id]?.[grupo] !== undefined).map(j => [j.id, e.noite[j.id][grupo]]))
      : {},
    acoes: acoesDisponiveis(e, id),
    canal: canalDeFala(e, id),
  }
}

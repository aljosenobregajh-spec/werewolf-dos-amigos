// Tela do protótipo (solo). Mostra só visao(estado, EU) e envia ações ao motor.
import { PAPEIS, BASICOS, OBJETIVO, MIN_JOGADORES, MAX_JOGADORES, MESA_PEQUENA, mesaPadrao, problemasDaMesa, criarPartida, aplicar, aplicarEm, visao, ehLobo } from './motor.js'
import { NIVEIS, botsNoite, botsConversam, botsVotam, responder } from './bots.js'

const EU = 0
const NOMES = ['Ana', 'Beto', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil', 'Helo', 'Igor', 'Jana', 'Kaique', 'Lara', 'Mauro', 'Nina', 'Otto', 'Paula', 'Quim', 'Rita', 'Saulo', 'Tati']
const AURAS = { boa: 'boa', ma: 'má', desconhecida: 'desconhecida' }
const CHAVE = 'lobisomem-prototipo-1'

const tela = document.getElementById('tela')
let config = { nome: 'Você', nivel: 'medio', total: 8, papeis: mesaPadrao(8) }
let jogo = null // estado do motor
let ui = { rodada: 0, papelVisivel: true, aviso: '' }

// ---------- salvar ----------
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify({ config, jogo, ui })) } catch { /* sem armazenamento: segue sem salvar */ } }
try {
  const s = JSON.parse(localStorage.getItem(CHAVE))
  if (s?.config) ({ config, jogo, ui } = s)
  config.total ??= config.papeis.length // salvos antes do limite por mesa
} catch { /* nada salvo */ }

// ---------- montagem de elementos ----------
function el(tag, props = {}, ...filhos) {
  const n = document.createElement(tag)
  Object.assign(n, props)
  n.append(...filhos.flat(9).filter(x => x != null && x !== false))
  return n
}
const botao = (texto, onclick, extra = {}) => el('button', { type: 'button', textContent: texto, onclick, ...extra })
const seletor = (opcoes, valor, onchange) => {
  const s = el('select', { onchange: () => onchange(s.value) }, opcoes.map(([v, t]) => el('option', { value: v, textContent: t })))
  s.value = valor
  return s
}
const nome = id => jogo.jogadores[id].nome

// ---------- preparação ----------
function telaPreparo() {
  const n = config.total, usados = config.papeis.length, faltam = n - usados
  const problemas = faltam ? [`Falta escolher ${faltam} ${faltam === 1 ? 'personagem' : 'personagens'}.`] : problemasDaMesa(config.papeis)
  const mudar = papeis => { config.papeis = papeis; desenhar() }
  const mudarTotal = t => { config.total = t; mudar(mesaPadrao(t)) }
  const qtd = p => config.papeis.filter(x => x === p).length
  const tirar = p => { const l = [...config.papeis]; l.splice(l.indexOf(p), 1); mudar(l) }
  return [
    el('h1', { textContent: 'Lobisomem: protótipo solo' }),
    el('p', {}, 'Você joga contra bots. Monte a mesa e comece.'),
    el('p', {}, el('label', {}, 'Seu nome: ', el('input', { id: 'nome', value: config.nome, maxLength: 16, oninput: ev => { config.nome = ev.target.value; salvar() } }))),
    el('p', {}, el('label', {}, 'Bots: ', seletor(Object.entries(NIVEIS).map(([k, x]) => [k, x.nome]), config.nivel, v => { config.nivel = v; salvar() }))),
    el('h2', { textContent: `Jogadores: ${n}, contando você` }),
    botao('−1', () => mudarTotal(n - 1), { disabled: n <= MIN_JOGADORES, ariaLabel: 'Um jogador a menos' }),
    botao('+1', () => mudarTotal(n + 1), { disabled: n >= MAX_JOGADORES, ariaLabel: 'Um jogador a mais' }),
    botao('Restaurar mesa recomendada', () => mudarTotal(n)),
    el('p', {}, 'Ao mudar o número de jogadores, a mesa recomendada é refeita. Para trocar um personagem, tire um (−) e coloque outro (+).'),
    problemas.map(t => el('p', { className: 'p', textContent: t })),
    botao('Começar partida', comecar, { disabled: problemas.length > 0 }),
    el('h2', { textContent: `Personagens: ${usados} de ${n}` }),
    faltam > 0 && botao('Completar com Aldeões', () => mudar([...config.papeis, ...Array(faltam).fill('aldeao')])),
    BASICOS.map(id => [id, PAPEIS[id]]).map(([id, p]) => el('div', { className: 'papel' },
      el('span', {}, `${p.nome} (${{ vila: 'vila', lobos: 'lobos', solo: 'solo' }[p.time]})`, el('small', { textContent: p.texto })),
      botao('−', () => tirar(id), { disabled: !qtd(id), ariaLabel: `Tirar ${p.nome}` }),
      el('b', { textContent: qtd(id) }),
      botao('+', () => { if (config.papeis.length < config.total) mudar([...config.papeis, id]) }, { disabled: faltam <= 0, ariaLabel: `Adicionar ${p.nome}` }))),
  ]
}

function comecar() {
  const meu = config.nome.trim() || 'Você'
  const outros = NOMES.filter(x => x.toLowerCase() !== meu.toLowerCase())
  for (let i = outros.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [outros[i], outros[k]] = [outros[k], outros[i]] }
  jogo = criarPartida({ nomes: [meu, ...outros.slice(0, config.papeis.length - 1)], papeis: config.papeis, semente: Math.floor(Math.random() * 2 ** 32) })
  ui = { rodada: 0, papelVisivel: true, aviso: '' }
  botsNoite(jogo, [EU], NIVEIS[config.nivel])
  desenhar(true)
}

// ---------- fluxo ----------
const nivel = () => NIVEIS[config.nivel]
function fazer(acao) {
  try { jogo = aplicar(jogo, acao); ui.aviso = '' } catch (erro) { ui.aviso = erro.message }
  desenhar()
}
/** Avança uma fase e deixa os bots fazerem a parte deles na fase nova. */
function avancarFase() {
  if (jogo.fase === 'noite' && ehLobo(jogo.jogadores[EU].papel) && jogo.noite[EU]?.atacar !== undefined) botsNoite(jogo, [EU], nivel(), true)
  if (jogo.fase === 'votacao') botsVotam(jogo, [EU], nivel(), 1)
  aplicarEm(jogo, { tipo: 'avancar' })
  ui.rodada = 0
  if (jogo.fase === 'noite') botsNoite(jogo, [EU], nivel())
  else if (jogo.fase === 'discussao') botsConversam(jogo, [EU], nivel(), 0)
  else if (jogo.fase === 'votacao') botsVotam(jogo, [EU], nivel(), 0)
}
function seguir() { ui.aviso = ''; avancarFase(); desenhar(true) }
function ouvirMais() { ui.rodada++; botsConversam(jogo, [EU], nivel(), ui.rodada); desenhar() }
function irAteOFim() { while (jogo.fase !== 'fim') avancarFase(); desenhar(true) }
function falar(fala) {
  try {
    jogo = aplicar(jogo, { tipo: 'falar', jogador: EU, fala })
    ui.aviso = ''
    if (fala.tipo === 'pergunta' && jogo.jogadores[fala.alvo].vivo) {
      const r = responder(visao(jogo, fala.alvo), EU)
      if (r) jogo = aplicar(jogo, { tipo: 'falar', jogador: fala.alvo, fala: r })
      else ui.aviso = `${nome(fala.alvo)} ainda não votou em ninguém.`
    }
  } catch (erro) { ui.aviso = erro.message }
  desenhar()
}

// ---------- partida ----------
const FASES = { noite: 'Noite', discussao: 'Conversa', votacao: 'Votação', fim: 'Fim de jogo' }

function telaJogo() {
  const v = visao(jogo, EU)
  const p = PAPEIS[v.papel]
  const objetivo = OBJETIVO[p.time] ?? p.texto
  const partes = [el('h1', { textContent: v.fase === 'fim' ? 'Fim de jogo' : `${FASES[v.fase]} ${v.dia}` })]

  if (v.fase === 'fim') partes.push(caixaFim(v))
  else partes.push(el('div', { className: 'caixa' },
    ui.papelVisivel ? [
      el('div', { className: 'p', textContent: `Seu papel: ${p.nome}${v.vivo ? '' : ' (morto)'}` }),
      el('div', { textContent: p.texto }), objetivo !== p.texto && el('div', { textContent: objetivo }),
    ] : 'Papel escondido',
    el('div', {}, botao(ui.papelVisivel ? 'Esconder' : 'Mostrar', () => { ui.papelVisivel = !ui.papelVisivel; desenhar() }))))

  if (v.fase !== 'fim') partes.push(caixaAcao(v))
  if (ui.aviso) partes.push(el('p', { className: 'p', role: 'status', textContent: ui.aviso }))
  partes.push(el('h2', { textContent: 'O que aconteceu' }), registro(v))
  partes.push(el('h2', { textContent: `Jogadores (${v.jogadores.filter(j => j.vivo).length} vivos)` }),
    el('ul', {}, v.jogadores.map(j => el('li', {},
      el('span', { className: j.vivo ? '' : 'morto', textContent: j.nome + (j.id === EU && j.nome !== 'Você' ? ' (você)' : '') }),
      j.papel && (j.id !== EU || ui.papelVisivel || j.publico) ? `: ${PAPEIS[j.papel].nome}` : ''))))
  const conta = {}
  for (const x of v.composicao) conta[x] = (conta[x] ?? 0) + 1
  partes.push(el('p', {}, 'Papéis nesta partida: ' + Object.entries(conta).map(([k, c]) => `${PAPEIS[k].nome} (${c})`).join(', ') + '.'))
  if (v.fase !== 'fim') partes.push(botaoSair())
  return partes
}

let confirmandoSaida = false
function botaoSair() {
  if (!confirmandoSaida) return botao('Abandonar partida', () => { confirmandoSaida = true; desenhar() })
  return el('div', {}, 'Abandonar mesmo? ', botao('Sim, abandonar', () => { confirmandoSaida = false; jogo = null; desenhar(true) }), botao('Continuar jogando', () => { confirmandoSaida = false; desenhar() }))
}

function caixaFim(v) {
  const quem = { vila: 'A vila venceu.', lobos: 'Os lobos venceram.', bobo: 'O Bobo venceu: foi executado na votação.', assassino: 'O Assassino em Série venceu.', empate: 'Empate: ninguém venceu.' }[v.vencedor]
  return el('div', { className: 'caixa' },
    el('p', { className: 'p', textContent: `${quem} ${v.vencedor === 'empate' ? '' : v.vencedores.includes(EU) ? 'Você ganhou!' : 'Você perdeu.'}` }),
    botao('Jogar de novo', comecar), botao('Mudar a mesa', () => { jogo = null; desenhar(true) }))
}

const opcoesJogador = ids => [['', '(ninguém)'], ...ids.map(i => [String(i), nome(i)])]

function caixaAcao(v) {
  const c = el('div', { className: 'caixa' })
  if (!v.vivo) {
    c.append(el('p', {}, 'Você morreu e agora assiste.'))
    if (v.canal === 'mortos') c.append(caixaFala(v))
    c.append(botao('Avançar fase', seguir), botao('Ir até o fim', irAteOFim))
    return c
  }
  const ESPERA = {
    ver: 'O resultado aparece de manhã.', atacar: 'Os lobos bots podem acompanhar seu voto.',
    marcar: 'Quem você marcar morre junto se você morrer.', atirar: 'O tiro acontece na hora e revela seu papel.',
  }
  for (const a of v.acoes) {
    if (!a.alvos) { c.append(el('p', {}, botao(a.rotulo, () => fazer({ tipo: 'agir', jogador: EU, acao: a.tipo })))); continue }
    const imediata = a.tipo === 'atirar'
    const atual = a.tipo === 'marcar' ? v.recursos.marcado : v.escolhas[a.tipo]
    let alvo = atual == null || !a.alvos.includes(atual) ? '' : String(atual)
    const enviar = () => fazer({ tipo: 'agir', jogador: EU, acao: a.tipo, alvo: alvo === '' ? null : +alvo })
    c.append(el('p', {}, el('label', {}, a.rotulo + ': ', seletor(opcoesJogador(a.alvos), alvo, x => { alvo = x; if (!imediata) enviar() })),
      imediata && botao('Atirar', () => { if (alvo !== '') enviar() }), ESPERA[a.tipo] && el('small', { textContent: ' ' + ESPERA[a.tipo] })))
  }
  if (v.fase === 'noite') {
    const votos = Object.entries(v.votosLobos).filter(([id]) => +id !== EU)
    if (votos.length) c.append(el('p', {}, 'Alcateia: ' + votos.map(([id, a]) => `${nome(id)} quer atacar ${nome(a)}`).join('; ') + '.'))
    if (v.dia === 1 && v.jogadores.length <= MESA_PEQUENA) c.append(el('p', {}, 'Mesa pequena: ninguém ataca na 1ª noite.'))
    if (!v.acoes.length) c.append(el('p', {}, 'Você não tem nada a fazer esta noite.'))
    if (v.canal === 'mortos') c.append(caixaFala(v))
    c.append(botao('Encerrar a noite', seguir))
  }
  if (v.fase === 'discussao') {
    c.append(caixaFala(v))
    if (ui.rodada < 2) c.append(botao('Ouvir mais', ouvirMais))
    c.append(botao('Ir para a votação', seguir))
  }
  if (v.fase === 'votacao') {
    const votos = Object.entries(v.votos).filter(([id]) => +id !== EU)
    c.append(el('p', {}, votos.length ? 'Votos até agora: ' + votos.map(([id, a]) => `${nome(id)} em ${nome(a)}`).join('; ') + '.' : 'Ninguém votou ainda.'),
      el('p', {}, el('label', {}, 'Seu voto: ', seletor(opcoesJogador(v.jogadores.filter(j => j.vivo && j.id !== EU).map(j => j.id)), v.votos[EU] === undefined ? '' : String(v.votos[EU]),
        x => fazer({ tipo: 'votar', jogador: EU, alvo: x === '' ? null : +x })))),
      el('p', {}, 'O restante dos bots vota depois de você.'), botao('Encerrar a votação', seguir))
  }
  return c
}

let rascunho = { tipo: 'desconfio', alvo: '', papel: 'vidente' }
function caixaFala(v) {
  const mortos = v.canal === 'mortos'
  const tipos = mortos
    ? [['desconfio', 'Desconfio de…'], ['vi', 'Vi que… é…']]
    : [['desconfio', 'Desconfio de…'], ['defendo', 'Defendo…'], ['sou', 'Eu sou…'], ['vi', 'Vi que… é…'], ['pergunta', 'Por que você votou assim…?']]
  if (!tipos.some(([t]) => t === rascunho.tipo)) rascunho.tipo = 'desconfio'
  const alvos = v.jogadores.filter(j => j.id !== EU && (mortos || j.vivo)).map(j => j.id)
  if (!alvos.includes(+rascunho.alvo) || rascunho.alvo === '') rascunho.alvo = String(alvos[0])
  const papeis = [...new Set(v.composicao)].map(x => [x, PAPEIS[x].nome])
  const resultados = [...papeis, ['aura:boa', 'aura boa'], ['aura:ma', 'aura má'], ['aura:desconhecida', 'aura desconhecida']]
  const lista = rascunho.tipo === 'vi' ? resultados : papeis
  if (!lista.some(([x]) => x === rascunho.papel)) rascunho.papel = lista[0][0]
  const { tipo } = rascunho
  return el('div', {}, el('div', { textContent: mortos ? 'Falar com os mortos:' : 'Falar:' }),
    seletor(tipos, tipo, x => { rascunho.tipo = x; desenhar() }), ' ',
    tipo !== 'sou' && seletor(alvos.map(i => [String(i), nome(i)]), rascunho.alvo, x => { rascunho.alvo = x }), ' ',
    (tipo === 'sou' || tipo === 'vi') && seletor(lista, rascunho.papel, x => { rascunho.papel = x }), ' ',
    botao('Dizer', () => {
      const f = { tipo }
      if (tipo !== 'sou') f.alvo = +rascunho.alvo
      if (tipo === 'sou') f.papel = rascunho.papel
      if (tipo === 'vi') { if (rascunho.papel.startsWith('aura:')) f.aura = rascunho.papel.slice(5); else f.papel = rascunho.papel }
      falar(f)
    }))
}

// ---------- registro ----------
function textoFala(f) {
  const n = f.alvo != null ? nome(f.alvo) : ''
  return {
    sou: () => `Eu sou ${PAPEIS[f.papel].nome}.`,
    vi: () => `Vi que ${n} ${f.papel ? `é ${PAPEIS[f.papel].nome}` : `tem aura ${AURAS[f.aura]}`}.`,
    desconfio: () => `Desconfio de ${n}.`, defendo: () => `Defendo ${n}.`,
    pergunta: () => `${n}, por que você votou assim?`,
    motivo: () => `Votei em ${n} ${{ visao: 'porque alguém disse ter visto o papel.', maioria: 'porque muita gente desconfiava.', intuicao: 'por intuição.' }[f.razao] ?? '.'}`,
  }[f.tipo]()
}
function textoEvento(ev) {
  const a = ev.alvo != null ? nome(ev.alvo) : '', d = ev.de != null ? nome(ev.de) : ''
  switch (ev.tipo) {
    case 'fala': return `${ev.para ? '[mortos] ' : ''}${d}: "${textoFala(ev.fala)}"`
    case 'visao': return `${ev.de === EU ? 'Você viu' : `${d} viu`}: ${a} ${ev.papel ? `é ${PAPEIS[ev.papel].nome}` : `tem aura ${AURAS[ev.aura]}`}.`
    case 'morte': return `${a} ${{ noite: 'morreu durante a noite', voto: 'foi executado', tiro: 'morreu com o tiro', cacador: 'foi levado pelo Caçador' }[ev.causa]}. Era ${PAPEIS[ev.papel].nome}.`
    case 'ninguemMorreu': return 'Ninguém morreu durante a noite.'
    case 'reviveu': return `${a} voltou à vida.`
    case 'tiro': return `${d} é o Pistoleiro e atirou em ${a}.`
    case 'prefeito': return `${d} revelou ser o Prefeito. O voto dele vale 2.`
    case 'executado': return `A vila executou ${a} com ${ev.votos} voto(s).`
    case 'semExecucao': return ev.empate ? 'Votação empatada: ninguém foi executado.' : 'Votos insuficientes: ninguém foi executado.'
    case 'ataqueFalhou': return `O ataque da alcateia a ${a} falhou.`
    case 'pocaoUsada': return `A poção salvou ${a} e foi gasta.`
    case 'virouLobo': return `${d} agora é Lobisomem comum.`
    case 'segredo': return `(segredo) ${{
      proteger: () => `${d} protegeu ${a}.`, imune: () => `${a} é imune ao ataque dos lobos.`, salvo: () => `${a} foi salvo pelo Médico.`,
      morte: () => `${a} foi morto ${{ lobos: 'pelos lobos', assassino: 'pelo Assassino', veneno: 'pelo veneno da Bruxa' }[ev.causa]}.`,
    }[ev.acao]()}`
    default: return null
  }
}
function registro(v) {
  // fases mais recentes primeiro; dentro da fase, ordem natural
  const blocos = []
  let votos = null
  for (const ev of v.eventos) {
    if (ev.tipo === 'fase') { blocos.push({ titulo: `${FASES[ev.fase]} ${ev.dia}`, linhas: [] }); votos = null; continue }
    if (ev.tipo === 'fim') continue
    if (!blocos.length) blocos.push({ titulo: 'Início', linhas: [] })
    const { linhas } = blocos.at(-1)
    if (ev.tipo === 'voto') { // junta os votos numa linha só
      if (!votos) linhas.push(votos = { texto: 'Votos: ', n: 0 })
      votos.texto += `${votos.n++ ? '; ' : ''}${nome(ev.de)} → ${ev.alvo == null ? 'ninguém' : nome(ev.alvo)}`
      continue
    }
    const texto = textoEvento(ev)
    if (texto) linhas.push({ texto, meu: ev.de === EU || ev.alvo === EU })
  }
  return el('div', { id: 'log' }, blocos.reverse().filter((b, i) => i === 0 || b.linhas.length).map(b => [
    el('h3', { textContent: b.titulo }), b.linhas.length ? b.linhas.map(l => el('p', { className: l.meu ? 'meu' : '', textContent: l.texto })) : el('p', {}, 'Nada ainda.')]))
}

function desenhar(topo = false) {
  tela.replaceChildren(...(jogo ? telaJogo() : telaPreparo()).flat(9).filter(x => x))
  salvar()
  if (topo) scrollTo(0, 0)
}
desenhar()

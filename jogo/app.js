// Jogo presencial: um celular só, passado de mão em mão. Sem bots; a conversa é de viva voz.
import { PAPEIS, OBJETIVO, MIN_JOGADORES, MAX_JOGADORES, MESA_PEQUENA, mesaPadrao, problemasDaMesa, criarPartida, aplicar, visao, vivos, ehLobo, pesoDoVoto } from './motor.js'

const CHAVE = 'lobisomem-mesa-1'
const AURAS = { boa: 'boa', ma: 'má', desconhecida: 'desconhecida' }
const TIMES = { vila: 'da vila', lobos: 'dos lobos', solo: 'sozinho' }
const ORD = ['', 'Primeir', 'Segund', 'Terceir', 'Quart', 'Quint', 'Sext', 'Sétim', 'Oitav', 'Non', 'Décim']
const TEXTO = { // na mesa presencial os mortos estão na sala, então o Médium não tem conversa secreta
  medium: 'Uma vez por partida, traz de volta à vida alguém da vila.',
}
const textoPapel = p => TEXTO[p] ?? PAPEIS[p].texto
const tela = document.getElementById('tela')

const inicial = () => ({
  nomes: [], papeis: [], livre: false, minutos: 3,
  etapa: 'inicio', jogo: null, fila: [], i: 0, relogio: null, noticia: '',
})
let S = inicial()
// nunca salvo: ao recarregar, a tela volta sempre para "passe o celular"
let priv = { aberto: false, acao: null, alvo: null, visto: null }
let ui = { livro: false, confirmaSair: false, aviso: '', quemDia: null, focoNome: false }

try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s?.etapa) S = { ...inicial(), ...s } } catch { /* nada salvo */ }
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)) } catch { /* segue sem salvar */ } }

// ---------- elementos ----------
function h(tag, props = {}, ...filhos) {
  const [nome, ...classes] = tag.split('.')
  const n = document.createElement(nome)
  if (classes.length) n.className = classes.join(' ')
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== false) k in n && !k.includes('-') ? (n[k] = v) : n.setAttribute(k, v)
  n.append(...filhos.flat(9).filter(x => x != null && x !== false && x !== ''))
  return n
}
const b = (texto, onclick, classe = '', extra = {}) => h(`button.b${classe && '.' + classe}`, { type: 'button', onclick, ...extra }, texto)
const p = (texto, classe = '') => h(classe ? `p.${classe}` : 'p', {}, texto)
const img = (arquivo, alt, classe) => h(`div.gravura.${classe}`, {}, h('img', { src: `arte/${arquivo}.png`, alt }))
const carta = (id, alt = '') => h(`div.gravura.carta${ehLobo(id) ? '.lobos' : ''}`, {}, h('img', { src: `arte/${id}.png`, alt }))
const svg = texto => { const t = document.createElement('template'); t.innerHTML = texto; return t.content.firstElementChild }
const cruz = () => svg('<svg class="cruz" viewBox="0 0 44 40" aria-hidden="true"><path d="M4 6 Q8 2 12 6 Q22 16 38 33 Q41 37 36 38 Q31 38 27 32 Q16 18 4 6Z"/><path d="M39 3 Q42 6 38 10 Q24 22 10 37 Q6 40 4 35 Q4 31 9 27 Q22 16 34 3 Q37 0 39 3Z"/></svg>')
const nome = id => S.jogo.jogadores[id].nome
const juntar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`
const ordinal = (n, letra) => ORD[n] ? ORD[n] + letra : `${n}${letra === 'a' ? 'ª' : 'º'}`

/** Lista de nomes para escolher um. */
const escolha = (ids, atual, mudar) => h('div.lista', {}, ids.map(id => h('button.linha', { type: 'button', 'aria-pressed': String(atual === id), onclick: () => mudar(atual === id ? null : id) },
  h('span', {}, nome(id)), atual === id ? cruz() : h('span.caixinha', { 'aria-hidden': 'true' }))))

// ---------- mudança de etapa ----------
function ir(etapa, fila) {
  S.etapa = etapa
  if (fila) { S.fila = fila; S.i = 0 }
  fecharPrivado()
  ui.aviso = ''; ui.livro = false; ui.confirmaSair = false; ui.quemDia = null
  desenhar(true)
}
const fecharPrivado = () => { priv = { aberto: false, acao: null, alvo: null, visto: null } }
const agir = acao => { S.jogo = aplicar(S.jogo, acao) }
const idsVivos = () => vivos(S.jogo).map(j => j.id)

function proximo(aoFim) {
  S.i++
  fecharPrivado()
  if (S.i >= S.fila.length) aoFim(); else desenhar(true)
}

function comecar() {
  S.jogo = criarPartida({ nomes: S.nomes, papeis: papeisDaMesa(), semente: crypto.getRandomValues(new Uint32Array(1))[0], verNaHora: true })
  S.noticia = ''
  ir('papeis', S.jogo.jogadores.map(j => j.id))
}
const anoitecer = () => ir('noite', idsVivos())
function amanhecer() { agir({ tipo: 'avancar' }); ir(S.jogo.fase === 'fim' ? 'fim' : 'amanhecer') }
function abrirConversa() {
  sino(0.001) // libera o áudio no toque, para o sino funcionar no fim
  S.noticia = ''
  S.relogio = { total: S.minutos * 60, resta: S.minutos * 60, fim: Date.now() + S.minutos * 60000 }
  ir('discussao')
}
function abrirVotacao() { S.relogio = null; agir({ tipo: 'avancar' }); ir('votacao', idsVivos()) }
function apurar() { agir({ tipo: 'avancar' }); ir('sentenca') }

// ---------- preparação ----------
const papeisDaMesa = () => S.livre ? S.papeis : S.nomes.length >= MIN_JOGADORES ? mesaPadrao(S.nomes.length) : []

function telaInicio() {
  return [img('lobo', 'Xilogravura de um lobo diante da lua cheia', 'capa'), h('div.corpo', {},
    h('h1.grito', { style: 'font-size:min(19vw,86px)' }, 'Lobisomem'),
    p('De dia, a vila conversa e condena. De noite, os lobos escolhem. Um celular basta para a mesa toda.'),
    h('div.fim', {}, b(S.nomes.length ? 'Montar a mesa' : 'Reunir a vila', () => ir('preparo'), 'cheio'), b('Conhecer os personagens', () => { ui.livro = true; desenhar(true) })))]
}

function telaPreparo() {
  const n = S.nomes.length, papeis = papeisDaMesa(), dif = n - papeis.length
  const qtd = x => papeis.filter(y => y === x).length
  const mudar = l => { S.livre = true; S.papeis = l; desenhar() }
  const juntarNome = () => {
    const campo = document.getElementById('nome'), v = campo.value.trim().replace(/\s+/g, ' ')
    if (!v) return
    if (S.nomes.some(x => x.toLowerCase() === v.toLowerCase())) ui.aviso = `Já existe ${v} na mesa. Use um apelido.`
    else if (n >= MAX_JOGADORES) ui.aviso = `A mesa vai até ${MAX_JOGADORES} pessoas.`
    else { S.nomes.push(v); ui.aviso = '' }
    ui.focoNome = true
    desenhar()
  }
  const problemas = n < MIN_JOGADORES ? [`Faltam ${MIN_JOGADORES - n} ${MIN_JOGADORES - n === 1 ? 'pessoa' : 'pessoas'} para começar.`]
    : dif > 0 ? [`Falta escolher ${dif} ${dif === 1 ? 'personagem' : 'personagens'}.`]
    : dif < 0 ? [`Há ${-dif} ${dif === -1 ? 'personagem' : 'personagens'} a mais. Tire para continuar.`] : problemasDaMesa(papeis)
  return [h('div.faixa', {}, h('h1', {}, 'A mesa')), h('div.corpo', {},
    h('h2', {}, `Quem joga (${n})`),
    h('form.campo', { onsubmit: ev => { ev.preventDefault(); juntarNome() } },
      h('input', { id: 'nome', maxLength: 14, placeholder: 'Nome', 'aria-label': 'Nome do jogador', autocomplete: 'off', enterKeyHint: 'done' }), h('button.b.cheio', { type: 'submit' }, 'Juntar')),
    ui.aviso && p(ui.aviso, 'aviso'),
    h('div.lista', {}, S.nomes.map((x, k) => h('div.linha', {}, h('span', {}, x), h('button.passo', { type: 'button', 'aria-label': `Tirar ${x}`, onclick: () => { S.nomes.splice(k, 1); ui.aviso = ''; desenhar() } }, '×')))),
    h('h2', { style: 'margin-top:14px' }, 'Tempo de conversa'),
    h('div', { style: 'display:flex;align-items:center;gap:14px' },
      h('button.passo', { type: 'button', 'aria-label': 'Um minuto a menos', disabled: S.minutos <= 1, onclick: () => { S.minutos--; desenhar() } }, '−'),
      h('span', { style: 'font-size:24px' }, `${S.minutos} ${S.minutos === 1 ? 'minuto' : 'minutos'}`),
      h('button.passo', { type: 'button', 'aria-label': 'Um minuto a mais', disabled: S.minutos >= 15, onclick: () => { S.minutos++; desenhar() } }, '+')),
    n >= MIN_JOGADORES && [
      h('h2', { style: 'margin-top:14px' }, `Personagens (${papeis.length} de ${n})`),
      p(S.livre ? 'Para trocar, tire um e ponha outro.' : 'Esta é a mesa sugerida para vocês. Para trocar, tire um e ponha outro.'),
      (S.livre || dif > 0) && h('div.dupla', {}, dif > 0 && b('Completar com Aldeões', () => mudar([...papeis, ...Array(dif).fill('aldeao')])), S.livre && b('Voltar à sugerida', () => { S.livre = false; desenhar() })),
      h('div', {}, Object.keys(PAPEIS).map(id => h('div.papelRow', {},
        h('span', {}, PAPEIS[id].nome, h('small', {}, textoPapel(id))),
        h('button.passo', { type: 'button', 'aria-label': `Tirar ${PAPEIS[id].nome}`, disabled: !qtd(id), onclick: () => { const l = [...papeis]; l.splice(l.indexOf(id), 1); mudar(l) } }, '−'),
        h('b', {}, String(qtd(id))),
        h('button.passo', { type: 'button', 'aria-label': `Pôr ${PAPEIS[id].nome}`, disabled: dif <= 0, onclick: () => { if (papeis.length < n) mudar([...papeis, id]) } }, '+')))),
    ],
    h('div.fim', {}, problemas.map(x => p(x, 'it')), b('Sortear os papéis', comecar, 'sangue', { disabled: problemas.length > 0 }), b('Voltar', () => ir('inicio'))))]
}

// ---------- passar o celular ----------
function telaPasse(id, motivo, textoBotao) {
  return [h('div.passe', {}, p('Passe o celular para', 'it'), h('h1.grito', {}, nome(id)), p(motivo),
    b(textoBotao ?? `Sou ${nome(id)}, estou só`, () => { priv.aberto = true; desenhar(true) }, 'cheio', { style: 'margin-top:20px;min-height:64px' }))]
}

function telaPapel() {
  const id = S.fila[S.i]
  if (!priv.aberto) return telaPasse(id, 'Ninguém mais pode olhar a tela. Aqui está o seu papel.')
  const v = visao(S.jogo, id), pap = PAPEIS[v.papel]
  const bando = v.jogadores.filter(j => j.id !== id && ehLobo(v.papel) && ehLobo(j.papel))
  return [carta(v.papel), h('div.corpo', {},
    h('div', {}, p(`${v.nome}, esta é a sua sorte:`, 'it'), h('h1.grito', { style: 'font-size:min(16vw,68px)' }, pap.nome)),
    p(textoPapel(v.papel)), OBJETIVO[pap.time] && p(OBJETIVO[pap.time]),
    ehLobo(v.papel) && p(bando.length ? `Caçam com você: ${juntar(bando.map(j => `${j.nome} (${PAPEIS[j.papel].nome})`))}.` : 'Você caça sem companhia.', 'duplo'),
    h('div.fim', {}, b('Já vi. Esconder e passar', () => proximo(anoitecer), 'cheio')))]
}

// ---------- noite ----------
const VERBO = {
  ver: ['Quem você quer desvendar?', 'Olhar'], proteger: ['Quem você protege esta noite?', 'Proteger'],
  pocao: ['Quem recebe a poção de proteção?', 'Dar a poção a'], veneno: ['Quem bebe o veneno?', 'Envenenar'],
  reviver: ['Quem volta à vida?', 'Reviver'], atacar: ['Quem a alcateia ataca?', 'Atacar'], matar: ['Quem você mata esta noite?', 'Matar'],
  marcar: ['Quem morre junto, se você morrer?', 'Marcar'], atirar: ['Em quem você atira?', 'Atirar em'],
}
const ROTULO = { pocao: 'Poção', veneno: 'Veneno', renunciar: 'Virar Lobisomem', ver: 'Olhar um papel' }

function telaNoite() {
  const id = S.fila[S.i], ultimo = S.i === S.fila.length - 1
  if (!priv.aberto) return telaPasse(id, S.i === 0 ? 'A vila dorme. Cada um pega o celular na sua vez, tenha poder ou não.' : 'Olhos fechados, os outros.')
  const v = visao(S.jogo, id)
  const passar = () => proximo(amanhecer)
  if (S.jogo.noite[id]?.ver !== undefined) priv.visto ??= v.eventos.findLast(x => x.tipo === 'visao' && x.de === id) // recarregou depois de olhar
  const botaoPassar = texto => b(ultimo ? `${texto}. Amanhece` : `${texto} e passar`, passar, 'cheio')
  const topo = h('div.faixa', {}, p(`${v.nome}, ${PAPEIS[v.papel].nome}`, 'it'), h('h1', { style: 'font-size:42px' }, priv.visto ? 'Você viu' : `${ordinal(S.jogo.dia, 'a')} noite`))

  if (priv.visto) return [topo, priv.visto.papel && carta(priv.visto.papel), h('div.corpo', {},
    p(`${nome(priv.visto.alvo)} ${priv.visto.papel ? 'é' : 'tem aura'}`, 'it'), h('h1.grito', {}, priv.visto.papel ? PAPEIS[priv.visto.papel].nome : AURAS[priv.visto.aura]),
    priv.visto.aura && p({ boa: 'É alguém da vila.', ma: 'É lobo.', desconhecida: 'Pode ser Bruxa, Médium, Pistoleiro, Lobo Alfa, Bobo ou Assassino.' }[priv.visto.aura]),
    h('div.fim', {}, botaoPassar('Esconder')))]

  const linhas = [topo]
  const corpo = h('div.corpo')
  linhas.push(corpo)
  if (ehLobo(v.papel)) {
    const bando = v.jogadores.filter(j => j.id !== id && j.vivo && ehLobo(j.papel))
    if (bando.length) corpo.append(p(`Alcateia: ${juntar(bando.map(j => j.nome))}.`))
    const votos = Object.entries(v.votosLobos).filter(([l]) => +l !== id)
    if (votos.length) corpo.append(p(votos.map(([l, a]) => `${nome(l)} quer atacar ${nome(a)}.`).join(' '), 'aviso'))
    for (const x of v.eventos.filter(x => x.tipo === 'visao' && x.de !== id && x.dia === v.dia)) corpo.append(p(`${nome(x.de)} viu que ${nome(x.alvo)} é ${PAPEIS[x.papel].nome}.`, 'aviso'))
  }
  const falhou = v.eventos.find(x => x.tipo === 'ataqueFalhou' && x.dia === v.dia - 1)
  if (falhou) corpo.append(p(`Na noite passada, o ataque a ${nome(falhou.alvo)} falhou.`))
  if (v.papel === 'bruxa') corpo.append(p(`Resta: ${juntar([v.recursos.pocao && 'a poção', v.recursos.veneno && 'o veneno'].filter(Boolean)) || 'nada'}.`))
  if (ehLobo(v.papel) && v.dia === 1 && v.jogadores.length <= MESA_PEQUENA) corpo.append(p('Numa mesa tão pequena, ninguém ataca na primeira noite.'))

  const acoes = v.acoes
  if (!acoes.length) { // todos tocam na tela, para o tempo não entregar quem tem poder
    corpo.append(p('Você não tem o que fazer agora. Toque num nome qualquer, para ninguém perceber pelo tempo.'),
      escolha(idsVivos().filter(x => x !== id), priv.alvo, x => { priv.alvo = x; desenhar() }),
      h('div.fim', {}, b(ultimo ? 'Pronto. Amanhece' : 'Pronto, esconder e passar', passar, 'cheio', { disabled: priv.alvo === null })))
    return linhas
  }
  if (acoes.length > 1) {
    priv.acao ??= acoes[0].tipo
    corpo.append(h('div.dupla', {}, acoes.map(a => b(ROTULO[a.tipo] ?? a.rotulo, () => { priv.acao = a.tipo; priv.alvo = v.escolhas[a.tipo] ?? null; desenhar() }, priv.acao === a.tipo ? 'cheio' : '', { 'aria-pressed': String(priv.acao === a.tipo) }))))
  }
  const a = acoes.find(x => x.tipo === priv.acao) ?? acoes[0]
  if (a.tipo === 'renunciar') {
    corpo.append(p('Você deixa de ver papéis para sempre e passa a votar no ataque, já nesta noite.'),
      h('div.fim', {}, b('Virar Lobisomem', () => { agir({ tipo: 'agir', jogador: id, acao: 'renunciar' }); priv.acao = null; priv.alvo = null; desenhar(true) }, 'sangue')))
    return linhas
  }
  const marcado = a.tipo === 'marcar' ? v.recursos.marcado : null
  const alvo = priv.alvo ?? (a.alvos.includes(marcado) ? marcado : null)
  const feitas = acoes.filter(x => x.tipo !== a.tipo && v.escolhas[x.tipo] !== undefined)
  corpo.append(h('h2', {}, VERBO[a.tipo][0]), escolha(a.alvos, alvo, x => { priv.alvo = x; desenhar() }))
  const executar = () => {
    if (alvo !== null) agir({ tipo: 'agir', jogador: id, acao: a.tipo, alvo })
    if (a.tipo === 'ver' && alvo !== null) { priv.visto = visao(S.jogo, id).eventos.findLast(x => x.tipo === 'visao' && x.de === id); desenhar(true) } else passar()
  }
  const rodape = h('div.fim')
  if (feitas.length) rodape.append(p(`Já escolhido: ${feitas.map(x => `${ROTULO[x.tipo].toLowerCase()} para ${nome(v.escolhas[x.tipo])}`).join(', ')}.`))
  if (acoes.length > 1 && a.tipo !== 'ver' && alvo !== null && v.escolhas[a.tipo] !== alvo) {
    rodape.append(b(`Guardar escolha: ${nome(alvo)}`, () => { agir({ tipo: 'agir', jogador: id, acao: a.tipo, alvo }); desenhar() }))
  }
  rodape.append(alvo !== null ? b(`${VERBO[a.tipo][1]} ${nome(alvo)}`, executar, 'sangue')
    : b(feitas.length ? 'Esconder e passar' : a.tipo === 'atacar' ? 'Não escolher ninguém' : 'Não usar o poder', () => {
      if (v.escolhas[a.tipo] !== undefined || marcado != null) agir({ tipo: 'agir', jogador: id, acao: a.tipo, alvo: null })
      passar()
    }))
  corpo.append(rodape)
  return linhas
}

// ---------- dia ----------
function noticias(filtro) {
  const l = []
  for (const x of S.jogo.eventos.filter(filtro)) {
    const quem = x.alvo != null ? nome(x.alvo) : ''
    if (x.tipo === 'morte') l.push([`${quem} ${{ noite: 'foi achado sem vida ao amanhecer.', cacador: 'morreu junto, levado pelo Caçador.', tiro: 'caiu com o tiro.', voto: 'foi à forca.' }[x.causa]} `, h('span.grito', {}, `Era ${PAPEIS[x.papel].nome}.`)])
    if (x.tipo === 'ninguemMorreu') l.push('Ninguém morreu esta noite.')
    if (x.tipo === 'reviveu') l.push(`${quem} voltou à vida.`)
    if (x.tipo === 'tiro') l.push(`${nome(x.de)} é o Pistoleiro e atirou em ${quem}.`)
    if (x.tipo === 'prefeito') l.push(`${nome(x.de)} é o Prefeito. O voto dele agora vale dois.`)
  }
  return l.map(t => p(t))
}
const doDia = x => x.dia === S.jogo.dia && x.quando === 'discussao'

function telaAmanhecer() {
  return [img('vila', 'Xilogravura da vila ao nascer do sol', 'vila'), h('div.corpo', {}, h('h1', {}, `${ordinal(S.jogo.dia, 'o')} dia`), p('Ponha o celular no meio da mesa.', 'it'),
    h('div.duplo', { style: 'font-size:23px;display:flex;flex-direction:column;gap:10px' }, noticias(doDia)),
    p(`Ainda vivem ${idsVivos().length}: ${juntar(idsVivos().map(nome))}.`),
    h('div.fim', {}, b(`Abrir a conversa (${S.minutos} min)`, abrirConversa, 'cheio')))]
}

const restante = () => { const r = S.relogio; return r ? Math.max(0, r.fim ? (r.fim - Date.now()) / 1000 : r.resta) : 0 }
const mmss = s => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
function pausar() { S.relogio.resta = restante(); S.relogio.fim = null }
function retomar() { if (S.relogio.resta > 0) S.relogio.fim = Date.now() + S.relogio.resta * 1000 }

function vela() {
  const r = restante(), f = Math.min(1, r / (S.relogio?.total || 1)), topo = 176 - f * 102
  const chama = r > 0 ? `<g transform="translate(0 ${topo - 74})"><path d="M30 8 Q50 36 40 54 Q34 64 26 60 Q12 52 20 34 Q24 24 30 8Z" fill="#b8260f" stroke="#181310" stroke-width="3.5"/><path d="M30 34 Q36 46 30 54 Q24 48 30 34Z" fill="#d9d3c3"/></g>` : ''
  let marcas = ''
  for (let y = 104; y < 190; y += 20) if (y > topo + 8) marcas += `M34 ${y} L46 ${y} `
  return `<path d="M14 ${topo} L46 ${topo} L46 196 L14 196Z" fill="#d9d3c3" stroke="#181310" stroke-width="4"/>
    <path d="M14 ${topo} Q10 ${topo + 10} 17 ${topo + 16} Q22 ${topo + 20} 20 ${topo + 8} L30 ${topo + 5} Q34 ${topo + 26} 40 ${topo + 14} L46 ${topo}Z" fill="#181310"/>
    <path d="${marcas || 'M0 0'}M30 ${topo} L30 ${topo - 14}" fill="none" stroke="#181310" stroke-width="3"/>${chama}<path d="M4 196 L56 196 L48 212 L12 212Z" fill="#181310"/>`
}

const abas = ativa => h('nav.abas', { 'aria-label': 'Dia' }, [['discussao', 'Discussão'], ['votacao', 'Votação'], ['livro', 'Papéis']].map(([k, t]) =>
  h('button', { type: 'button', 'aria-current': k === ativa ? 'page' : undefined, onclick: () => { ui.livro = k === 'livro'; ui.abaVoto = k === 'votacao'; desenhar(true) } }, t)))

function telaDiscussao() {
  if (ui.quemDia !== null) return telaPoderDoDia()
  if (ui.abaVoto) return [h('div.faixa', {}, h('h1', {}, 'Votação')), h('div.corpo', {},
    p(`Cada um dos ${idsVivos().length} vivos pega o celular e vota em segredo. Os votos são lidos juntos, no fim.`),
    p('Vai à forca quem tiver mais votos, com pelo menos metade dos vivos. Empate não condena ninguém.'),
    h('div.fim', {}, b('Encerrar a conversa e votar', abrirVotacao, 'sangue'))), abas('votacao')]
  const parado = !S.relogio.fim, acabou = restante() <= 0
  const mortos = S.jogo.jogadores.filter(j => !j.vivo)
  return [h('div.corpo', {}, h('h1', { style: 'font-size:42px' }, `${ordinal(S.jogo.dia, 'o')} dia`), noticias(doDia),
    h('div.duplo.relogio', {}, h('div', {},
      h('div.numero', { id: 'numero', role: 'timer' }, mmss(restante())), h('p.it', { id: 'legenda' }, acabou ? 'A vela apagou.' : parado ? 'Conversa pausada' : 'até a vela apagar'),
      h('div.dupla', { style: 'margin-top:14px' },
        b(parado ? 'Seguir' : 'Pausar', () => { parado ? retomar() : pausar(); desenhar() }, '', { id: 'pausa', disabled: acabou }),
        b('Mais 1 min', () => { const r = S.relogio, corre = !!r.fim || acabou; pausar(); r.resta += 60; r.total = Math.max(r.total, r.resta); if (corre) retomar(); desenhar() }))),
      svg(`<svg class="vela" id="vela" viewBox="0 0 60 214" aria-hidden="true">${vela()}</svg>`)),
    p(`Vivos: ${juntar(idsVivos().map(nome))}.`),
    mortos.length > 0 && p(['Mortos: ', mortos.map((j, k) => [k ? ', ' : '', h('span.morto', {}, j.nome), ` (${PAPEIS[j.papel].nome})`]), '.']),
    h('div.fim', {}, b('Usar um poder de dia', () => { ui.corria = !!S.relogio.fim; pausar(); ui.quemDia = 'lista'; desenhar(true) }), b('Encerrar a conversa e votar', abrirVotacao, 'sangue'))), abas('discussao')]
}

/** Prefeito e Pistoleiro agem de dia. Qualquer um pode pegar o celular, para não entregar quem tem poder. */
function telaPoderDoDia() {
  const sair = () => { ui.quemDia = null; fecharPrivado(); if (ui.corria) retomar(); desenhar(true) }
  if (ui.quemDia === 'lista') return [h('div.faixa', {}, h('h1', {}, 'Quem é você?')), h('div.corpo', {},
    p('A conversa está pausada. O Prefeito e o Pistoleiro agem aqui, mas qualquer um pode entrar para rever o próprio papel ou blefar.'),
    h('div.lista', {}, idsVivos().map(id => h('button.linha', { type: 'button', onclick: () => { ui.quemDia = id; desenhar(true) } }, nome(id)))),
    h('div.fim', {}, b('Voltar à conversa', sair)))]
  const id = ui.quemDia
  if (!priv.aberto) return telaPasse(id, 'Só você olha agora.')
  const v = visao(S.jogo, id), a = v.acoes.find(x => x.tipo === 'atirar' || x.tipo === 'revelar')
  const fazer = alvo => {
    agir({ tipo: 'agir', jogador: id, acao: a.tipo, alvo })
    if (a.tipo === 'atirar') sino(.25)
    if (S.jogo.fase === 'fim') return ir('fim')
    sair()
  }
  return [h('div.faixa', {}, p(v.nome, 'it'), h('h1', { style: 'font-size:42px' }, PAPEIS[v.papel].nome)), h('div.corpo', {}, p(textoPapel(v.papel)),
    a?.tipo === 'atirar' && [h('h2', {}, VERBO.atirar[0]), p(`Balas: ${v.recursos.balas}. O tiro é anunciado a todos.`), escolha(a.alvos, priv.alvo, x => { priv.alvo = x; desenhar() })],
    !a && p(['prefeito', 'pistoleiro'].includes(v.papel) ? 'Você não pode usar seu poder agora.' : 'Este papel não age de dia.', 'it'),
    h('div.fim', {}, a?.tipo === 'revelar' && b('Revelar a todos que sou o Prefeito', () => fazer(), 'sangue'),
      a?.tipo === 'atirar' && priv.alvo !== null && b(`Atirar em ${nome(priv.alvo)}`, () => fazer(priv.alvo), 'sangue'), b('Esconder e voltar', sair, 'cheio')))]
}

function telaVotacao() {
  const id = S.fila[S.i], n = S.fila.length
  if (!priv.aberto) return telaPasse(id, S.i === 0 ? 'Começa a votação. Cada um vota em segredo.' : `Já ${S.i === 1 ? 'votou 1' : `votaram ${S.i}`} de ${n}.`)
  const votar = alvo => { agir({ tipo: 'votar', jogador: id, alvo }); proximo(apurar) }
  return [h('div.faixa', {}, p(`Só ${nome(id)} olha agora`, 'it'), h('h1', {}, 'Quem vai à forca?')), h('div.corpo', {},
    escolha(idsVivos().filter(x => x !== id), priv.alvo, x => { priv.alvo = x; desenhar() }),
    h('div.fim', {}, b(priv.alvo === null ? 'Escolha um nome' : `Votar em ${nome(priv.alvo)}`, () => votar(priv.alvo), 'sangue', { disabled: priv.alvo === null }), b('Não voto em ninguém', () => votar(null)),
      p(`${S.i} de ${n} já votaram. Os votos só são lidos quando todos terminarem.`, 'segredo')))]
}

function telaSentenca() {
  const ev = S.jogo.eventos.filter(x => x.quando === 'votacao')
  const dia = ev.at(-1).dia, deste = ev.filter(x => x.dia === dia)
  const exec = deste.find(x => x.tipo === 'executado'), sem = deste.find(x => x.tipo === 'semExecucao')
  const grupos = new Map()
  for (const x of deste.filter(x => x.tipo === 'voto')) grupos.set(x.alvo, [...(grupos.get(x.alvo) ?? []), x.de])
  const peso = l => l.reduce((s, x) => s + pesoDoVoto(S.jogo.jogadores[x]), 0)
  const ordem = [...grupos].sort((a, c) => (a[0] === null) - (c[0] === null) || peso(c[1]) - peso(a[1]))
  return [h('div.faixa', {}, p('A vila decidiu', 'it'), h('h1', {}, exec ? `${nome(exec.alvo)} vai à forca` : 'Ninguém vai à forca')), h('div.corpo', {},
    h('div', { style: 'font-size:23px' }, exec ? noticias(x => x.dia === dia && x.quando === 'votacao' && x.tipo === 'morte') : p(sem?.empate ? 'A votação empatou.' : 'Nenhum nome juntou metade dos vivos.')),
    h('div.votos.duplo', {}, ordem.map(([alvo, l]) => p(alvo === null ? `Sem voto: ${juntar(l.map(nome))}.` : `${nome(alvo)}, ${peso(l)} ${peso(l) === 1 ? 'voto' : 'votos'}: ${juntar(l.map(x => nome(x) + (pesoDoVoto(S.jogo.jogadores[x]) > 1 ? ' (vale 2)' : '')))}.`))),
    h('div.fim', {}, S.jogo.fase === 'fim' ? b('Ver o desfecho', () => ir('fim'), 'cheio') : b('Cai a noite', anoitecer, 'cheio')))]
}

// ---------- fim ----------
function telaFim() {
  const j = S.jogo, titulo = { vila: 'A vila venceu', lobos: 'Os lobos venceram', bobo: 'O Bobo venceu', assassino: 'O Assassino venceu', empate: 'Ninguém venceu' }[j.vencedor]
  const crônica = []
  for (let d = 1; d <= j.dia; d++) {
    const l = []
    for (const x of j.eventos.filter(x => x.dia === d)) {
      const a = x.alvo != null ? nome(x.alvo) : '', de = x.de != null ? nome(x.de) : ''
      if (x.tipo === 'visao') l.push(`${de} viu que ${a} ${x.papel ? `é ${PAPEIS[x.papel].nome}` : `tem aura ${AURAS[x.aura]}`}.`)
      if (x.tipo === 'segredo') l.push({ proteger: `${de} protegeu ${a}.`, imune: `Os lobos atacaram ${a}, que é imune.`, salvo: `${a} foi salvo pelo Médico.`, morte: `${a} foi morto ${{ lobos: 'pelos lobos', assassino: 'pelo Assassino', veneno: 'pelo veneno da Bruxa' }[x.causa]}.` }[x.acao])
      if (x.tipo === 'pocaoUsada') l.push(`A poção da Bruxa salvou ${a}.`)
      if (x.tipo === 'virouLobo') l.push(`${de} deixou de ver papéis e virou Lobisomem.`)
      if (x.tipo === 'reviveu') l.push(`${a} voltou à vida.`)
      if (x.tipo === 'tiro') l.push(`${de} atirou em ${a}.`)
      if (x.tipo === 'morte' && x.causa === 'cacador') l.push(`${a} foi levado pelo Caçador.`)
      if (x.tipo === 'executado') l.push(`A vila enforcou ${a}.`)
      if (x.tipo === 'semExecucao') l.push('A vila não enforcou ninguém.')
    }
    if (l.length) crônica.push(h('h2', { style: 'font-size:26px;margin-top:8px' }, `${ordinal(d, 'a')} noite e dia`), l.map(t => p(t)))
  }
  return [j.vencedor === 'vila' || j.vencedor === 'empate' ? img('vila', 'Xilogravura da vila', 'vila') : carta(j.vencedor === 'lobos' ? 'lobo' : j.vencedor), h('div.corpo', {},
    h('h1.grito', {}, titulo), j.vencedores.length > 0 && p(`${j.vencedores.length > 1 ? 'Vencem' : 'Vence'} ${juntar(j.vencedores.map(nome))}.`),
    h('div.lista', {}, j.jogadores.map(x => h('div.linha', {}, h(x.vivo ? 'span' : 'span.morto', {}, x.nome), h('small', {}, PAPEIS[x.papelInicial].nome)))),
    h('h2', { style: 'margin-top:12px' }, 'O que ninguém viu'), crônica,
    h('div.fim', {}, b('Jogar de novo, mesma mesa', comecar, 'sangue'), b('Mudar a mesa', () => { S.jogo = null; ir('preparo') })))]
}

// ---------- livro de papéis ----------
function telaLivro() {
  const naMesa = S.jogo ? [...new Set(S.jogo.composicao)] : Object.keys(PAPEIS)
  const lista = Object.keys(PAPEIS).filter(x => naMesa.includes(x))
  return [h('div.faixa', {}, S.jogo && p('Nesta partida', 'it'), h('h1', {}, 'Personagens')), h('div.corpo.livro', {},
    lista.map(id => h('div.item', {}, carta(id), h('div', {}, h('h2', { style: 'font-size:27px' }, PAPEIS[id].nome + (S.jogo ? ` × ${S.jogo.composicao.filter(x => x === id).length}` : '')), p(`Joga ${TIMES[PAPEIS[id].time]}`, 'it'), p(textoPapel(id))))),
    !S.jogo && h('div.fim', {}, b('Voltar', () => { ui.livro = false; desenhar(true) }, 'cheio')),
    S.jogo && (ui.confirmaSair ? h('div.aviso', {}, p('Abandonar a partida? Ela não poderá ser retomada.'), h('div.dupla', { style: 'margin-top:10px' }, b('Abandonar', () => { S.jogo = null; S.relogio = null; ir('preparo') }, 'sangue'), b('Continuar', () => { ui.confirmaSair = false; desenhar() })))
      : b('Abandonar a partida', () => { ui.confirmaSair = true; desenhar() }))), S.jogo && abas('livro')]
}

// ---------- som, tela acesa, relógio ----------
let audio
function sino(volume = .5) {
  try {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)()
    audio.resume()
    for (const [f, v] of [[392, 1], [784, .5], [1108, .3], [1568, .15]]) {
      const o = audio.createOscillator(), g = audio.createGain()
      o.frequency.value = f; g.gain.setValueAtTime(volume * v * .5, audio.currentTime); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + 2.6)
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 2.7)
    }
  } catch { /* sem áudio */ }
}
let trava
async function manterAcesa() { try { if (S.jogo && document.visibilityState === 'visible' && (!trava || trava.released)) trava = await navigator.wakeLock?.request('screen') } catch { /* não permitido */ } }
document.addEventListener('visibilitychange', manterAcesa)

setInterval(() => {
  const r = S.relogio
  if (S.etapa !== 'discussao' || !r?.fim) return
  const falta = restante()
  if (falta <= 0) {
    pausar(); salvar(); sino(); navigator.vibrate?.([300, 150, 300])
    if (ui.quemDia === null) desenhar()
    return
  }
  const n = document.getElementById('numero')
  if (n && n.textContent !== mmss(falta)) { n.textContent = mmss(falta); document.getElementById('vela').innerHTML = vela() }
}, 250)

// ---------- desenhar ----------
const TELAS = { inicio: telaInicio, preparo: telaPreparo, papeis: telaPapel, noite: telaNoite, amanhecer: telaAmanhecer, discussao: telaDiscussao, votacao: telaVotacao, sentenca: telaSentenca, fim: telaFim }
function desenhar(topo = false) {
  if (S.etapa !== 'discussao') ui.abaVoto = false
  const y = scrollY
  tela.className = S.etapa === 'noite' ? 'noite' : ''
  tela.replaceChildren(...(ui.livro ? telaLivro() : TELAS[S.etapa]()).flat(9).filter(Boolean))
  if (ui.focoNome) { ui.focoNome = false; document.getElementById('nome')?.focus() }
  scrollTo(0, topo ? 0 : y)
  salvar(); manterAcesa()
}
if (S.etapa === 'discussao' && !S.relogio) S.relogio = { total: 60, resta: 0, fim: null }
desenhar(true)
for (const id of ['vila', ...Object.keys(PAPEIS)]) new Image().src = `arte/${id}.png` // já na memória: nenhuma carta demora a aparecer

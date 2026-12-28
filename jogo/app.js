// Jogo presencial: um celular só, passado de mão em mão. Sem bots; a conversa é de viva voz.
import { PAPEIS, objetivo, MIN_JOGADORES, MAX_JOGADORES, MESA_PEQUENA, mesaPadrao, mesaSurpresa, problemasDaMesa, criarPartida, aplicar, visao, vivos, ehLobo, ehMatilha, pesoDoVoto, podeVotar, semForcaHoje } from './motor.js'
import { REGRAS, comRegras, avisosDasRegras } from './regras.js'
import { ACOES, recado, publico, cronica } from './textos.js'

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
  nomes: [], papeis: [], livre: false, minutos: 3, regras: comRegras(), semSom: false,
  etapa: 'inicio', jogo: null, fila: [], i: 0, relogio: null, noticia: '', desfazer: null,
})
let S = inicial()
// nunca salvo: ao recarregar, a tela volta sempre para "passe o celular"
const privVazio = () => ({ aberto: false, alvo: undefined, visto: null, lido: false, feitas: [], carta: null })
let priv = privVazio()
let ui = { livro: false, confirmaSair: false, aviso: '', quemDia: null, focoNome: false, grupos: new Set(), menu: false, verRegras: false, aba: 'gente' }

try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s?.etapa) S = { ...inicial(), ...s } } catch { /* nada salvo */ }
S.regras = comRegras(S.regras)
if (S.jogo && !S.jogo.regras) S = { ...S, jogo: null, relogio: null, fila: [], etapa: 'preparo' } // partida de uma versão antiga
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
const carta = (id, alt = '') => h('div.gravura.carta', {}, h('img', { src: `arte/${id}.png`, alt }))
const svg = texto => { const t = document.createElement('template'); t.innerHTML = texto; return t.content.firstElementChild }
const cruz = () => svg('<svg class="cruz" viewBox="0 0 44 40" aria-hidden="true"><path d="M4 6 Q8 2 12 6 Q22 16 38 33 Q41 37 36 38 Q31 38 27 32 Q16 18 4 6Z"/><path d="M39 3 Q42 6 38 10 Q24 22 10 37 Q6 40 4 35 Q4 31 9 27 Q22 16 34 3 Q37 0 39 3Z"/></svg>')
const nome = id => S.jogo.jogadores[id].nome
const juntar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`
const ordinal = (n, letra) => ORD[n] ? ORD[n] + letra : `${n}${letra === 'a' ? 'ª' : 'º'}`

/** Lista de nomes para escolher `max` pessoas. `atual`: id, lista ou null. */
const escolha = (ids, atual, mudar, max = 1) => {
  const l = [atual ?? []].flat()
  const tocar = id => {
    if (max === 1) return mudar(l.includes(id) ? null : id)
    const novo = l.includes(id) ? l.filter(x => x !== id) : [...l, id].slice(-max)
    mudar(novo.length ? novo : null)
  }
  return h('div.lista', {}, ids.map(id => h('button.linha', { type: 'button', 'aria-pressed': String(l.includes(id)), onclick: () => tocar(id) },
    h('span', {}, nome(id)), l.includes(id) ? cruz() : h('span.caixinha', { 'aria-hidden': 'true' }))))
}
const nomes = x => juntar([x].flat().map(nome))

// ---------- mudança de etapa ----------
function ir(etapa, fila) {
  S.etapa = etapa
  if (fila) { S.fila = fila; S.i = 0 }
  fecharPrivado()
  ui.aviso = ''; ui.livro = false; ui.confirmaSair = false; ui.quemDia = null; ui.menu = ui.verRegras = false
  desenhar(true)
}
const fecharPrivado = () => { priv = privVazio() }
const agir = acao => { S.jogo = aplicar(S.jogo, acao) }
const idsVivos = () => vivos(S.jogo).map(j => j.id)

function proximo(aoFim) {
  S.i++
  fecharPrivado()
  if (S.i >= S.fila.length) aoFim(); else desenhar(true)
}

function comecar() {
  S.jogo = criarPartida({ nomes: S.nomes, papeis: papeisDaMesa(), semente: crypto.getRandomValues(new Uint32Array(1))[0], verNaHora: true, regras: S.regras })
  S.noticia = ''; S.desfazer = null; S.relogio = null
  aquecer()
  ir('papeis', S.jogo.jogadores.map(j => j.id))
}
const anoitecer = () => ir('noite', idsVivos())
function amanhecer() { agir({ tipo: 'avancar' }); ir(S.jogo.fase === 'fim' ? 'fim' : 'amanhecer') }
function abrirConversa() {
  sino(0.001) // libera o áudio no toque, para o sino funcionar no fim
  S.noticia = ''
  S.relogio = !S.minutos ? { livre: true, fim: null, resta: 1, total: 1 } : { total: S.minutos * 60, resta: S.minutos * 60, fim: Date.now() + S.minutos * 60000 }
  ir('discussao')
}
const eleitores = () => vivos(S.jogo).filter(j => podeVotar(S.jogo, j)).map(j => j.id)
function votacao() { const l = eleitores(); if (l.length) ir('votacao', l); else apurar() }
function abrirVotacao() {
  pausar()
  S.desfazer = { jogo: S.jogo, relogio: S.relogio } // tocou sem querer: dá para voltar à conversa
  S.relogio = null; agir({ tipo: 'avancar' }); votacao()
}
function apurar() { S.desfazer = null; agir({ tipo: 'avancar' }); ir(S.jogo.fase === 'votacao' ? 'segundo' : 'sentenca') }

// ---------- voltar e menu ----------
/** O que o botão Voltar faz agora, ou null. Nunca reabre a tela secreta de ninguém: sempre passa pelo "Sou Fulano". */
function volta() {
  if (ui.menu) return ['Fechar', () => { ui.menu = false; ui.confirmaSair = false }]
  if (ui.verRegras) return ['Voltar', () => { ui.verRegras = false }]
  if (ui.livro) return ['Voltar', () => { ui.livro = false }]
  const e = S.etapa
  if (e === 'preparo') return ui.aba === 'gente' ? ['Início', () => ir('inicio')] : ['Voltar', () => { ui.aba = ui.aba === 'regras' ? 'cartas' : 'gente' }]
  if (e === 'discussao') {
    if (ui.quemDia === 'lista') return ['Conversa', sairDoDia]
    if (ui.quemDia !== null) return ['Voltar', () => { fecharPrivado(); ui.quemDia = 'lista' }]
    return ui.abaVoto ? ['Conversa', () => { ui.abaVoto = false }] : null
  }
  if (!['papeis', 'noite', 'votacao'].includes(e)) return null
  if (priv.aberto) return ['Não sou eu', fecharPrivado]
  if (S.i > 0) return [nome(S.fila[S.i - 1]), () => { S.i--; fecharPrivado() }]
  if (e === 'votacao' && S.desfazer) return ['Conversa', () => { S.jogo = S.desfazer.jogo; S.relogio = S.desfazer.relogio; S.desfazer = null; ir('discussao'); if (restante() > 0) retomar() }]
  if (e === 'noite' && S.jogo.dia === 1) return ['Papéis', () => { ir('papeis', S.jogo.jogadores.map(j => j.id)); S.i = S.fila.length - 1 }]
  return null
}
function voltar() { const v = volta(); if (v) v[1](); else { fecharPrivado(); ui.menu = true } desenhar(true) }
const abrirMenu = () => { fecharPrivado(); ui.menu = true; ui.confirmaSair = false; desenhar(true) }
function barra() {
  const v = volta()
  return h('nav.barra', { 'aria-label': 'Atalhos' }, v ? h('button', { type: 'button', onclick: voltar }, `‹ ${v[0]}`) : h('span'),
    !ui.menu && h('button', { type: 'button', onclick: abrirMenu }, 'Menu'))
}
function telaMenu() {
  const jogando = !!S.jogo && S.etapa !== 'fim'
  const item = (t, f) => h('button.linha', { type: 'button', onclick: f }, t)
  const certeza = { recomecar: ['Recomeçar? Esta partida se perde e os papéis são sorteados de novo.', 'Recomeçar', comecar], sair: ['Abandonar a partida? Ela não poderá ser retomada. Os nomes e as regras ficam guardados.', 'Abandonar', () => { S.jogo = null; S.relogio = null; S.desfazer = null; ir('preparo') }] }[ui.confirmaSair]
  return [h('div.faixa', {}, h('h1', {}, 'Menu')), h('div.corpo', {},
    jogando && p('O que estava aberto foi escondido. A partida continua de onde parou.', 'it'),
    h('div.lista', {}, item('Personagens', () => { ui.menu = false; ui.livro = true; desenhar(true) }), item(S.jogo ? 'Regras desta partida' : 'Regras da casa', () => { ui.menu = false; ui.verRegras = true; desenhar(true) }),
      item(S.semSom ? 'Ligar o sino' : 'Desligar o sino', () => { S.semSom = !S.semSom; if (!S.semSom) sino(.25); desenhar() }),
      jogando && item('Recomeçar com a mesma mesa', () => { ui.confirmaSair = 'recomecar'; desenhar() }), jogando && item('Abandonar e mudar a mesa', () => { ui.confirmaSair = 'sair'; desenhar() })),
    certeza && h('div.aviso', { role: 'alert' }, p(certeza[0]), h('div.dupla', { style: 'margin-top:10px' }, b(certeza[1], certeza[2], 'sangue'), b('Cancelar', () => { ui.confirmaSair = false; desenhar() }))),
    h('div.fim', {}, b(jogando ? 'Continuar a partida' : 'Fechar', voltar, 'cheio')))]
}
function telaRegras() {
  const R = S.jogo ? S.jogo.regras : S.regras
  return [h('div.faixa', {}, S.jogo && p('Combinadas antes de começar', 'it'), h('h1', {}, 'Regras')), h('div.corpo', {}, p(`Conversa: ${tempo()}.`),
    Object.entries(REGRAS).map(([k, x]) => { const o = x.opcoes.find(o => o[0] === R[k]); return h('div.item', {}, p(`${x.titulo}:`, 'it'), h('h2', { style: 'font-size:27px' }, o[1]), p(o[2])) }),
    h('div.fim', {}, b('Voltar', voltar, 'cheio')))]
}

// ---------- preparação ----------
const GRUPOS = [['Vila', 'vila'], ['Lobos', 'lobos'], ['Solitários', 'solo']].map(([t, time]) => [t, Object.keys(PAPEIS).filter(id => PAPEIS[id].time === time)])
const tempo = () => !S.minutos ? 'sem relógio' : `${S.minutos} ${S.minutos === 1 ? 'minuto' : 'minutos'}`
const papeisDaMesa = () => S.livre ? S.papeis : S.nomes.length >= MIN_JOGADORES ? mesaPadrao(S.nomes.length) : []

function telaInicio() {
  return [img('capa', 'Xilogravura de um lobo diante da lua cheia', 'capa'), h('div.corpo', {},
    h('h1.grito', { style: 'font-size:min(19vw,86px)' }, 'Lobisomem'),
    p('De dia, a vila conversa e condena. De noite, os lobos escolhem. Um celular basta para a mesa toda.'),
    h('div.fim', {}, b(S.nomes.length ? 'Montar a mesa' : 'Reunir a vila', () => ir('preparo'), 'cheio'), b('Conhecer os personagens', () => { ui.livro = true; desenhar(true) })))]
}

function telaPreparo() {
  const n = S.nomes.length, papeis = papeisDaMesa(), dif = n - papeis.length, aba = ui.aba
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
  const subir = k => { S.nomes.splice(k - 1, 0, ...S.nomes.splice(k, 1)); desenhar() }
  const gente = () => [h('h2', {}, `Quem joga (${n})`),
    h('form.campo', { onsubmit: ev => { ev.preventDefault(); juntarNome() } },
      h('input', { id: 'nome', maxLength: 14, placeholder: 'Nome', 'aria-label': 'Nome do jogador', autocomplete: 'off', enterKeyHint: 'done' }), h('button.b.cheio', { type: 'submit' }, 'Juntar')),
    ui.aviso && p(ui.aviso, 'aviso'),
    n > 1 && p('Ponha os nomes na ordem em que estão sentados: alguns personagens dependem do vizinho.', 'it'),
    h('div.lista', {}, S.nomes.map((x, k) => h('div.linha', {}, h('span', { style: 'flex:1' }, x),
      k > 0 && h('button.passo', { type: 'button', 'aria-label': `Subir ${x}`, onclick: () => subir(k) }, '↑'),
      h('button.passo', { type: 'button', 'aria-label': `Tirar ${x}`, onclick: () => { S.nomes.splice(k, 1); ui.aviso = ''; desenhar() } }, '×'))))]
  const cartas = () => n < MIN_JOGADORES ? p('Junte as pessoas primeiro: a quantidade de personagens é a de jogadores.') : [
    h('h2', {}, `Personagens (${papeis.length} de ${n})`),
    p(S.livre ? 'Para trocar, tire um e ponha outro.' : 'Esta é a mesa sugerida para vocês. Para trocar, tire um e ponha outro.'),
    h('div.dupla', {}, b('Mesa surpresa', () => mudar(mesaSurpresa(n, crypto.getRandomValues(new Uint32Array(1))[0]))), S.livre && b('Voltar à sugerida', () => { S.livre = false; desenhar() })),
    dif > 0 && b('Completar com Aldeões', () => mudar([...papeis, ...Array(dif).fill('aldeao')])),
    papeis.length > 0 && p(`Na mesa: ${juntar([...new Set(papeis)].map(id => PAPEIS[id].nome + (qtd(id) > 1 ? ` × ${qtd(id)}` : '')))}.`, 'duplo'),
    GRUPOS.map(([titulo, ids]) => h('details.grupo', { open: ui.grupos.has(titulo), ontoggle: ev => { ev.target.open ? ui.grupos.add(titulo) : ui.grupos.delete(titulo) } },
      h('summary', {}, h('span', {}, titulo), h('small', {}, `${papeis.filter(x => ids.includes(x)).length} na mesa, ${ids.length} para escolher`)),
      ids.map(id => h('div.papelRow', {},
        h('span', {}, PAPEIS[id].nome, h('small', {}, textoPapel(id))),
        h('button.passo', { type: 'button', 'aria-label': `Tirar ${PAPEIS[id].nome}`, disabled: !qtd(id), onclick: () => { const l = [...papeis]; l.splice(l.indexOf(id), 1); mudar(l) } }, '−'),
        h('b', {}, String(qtd(id))),
        h('button.passo', { type: 'button', 'aria-label': `Pôr ${PAPEIS[id].nome}`, disabled: dif <= 0, onclick: () => { if (papeis.length < n) mudar([...papeis, id]) } }, '+')))))]
  const trocar = (k, x) => { S.regras = { ...S.regras, [k]: x }; desenhar() }
  const regras = () => [h('h2', {}, 'Tempo de conversa'),
    h('div', { style: 'display:flex;align-items:center;gap:14px' },
      h('button.passo', { type: 'button', 'aria-label': 'Um minuto a menos', disabled: S.minutos <= 0, onclick: () => { S.minutos--; desenhar() } }, '−'),
      h('span', { style: 'font-size:24px;flex:1;text-align:center' }, tempo()),
      h('button.passo', { type: 'button', 'aria-label': 'Um minuto a mais', disabled: S.minutos >= 15, onclick: () => { S.minutos++; desenhar() } }, '+')),
    [...new Set(Object.values(REGRAS).map(x => x.grupo))].map(g => [h('h2', { style: 'margin-top:14px' }, g), Object.entries(REGRAS).filter(([, x]) => x.grupo === g).map(([k, x]) =>
      h('div.regra', { role: 'group', 'aria-label': x.titulo }, p(x.titulo, 'it'),
        h('div.opcoes', {}, x.opcoes.map(o => h('button', { type: 'button', 'aria-pressed': String(S.regras[k] === o[0]), onclick: () => trocar(k, o[0]) }, o[1]))),
        p(x.opcoes.find(o => o[0] === S.regras[k])[2], 'segredo')))]),
    avisosDasRegras(S.regras, papeis, n).map(t => p(t, 'aviso')),
    JSON.stringify(S.regras) !== JSON.stringify(comRegras()) && b('Voltar às regras comuns', () => { S.regras = comRegras(); desenhar() })]
  const seguinte = { gente: ['Escolher os personagens', 'cartas'], cartas: ['Combinar as regras', 'regras'] }[aba]
  return [h('div.faixa', {}, h('h1', {}, 'A mesa')), h('div.corpo', {}, { gente, cartas, regras }[aba](),
    h('div.fim', {}, problemas.map(x => p(x, 'it')), seguinte && b(seguinte[0], () => { ui.aba = seguinte[1]; desenhar(true) }, '', { disabled: n < MIN_JOGADORES }), b('Sortear os papéis', comecar, 'sangue', { disabled: problemas.length > 0 }))),
    h('nav.abas', { 'aria-label': 'Preparação' }, [['gente', 'Pessoas'], ['cartas', 'Personagens'], ['regras', 'Regras']].map(([k, t]) => h('button', { type: 'button', 'aria-current': k === aba ? 'page' : undefined, onclick: () => { ui.aba = k; ui.aviso = ''; desenhar(true) } }, t)))]
}

// ---------- passar o celular ----------
function telaPasse(id, motivo, textoBotao) {
  return [h('div.passe', {}, p('Passe o celular para', 'it'), h('h1.grito', {}, nome(id)), p(motivo),
    b(textoBotao ?? `Sou ${nome(id)}, estou só`, () => { priv.aberto = true; desenhar(true) }, 'cheio', { style: 'margin-top:20px;min-height:64px' }))]
}

/** O que a pessoa sabe sobre os outros, por causa do papel ou do que lhe aconteceu. */
function lacos(v) {
  const l = [], outros = v.jogadores.filter(j => j.id !== v.eu && j.papel && (!j.publico || ehMatilha(j.papel)))
  const lista = outros.filter(j => j.vivo).map(j => `${j.nome} (${PAPEIS[j.papel].nome})`)
  if (ehMatilha(v.papel)) { const m = v.jogadores.filter(j => j.id !== v.eu && j.vivo && ehMatilha(j.papel)); l.push(m.length ? `Caçam com você: ${juntar(m.map(j => `${j.nome} (${PAPEIS[j.papel].nome})`))}.` : 'Você caça sem companhia.') }
  else if (v.papel === 'lacaio') l.push(lista.length ? `Os lobos são: ${juntar(lista)}. Eles não sabem quem você é.` : 'Não há lobos vivos.')
  else if (['macom', 'bandido', 'zumbi'].includes(v.papel) && lista.length) l.push(`Com você: ${juntar(lista)}.`)
  if (v.par.length) l.push(`Seu par é ${nomes(v.par)}. Se um morrer, o outro morre junto.`)
  if (v.papel === 'recompensas' && v.presa !== null) l.push(`Seu alvo é ${nome(v.presa)}.`)
  if (v.papel === 'crianca' && v.modelo !== null) l.push(`Seu modelo é ${nome(v.modelo)}.`)
  if (v.seita.length) l.push(`Da sua Seita: ${nomes(v.seita)}.`)
  if (v.lider !== null) l.push(`Você é da Seita de ${nome(v.lider)}. Se o Líder morrer, você morre junto.`)
  if (v.encantados.length) l.push(`Já encantados: ${nomes(v.encantados)}.`)
  if (v.oleo.length) l.push(`Já encharcados: ${nomes(v.oleo)}.`)
  if (v.armadilha !== null) l.push(`Sua armadilha está com ${nome(v.armadilha)}.`)
  if (v.bomba !== null) l.push(`Sua bomba está com ${nome(v.bomba)}.`)
  if (v.papel === 'canibal') l.push(`Fome: ${v.recursos.fome}.`)
  if (v.papel === 'loboPesadelo') l.push(`Pesadelos que restam: ${v.recursos.pesadelos}.`)
  if (v.papel === 'atirador') l.push(`Flechas: ${v.recursos.flechas}.`)
  if (v.papel === 'bruxa') l.push(`Resta: ${juntar([v.recursos.pocao && 'a poção', v.recursos.veneno && 'o veneno'].filter(Boolean)) || 'nada'}.`)
  if (v.semPoder) l.push('O Ancião foi morto pela vila: seu poder acabou.')
  return l
}
/** Avisos secretos recebidos desde a noite anterior. */
function recados(v) {
  return v.eventos.filter(x => x.para && x.dia >= v.dia - (v.fase === 'noite' ? 1 : 0)).map(x => recado(x, v, nomes)).filter(Boolean)
}

function telaPapel() {
  const id = S.fila[S.i]
  if (!priv.aberto) return telaPasse(id, 'Ninguém mais pode olhar a tela. Aqui está o seu papel.')
  const v = visao(S.jogo, id), pap = PAPEIS[v.papel]
  return [carta(v.papel), h('div.corpo', {},
    h('div', {}, p(`${v.nome}, esta é a sua sorte:`, 'it'), h('h1.grito', { style: 'font-size:min(16vw,68px)' }, pap.nome)),
    p(textoPapel(v.papel)), objetivo(v.papel) && p(objetivo(v.papel)),
    lacos(v).map(t => p(t, 'duplo')),
    h('div.fim', {}, b('Já vi. Esconder e passar', () => proximo(anoitecer), 'cheio')))]
}

// ---------- noite ----------
function telaNoite() {
  const id = S.fila[S.i], ultimo = S.i === S.fila.length - 1
  if (!priv.aberto) return telaPasse(id, S.i === 0 ? 'A vila dorme. Cada um pega o celular na sua vez, tenha poder ou não.' : 'Olhos fechados, os outros.')
  const v = visao(S.jogo, id)
  const passar = () => proximo(amanhecer)
  // passos: uma tela por escolha; as alternativas aparecem como botão dentro do passo principal
  const alternativa = { renunciar: 'ver', incendiar: 'encharcar' }
  const tem = t => v.acoes.some(a => a.tipo === t)
  const faltam = feitas => v.acoes.filter(a => !feitas.includes(a.tipo) && !(alternativa[a.tipo] && tem(alternativa[a.tipo])))
  const seguir = tipo => {
    const novo = [...priv.feitas, tipo]
    const resta = visao(S.jogo, id).acoes.filter(a => !novo.includes(a.tipo) && !Object.keys(alternativa).includes(a.tipo))
    if (!resta.length) return passar()
    priv.feitas = novo; priv.alvo = undefined
    desenhar(true)
  }
  const topo = titulo => h('div.faixa', {}, p(`${v.nome}, ${PAPEIS[v.papel].nome}`, 'it'), h('h1', { style: 'font-size:42px' }, titulo))

  // resposta de uma investigação (reaparece se a página recarregar)
  const RESPOSTAS = ['visao', 'comparou', 'farejou', 'espiou', 'procurou']
  if (!priv.lido && ['ver', 'comparar', 'farejar', 'espiar', 'procurar'].some(t => S.jogo.noite[id]?.[t] !== undefined)) priv.visto ??= v.eventos.findLast(x => RESPOSTAS.includes(x.tipo) && x.de === id && x.dia === v.dia)
  if (priv.visto) {
    const x = priv.visto, mais = faltam(priv.feitas).length > 0
    return [topo('Você viu'), x.papel && carta(x.papel), h('div.corpo', {}, resposta(x),
      h('div.fim', {}, b(mais ? 'Continuar' : ultimo ? 'Esconder. Amanhece' : 'Esconder e passar', () => { priv.visto = null; priv.lido = true; mais ? desenhar(true) : passar() }, 'cheio')))]
  }
  // o Ladrão e o Cão-Lobo veem a carta nova antes de seguir
  if (priv.carta) return [topo('Sua nova sorte'), carta(priv.carta), h('div.corpo', {}, h('h1.grito', {}, PAPEIS[priv.carta].nome), p(textoPapel(priv.carta)), objetivo(priv.carta) && p(objetivo(priv.carta)), lacos(v).map(t => p(t, 'duplo')),
    h('div.fim', {}, b('Continuar', () => { priv.carta = null; desenhar(true) }, 'cheio')))]

  const corpo = h('div.corpo'), linhas = [topo(`${ordinal(S.jogo.dia, 'a')} noite`), corpo]
  const passos = faltam(priv.feitas), a = passos[0]
  if (!priv.feitas.length) {
    corpo.append(...recados(v).map(t => p(t, 'aviso')), ...lacos(v).map(t => p(t)))
    const votos = Object.entries(v.votosLobos).filter(([l]) => +l !== id)
    if (votos.length) corpo.append(p(votos.map(([l, x]) => `${nome(l)} escolheu ${nome(x)}.`).join(' '), 'aviso'))
    if (v.lobosDoentes) corpo.append(p('A alcateia passou mal com o Doente e não ataca esta noite.', 'aviso'))
    if (ehLobo(v.papel) && v.dia === 1 && (v.regras.noiteCalma || v.jogadores.length <= MESA_PEQUENA)) corpo.append(p(v.regras.noiteCalma ? 'A mesa combinou: ninguém ataca na primeira noite.' : 'Numa mesa tão pequena, ninguém ataca na primeira noite.'))
  }
  if (!a) { // todos tocam na tela, para o tempo não entregar quem tem poder
    corpo.append(p(v.bloqueio === 'preso' ? 'Você está preso esta noite: não age, e ninguém pode atacar você.' : v.bloqueio ? 'Um pesadelo prende você na cama: esta noite você não age.' : 'Você não tem o que fazer agora.'),
      p('Toque num nome qualquer, para ninguém perceber pelo tempo.'),
      escolha(idsVivos().filter(x => x !== id), priv.alvo, x => { priv.alvo = x; desenhar() }),
      h('div.fim', {}, b(ultimo ? 'Pronto. Amanhece' : 'Pronto, esconder e passar', passar, 'cheio', { disabled: priv.alvo == null })))
    return linhas
  }

  const T = ACOES[a.tipo], fim = h('div.fim')
  corpo.append(h('h2', {}, T.pergunta), T.nota && p(T.nota))
  if (!T.nota) corpo.lastChild.remove()
  const executar = (acao, alvo) => {
    agir({ tipo: 'agir', jogador: id, acao, alvo })
    if (['roubar', 'caminho', 'renunciar'].includes(acao)) { priv = { ...privVazio(), aberto: true, carta: visao(S.jogo, id).papel }; return desenhar(true) }
    const x = visao(S.jogo, id).eventos.findLast(x => RESPOSTAS.includes(x.tipo) && x.de === id && x.dia === v.dia)
    if (['ver', 'comparar', 'farejar', 'espiar', 'procurar'].includes(acao) && x) { priv.visto = x; priv.feitas = [...priv.feitas, acao]; return desenhar(true) }
    seguir(a.tipo)
  }
  const pular = texto => b(texto, () => { agir({ tipo: 'agir', jogador: id, acao: a.tipo, alvo: a.alvos || a.opcoes ? null : false }); seguir(a.tipo) })
  if (a.opcoes) {
    corpo.append(...a.opcoes.map(o => h('div.item', {}, h('h2', { style: 'font-size:27px' }, PAPEIS[o].nome), p(textoPapel(o)), b(`${T.verbo} ${PAPEIS[o].nome}`, () => executar(a.tipo, o), 'sangue'))))
    fim.append(pular(T.pular))
  } else if (!a.alvos) fim.append(b(T.verbo, () => executar(a.tipo), 'sangue'), pular(T.pular ?? 'Agora não'))
  else {
    const guardado = a.tipo === 'marcar' ? v.recursos.marcado : a.tipo === 'mirar' ? v.recursos.mira : a.tipo === 'armar' ? v.armadilha : v.escolhas[a.tipo] ?? null
    if (priv.alvo === undefined) priv.alvo = a.alvos.includes(guardado) || Array.isArray(guardado) ? guardado : null
    const alvo = priv.alvo, falta = alvo === null ? (a.min ?? 1) : (a.min ?? 1) - [alvo].flat().length
    corpo.append(escolha(a.alvos, alvo, x => { priv.alvo = x; desenhar() }, a.n ?? 1))
    if (alvo !== null && falta > 0) fim.append(b('Escolha mais um nome', () => {}, '', { disabled: true }))
    else if (alvo !== null) fim.append(b(`${T.verbo} ${nomes(alvo)}`, () => executar(a.tipo, alvo), 'sangue'))
    if (alvo === null || falta > 0) fim.append(pular(T.pular ?? 'Não usar o poder'))
    for (const [alt, pai] of Object.entries(alternativa)) if (pai === a.tipo && tem(alt)) fim.append(p(ACOES[alt].nota, 'segredo'), b(ACOES[alt].verbo, () => executar(alt)))
  }
  if (passos.length > 1) fim.append(p(`Depois desta, ${passos.length === 2 ? 'mais uma escolha' : `mais ${passos.length - 1} escolhas`}.`, 'segredo'))
  corpo.append(fim)
  return linhas
}

function resposta(x) {
  if (x.tipo === 'visao') return [p(`${nome(x.alvo)} ${x.papel ? 'é' : 'tem aura'}`, 'it'), h('h1.grito', {}, x.papel ? PAPEIS[x.papel].nome : AURAS[x.aura]),
    x.aura && p({ boa: 'Parece ser alguém da vila.', ma: 'Parece ser lobo.', desconhecida: 'Pode ser de qualquer lado: vila com poder forte, Lobo Alfa ou solitário.' }[x.aura])]
  if (x.tipo === 'comparou') return [p(nomes(x.alvos), 'it'), h('h1.grito', {}, x.mesmo ? 'São do mesmo time' : 'São de times diferentes')]
  if (x.tipo === 'farejou') return [p(nomes(x.alvos), 'it'), h('h1.grito', {}, x.achou ? 'Cheira a lobo' : 'Nenhum lobo'), p(x.achou ? 'Pelo menos um deles é lobo.' : 'Você perdeu o faro para sempre.')]
  if (x.tipo === 'procurou') return [p(nome(x.alvo), 'it'), h('h1.grito', {}, x.achou ? 'É a Vidente' : 'Não é a Vidente')]
  return [p('Você espiou pela fresta', 'it'), h('h1.grito', {}, x.achou ? nomes(x.alvos).replace(' e ', ' ou ') : 'Ninguém'), p(x.achou ? 'Um dos dois é lobo.' : 'Não há lobos acordados.')]
}

// ---------- dia ----------
function noticias(filtro) {
  return S.jogo.eventos.filter(filtro).filter(x => !x.para).map(x => publico(x, nome)).filter(Boolean).map(([t, vermelho]) => p([t, vermelho && h('span.grito', {}, ` ${vermelho}`)]))
}
const doDia = x => x.dia === S.jogo.dia && x.quando === 'discussao'

function telaAmanhecer() {
  return [img('vila', 'Xilogravura da vila ao nascer do sol', 'vila'), h('div.corpo', {}, h('h1', {}, `${ordinal(S.jogo.dia, 'o')} dia`), p('Ponha o celular no meio da mesa.', 'it'),
    h('div.duplo', { style: 'font-size:23px;display:flex;flex-direction:column;gap:10px' }, noticias(doDia)),
    p(`Ainda vivem ${idsVivos().length}: ${juntar(idsVivos().map(nome))}.`),
    p('Durante a conversa, cada um pode pegar o celular para ver seus recados secretos.', 'it'),
    h('div.fim', {}, b(S.minutos ? `Abrir a conversa (${S.minutos} min)` : 'Abrir a conversa', abrirConversa, 'cheio')))]
}

const restante = () => { const r = S.relogio; return r?.livre ? 1 : r ? Math.max(0, r.fim ? (r.fim - Date.now()) / 1000 : r.resta) : 0 }
const mmss = s => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
function pausar() { if (!S.relogio || S.relogio.livre) return; S.relogio.resta = restante(); S.relogio.fim = null }
function retomar() { if (!S.relogio.livre && S.relogio.resta > 0) S.relogio.fim = Date.now() + S.relogio.resta * 1000 }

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

/** O que a mesa sabe de quem morreu, conforme a regra combinada. */
const sobre = j => j.revelado ? ` (${PAPEIS[j.papel].nome})` : S.jogo.regras.revelar === 'time' ? ` (${{ vila: 'da vila', lobos: 'dos lobos', solo: 'jogava sozinho' }[PAPEIS[j.papel].time]})` : ''

function telaDiscussao() {
  if (ui.quemDia !== null) return telaPoderDoDia()
  const R = S.jogo.regras, encerrar = semForcaHoje(S.jogo) ? 'Encerrar a conversa. Cai a noite' : 'Encerrar a conversa e votar'
  if (ui.abaVoto) return [h('div.faixa', {}, h('h1', {}, 'Votação')), h('div.corpo', {},
    semForcaHoje(S.jogo) ? p('A mesa combinou: no primeiro dia ninguém vai à forca.') : [
      p(`Cada pessoa viva pega o celular e vota em segredo. No fim, ${{ nomes: 'aparece quem votou em quem', contagem: 'aparece só a contagem', resultado: 'aparece só o resultado' }[R.voto]}.`),
      p(`Vai à forca quem tiver mais votos${R.maioria === 'metade' ? ', com pelo menos metade dos vivos' : ''}. ${{ ninguem: 'Empate não condena ninguém.', segundo: 'Empate leva a um segundo turno.', sorteio: 'Empate se decide na sorte.' }[R.empate]}`)],
    h('div.fim', {}, b(encerrar, abrirVotacao, 'sangue'))), abas('votacao')]
  const parado = !S.relogio.fim, acabou = restante() <= 0
  const mortos = S.jogo.jogadores.filter(j => !j.vivo)
  return [h('div.corpo', {}, h('h1', { style: 'font-size:42px' }, `${ordinal(S.jogo.dia, 'o')} dia`), noticias(doDia),
    S.relogio.livre ? p('Sem relógio: a vila conversa até querer votar.', 'duplo') : h('div.duplo.relogio', {}, h('div', {},
      h('div.numero', { id: 'numero', role: 'timer' }, mmss(restante())), h('p.it', { id: 'legenda' }, acabou ? 'A vela apagou.' : parado ? 'Conversa pausada' : 'até a vela apagar'),
      h('div.dupla', { style: 'margin-top:14px' },
        b(parado ? 'Seguir' : 'Pausar', () => { parado ? retomar() : pausar(); desenhar() }, '', { id: 'pausa', disabled: acabou }),
        b('Mais 1 min', () => { const r = S.relogio, corre = !!r.fim || acabou; pausar(); r.resta += 60; r.total = Math.max(r.total, r.resta); if (corre) retomar(); desenhar() }))),
      svg(`<svg class="vela" id="vela" viewBox="0 0 60 214" aria-hidden="true">${vela()}</svg>`)),
    p(`Vivos: ${juntar(idsVivos().map(nome))}.`),
    mortos.length > 0 && p(['Mortos: ', mortos.map((j, k) => [k ? ', ' : '', h('span.morto', {}, j.nome), sobre(j)]), '.']),
    h('div.fim', {}, b('Ver meus recados ou usar poder', () => { ui.corria = !!S.relogio.fim; pausar(); ui.quemDia = 'lista'; desenhar(true) }), b(encerrar, abrirVotacao, 'sangue'))), abas('discussao')]
}

/** Prefeito e Pistoleiro agem de dia. Qualquer um pode pegar o celular, para não entregar quem tem poder. */
const sairDoDia = () => { ui.quemDia = null; fecharPrivado(); if (ui.corria) retomar(); desenhar(true) }
function telaPoderDoDia() {
  const sair = sairDoDia
  if (ui.quemDia === 'lista') return [h('div.faixa', {}, h('h1', {}, 'Quem é você?')), h('div.corpo', {},
    p('A conversa está pausada. Aqui cada um vê os próprios recados, revê o papel e usa poderes de dia. Entrar não prova nada: dá para blefar.'),
    h('div.lista', {}, idsVivos().map(id => h('button.linha', { type: 'button', onclick: () => { ui.quemDia = id; desenhar(true) } }, nome(id)))),
    h('div.fim', {}, b('Voltar à conversa', sair)))]
  const id = ui.quemDia
  if (!priv.aberto) return telaPasse(id, 'Só você olha agora.')
  const v = visao(S.jogo, id), a = v.acoes.find(x => x.tipo !== 'marcar')
  const fazer = alvo => {
    agir({ tipo: 'agir', jogador: id, acao: a.tipo, alvo })
    if (a.tipo !== 'revelar') sino(.25)
    if (S.jogo.fase === 'fim') return ir('fim')
    sair()
  }
  const T = a && ACOES[a.tipo], alvo = priv.alvo ?? null, avisos = recados(v)
  return [h('div.faixa', {}, p(v.nome, 'it'), h('h1', { style: 'font-size:42px' }, PAPEIS[v.papel].nome)), h('div.corpo', {}, p(textoPapel(v.papel)),
    avisos.length ? avisos.map(t => p(t, 'aviso')) : p('Nenhum recado novo.', 'it'), lacos(v).map(t => p(t)),
    a?.alvos && [h('h2', {}, T.pergunta), a.tipo === 'atirar' && p(`Balas: ${v.recursos.balas}.`), p(T.nota), escolha(a.alvos, alvo, x => { priv.alvo = x; desenhar() })],
    h('div.fim', {}, a && !a.alvos && b(T.verbo, () => fazer(), 'sangue'),
      a?.alvos && alvo !== null && b(`${T.verbo} ${nome(alvo)}`, () => fazer(alvo), 'sangue'), b('Esconder e voltar', sair, 'cheio')))]
}

function telaVotacao() {
  const id = S.fila[S.i], n = S.fila.length, R = S.jogo.regras, C = S.jogo.candidatos
  if (!priv.aberto) return telaPasse(id, S.i === 0 ? (C ? 'Segundo turno. Cada um vota em segredo.' : 'Começa a votação. Cada um vota em segredo.') : `Já ${S.i === 1 ? 'votou 1' : `votaram ${S.i}`} de ${n}.`)
  const votar = alvo => { agir({ tipo: 'votar', jogador: id, alvo }); proximo(apurar) }
  return [h('div.faixa', {}, p(`Só ${nome(id)} olha agora`, 'it'), h('h1', {}, 'Quem vai à forca?')), h('div.corpo', {},
    recados(visao(S.jogo, id)).map(t => p(t, 'aviso')),
    C && p(`Só entre ${nomes(C)}.`),
    escolha((C ?? idsVivos()).filter(x => x !== id), priv.alvo, x => { priv.alvo = x; desenhar() }),
    h('div.fim', {}, b(priv.alvo == null ? 'Escolha um nome' : `Votar em ${nome(priv.alvo)}`, () => votar(priv.alvo), 'sangue', { disabled: priv.alvo == null }), R.branco && b('Não voto em ninguém', () => votar(null)),
      p(`${S.i} de ${n} já votaram. ${{ nomes: 'No fim, todos verão em quem você votou.', contagem: 'Ninguém saberá em quem você votou, só a contagem.', resultado: 'Ninguém saberá em quem você votou.' }[R.voto]}`, 'segredo')))]
}

/** Os votos de um turno, até onde a regra combinada deixa ver. */
function apuracao(deste, dia, turno) {
  const corvo = S.jogo.eventos.find(x => x.dia === dia && x.tipo === 'corvo')?.alvo, voto = S.jogo.regras.voto
  const l = [], n = x => `${x} ${x === 1 ? 'voto' : 'votos'}`
  if (S.jogo.eventos.some(x => x.dia === dia && x.tipo === 'sombras')) l.push('As sombras cobriram a praça: ninguém sabe como foram os votos.')
  else if (voto === 'resultado') l.push('A mesa combinou não mostrar a contagem.')
  else if (voto === 'contagem') { const t = deste.find(x => x.tipo === 'contagem' && x.turno === turno)?.total ?? []; l.push(...(t.length ? t.map(([a, x]) => `${nome(a)}, ${n(x)}.`) : ['Ninguém recebeu votos.'])) }
  else {
    const grupos = new Map(), peso = l => l.reduce((s, x) => s + pesoDoVoto(S.jogo.jogadores[x]), 0)
    for (const x of deste.filter(x => x.tipo === 'voto' && x.turno === turno)) grupos.set(x.alvo, [...(grupos.get(x.alvo) ?? []), x.de])
    l.push(...[...grupos].sort((a, c) => (a[0] === null) - (c[0] === null) || peso(c[1]) - peso(a[1])).map(([alvo, l]) => alvo === null ? `Sem voto: ${juntar(l.map(nome))}.` : `${nome(alvo)}, ${n(peso(l))}: ${juntar(l.map(x => nome(x) + (pesoDoVoto(S.jogo.jogadores[x]) > 1 ? ' (vale 2)' : '')))}.`))
  }
  if (corvo !== undefined) l.push(`${voto === 'contagem' ? 'Na conta estão os dois votos do Corvo contra' : 'O Corvo somou dois votos contra'} ${nome(corvo)}.`)
  return h('div.votos.duplo', {}, l.map(t => p(t)))
}

function telaSegundo() {
  const e = S.jogo
  return [h('div.faixa', {}, p('A votação empatou', 'it'), h('h1', {}, 'Segundo turno')), h('div.corpo', {},
    h('h1.grito', { style: 'font-size:42px' }, juntar(e.candidatos.map(nome))), apuracao(e.eventos.filter(x => x.dia === e.dia && x.quando === 'votacao'), e.dia, 1),
    p('Cada um pode dizer uma última palavra em sua defesa. Depois, a vila vota só entre eles: vai à forca quem tiver mais votos. Se empatar de novo, ninguém morre.'),
    h('div.fim', {}, b('Votar de novo', votacao, 'sangue')))]
}

function telaSentenca() {
  const ev = S.jogo.eventos.filter(x => x.quando === 'votacao')
  const dia = ev.at(-1).dia, deste = ev.filter(x => x.dia === dia)
  const exec = deste.find(x => x.tipo === 'executado'), sem = deste.find(x => x.tipo === 'semExecucao')
  const turno = deste.some(x => x.tipo === 'segundoTurno') ? 2 : 1
  return [h('div.faixa', {}, p(sem?.primeiroDia ? 'Fim do primeiro dia' : 'A vila decidiu', 'it'), h('h1', {}, exec ? `${nome(exec.alvo)} vai à forca` : 'Ninguém vai à forca')), h('div.corpo', {},
    h('div', { style: 'font-size:23px' }, sem && p(sem.primeiroDia ? 'Hoje a vila só conversou, como a mesa combinou.' : sem.empate ? 'A votação empatou.' : S.jogo.regras.maioria === 'mais' || turno === 2 ? 'Ninguém recebeu votos.' : 'Nenhum nome juntou metade dos vivos.'),
      noticias(x => x.dia === dia && x.quando === 'votacao' && !['voto', 'contagem', 'segundoTurno', 'executado', 'semExecucao'].includes(x.tipo))),
    !sem?.primeiroDia && apuracao(deste, dia, turno),
    h('div.fim', {}, S.jogo.fase === 'fim' ? b('Ver o desfecho', () => ir('fim'), 'cheio') : b('Cai a noite', anoitecer, 'cheio')))]
}

// ---------- fim ----------
function telaFim() {
  const j = S.jogo, titulo = { vila: 'A vila venceu', lobos: 'Os lobos venceram', casal: 'O casal venceu', zumbi: 'Os Zumbis venceram', bandido: 'Os Bandidos venceram', seita: 'A Seita venceu', empate: 'Ninguém venceu' }[j.vencedor] ?? `O ${PAPEIS[j.vencedor].nome} venceu`
  const crônica = []
  for (let d = 1; d <= j.dia; d++) {
    const l = []
    for (const x of j.eventos.filter(x => x.dia === d)) { const t = cronica(x, nome, nomes); if (t) l.push(t) }
    if (l.length) crônica.push(h('h2', { style: 'font-size:26px;margin-top:8px' }, `${ordinal(d, 'a')} noite e dia`), l.map(t => p(t)))
  }
  return [j.vencedor === 'vila' || j.vencedor === 'empate' ? img('vila', 'Xilogravura da vila', 'vila') : carta({ lobos: 'lobo', casal: 'cupido' }[j.vencedor] ?? j.vencedor), h('div.corpo', {},
    h('h1.grito', {}, titulo), j.vencedores.length > 0 && p(`${j.vencedores.length > 1 ? 'Vencem' : 'Vence'} ${juntar(j.vencedores.map(nome))}.`),
    h('div.lista', {}, j.jogadores.map(x => h('div.linha', {}, h(x.vivo ? 'span' : 'span.morto', {}, x.nome), h('small', {}, PAPEIS[x.papelInicial].nome + (x.papel !== x.papelInicial ? `, depois ${PAPEIS[x.papel].nome}` : ''))))),
    h('h2', { style: 'margin-top:12px' }, 'O que ninguém viu'), crônica,
    h('div.fim', {}, b('Jogar de novo, mesma mesa', comecar, 'sangue'), b('Mudar a mesa ou as regras', () => { S.jogo = null; ir('preparo') })))]
}

// ---------- livro de papéis ----------
function telaLivro() {
  const secreta = !!S.jogo?.regras.mesaSecreta && S.etapa !== 'fim', conhecida = S.jogo && !secreta
  const lista = Object.keys(PAPEIS).filter(x => !conhecida || S.jogo.composicao.includes(x))
  return [h('div.faixa', {}, conhecida && p('Nesta partida', 'it'), h('h1', {}, 'Personagens')), h('div.corpo.livro', {},
    secreta && p('A mesa combinou esconder quais personagens foram sorteados. Aqui estão todos os que existem.', 'aviso'),
    lista.map(id => h('div.item', {}, carta(id), h('div', {}, h('h2', { style: 'font-size:27px' }, PAPEIS[id].nome + (conhecida ? ` × ${S.jogo.composicao.filter(x => x === id).length}` : '')), p(`Joga ${TIMES[PAPEIS[id].time]}`, 'it'), p(textoPapel(id))))),
    h('div.fim', {}, b('Voltar', voltar, 'cheio'))), S.etapa === 'discussao' && ui.quemDia === null && abas('livro')]
}

// ---------- som, tela acesa, relógio ----------
let audio
function sino(volume = .5) {
  if (S.semSom) return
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

/** Carrega as cartas antes: nenhuma demora a aparecer (o que entregaria um papel raro). */
function aquecer() { for (const id of ['vila', 'lobo', ...new Set(S.jogo?.composicao ?? [])]) new Image().src = `arte/${id}.png` }

// ---------- desenhar ----------
const TELAS = { inicio: telaInicio, preparo: telaPreparo, papeis: telaPapel, noite: telaNoite, amanhecer: telaAmanhecer, discussao: telaDiscussao, votacao: telaVotacao, segundo: telaSegundo, sentenca: telaSentenca, fim: telaFim }
function desenhar(topo = false) {
  if (S.etapa !== 'discussao') ui.abaVoto = false
  const y = scrollY
  tela.className = S.etapa === 'noite' ? 'noite' : ''
  const conteudo = ui.menu ? telaMenu() : ui.verRegras ? telaRegras() : ui.livro ? telaLivro() : TELAS[S.etapa]()
  const solta = S.etapa === 'inicio' && !ui.livro && !ui.menu && !ui.verRegras
  tela.replaceChildren(...[!solta && barra(), conteudo].flat(9).filter(Boolean))
  if (!solta) segurarVoltar()
  if (ui.focoNome) { ui.focoNome = false; document.getElementById('nome')?.focus() }
  scrollTo(0, topo ? 0 : y)
  salvar(); manterAcesa()
}
// o Voltar do celular (e o Esc no computador) faz o mesmo que o da tela, em vez de sair do jogo
function segurarVoltar() { try { if (!history.state?.lobisomem) history.pushState({ lobisomem: 1 }, '') } catch { /* sem histórico */ } }
addEventListener('popstate', () => { if (S.etapa !== 'inicio' || ui.livro || ui.menu || ui.verRegras) voltar() })
addEventListener('keydown', ev => { if (ev.key === 'Escape' && (S.etapa !== 'inicio' || ui.livro || ui.menu)) voltar() })

if (S.etapa === 'discussao' && !S.relogio) S.relogio = { total: 60, resta: 0, fim: null }
desenhar(true)
aquecer()

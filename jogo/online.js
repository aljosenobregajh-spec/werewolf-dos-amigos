// Jogo online: cada um no seu aparelho. Tudo o que aparece vem de `ver`, no servidor; aqui não há segredo dos outros.
import { PAPEIS, objetivo, MIN_JOGADORES } from './motor.js'
import { ACOES } from './textos.js'
import { casa, nome, nomes, juntar, ordinal, textoPapel, h, b, p, img, carta, escolha, pendencias, editarPapeis, editarRegras, editarTempo, tempo, lerRegras, lerPapeis, lacos, recados, resposta, noticias, mmss, sobre, apuracao, sentenca, desfecho, sino } from './comum.js'
import { prepararApp } from './instalar.js'

const tela = document.getElementById('tela')
const ler = k => { try { return localStorage.getItem('lobisomem-' + k) } catch { return null } }
const guardar = (k, v) => { try { v === null ? localStorage.removeItem('lobisomem-' + k) : localStorage.setItem('lobisomem-' + k, v) } catch { /* segue sem salvar */ } }
const token = ler('token') ?? [...crypto.getRandomValues(new Uint8Array(20))].map(x => x.toString(16).padStart(2, '0')).join('')
guardar('token', token)

const RESPOSTAS = ['visao', 'comparou', 'farejou', 'espiou', 'procurou']
const TEMPOS = { noite: [30, 45, 60, 90, 120], voto: [30, 45, 60, 90] }
const CANAL = { sala: 'Sala', vila: 'Vila', lobos: 'Alcateia', mortos: 'Mortos' }
let r = null // a última visão recebida
let sala = (new URL(location.href).searchParams.get('sala') ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5)
let ui = { aba: 'agora', sel: {}, erro: '', menu: false, livro: false, certeza: null, grupos: new Set(), lidas: 0, copiou: false, abrindo: false }
let ws = null, ligado = false, espera = 0, relogioServidor = 0, dentro = false, tentativa = null
Object.assign(casa, { jogadores: () => r.v.jogadores, som: () => ler('sem-som') !== '1' })

// ---------- ligação ----------
const mandar = m => {
  if (ws?.readyState !== 1) { ui.erro = 'Sem conexão. Tentando voltar.'; return desenhar() }
  ws.send(JSON.stringify(m))
}
const naEtapa = m => mandar({ ...m, e: r.e }) // vale só para a etapa que a pessoa está vendo
function ligar() {
  clearTimeout(tentativa)
  if (!dentro || !sala || ws?.readyState < 2) return
  const w = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/sala/${sala}`)
  w.onopen = () => w.send(JSON.stringify({ t: 'entrar', token, nome: ler('nome') ?? '' }))
  w.onmessage = ev => {
    if (w !== ws || ev.data === 'pong') return
    const m = JSON.parse(ev.data)
    if (m.t === 'visao') { espera = 0; ligado = true; receber(m.r) }
    else if (m.t === 'erro') { ui.erro = m.erro; if (m.de === 'entrar') { sairDaTela(); ui.erro = m.erro } desenhar() }
    else if (m.t === 'fim') { sairDaTela(); ui.erro = m.erro; desenhar(true) }
  }
  w.onclose = () => {
    if (w !== ws) return
    ligado = false
    if (!dentro) return
    espera = Math.min(15, espera * 2 || 1)
    tentativa = setTimeout(ligar, espera * 1000)
    desenhar()
  }
}
function sairDaTela() { dentro = false; r = null; ui.menu = ui.livro = false; ui.aba = 'agora'; guardar('sala', null); const w = ws; ws = null; w?.close() }
setInterval(() => { if (ws?.readyState === 1) ws.send('ping') }, 25000)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { espera = 0; ligar(); acesa() } })
addEventListener('online', () => { espera = 0; ligar() })

function receber(nova) {
  const mudou = !r || r.e !== nova.e, antes = r
  r = nova; relogioServidor = r.agora - Date.now()
  if (mudou) {
    Object.assign(ui, { sel: {}, erro: '', certeza: null })
    if (antes) {
      if (antes.etapa !== r.etapa && (r.etapa === 'papeis' || r.etapa === 'sala' || r.etapa === 'fim')) { ui.aba = 'agora'; ui.menu = ui.livro = false }
      if (['discussao', 'votacao', 'segundo', 'sentenca', 'fim'].includes(r.etapa)) sino(.25)
      if (r.etapa === 'papeis' && antes.etapa !== 'papeis') { ui.lidas = 0; ui.aba = 'agora' }
    }
    // chegou a hora de votar, dormir ou ouvir a sentença: traz a pessoa de volta da conversa
    if (['noite', 'votacao', 'segundo', 'sentenca'].includes(r.etapa)) { ui.aba = 'agora'; ui.livro = false }
  }
  desenhar(mudou)
}

// ---------- entrada ----------
function telaEntrada() {
  const erro = ui.erro && h('p.aviso', { role: 'alert' }, ui.erro)
  const comNome = f => ev => {
    ev?.preventDefault()
    const n = document.getElementById('nome').value.trim()
    if (!n) { ui.erro = 'Escreva seu nome primeiro.'; return desenhar() }
    guardar('nome', n); ui.erro = ''; f()
  }
  const entrar = () => {
    const c = sala || document.getElementById('codigo').value.toUpperCase().replace(/[^A-Z]/g, '')
    if (c.length !== 5) { ui.erro = 'O código da sala tem 5 letras.'; return desenhar() }
    abrirSala(c)
  }
  const criar = async () => {
    ui.abrindo = true; desenhar()
    try {
      const x = await fetch('/api/sala', { method: 'POST' }).then(x => x.json())
      if (!x.codigo) throw new Error(x.erro)
      abrirSala(x.codigo)
    } catch (e) { ui.erro = e.message && !/fetch|JSON|Load/i.test(e.message) ? e.message : 'O servidor não respondeu. Tente de novo daqui a pouco.' }
    ui.abrindo = false; desenhar(true)
  }
  const campo = (id, rotulo, extra) => h('label', { style: 'display:flex;flex-direction:column;gap:4px' }, rotulo, h('span.campo', {}, h('input', { id, autocomplete: 'off', ...extra })))
  return [img('capa', 'Xilogravura de um lobo diante da lua cheia', 'capa'), h('form.corpo', { onsubmit: comNome(sala ? entrar : () => document.getElementById('codigo').value ? entrar() : criar()) },
    h('h1.grito', { style: 'font-size:min(17vw,76px)' }, 'Lobisomem'),
    p(sala ? `Você foi chamado para a sala ${sala}.` : 'Cada um joga no próprio celular ou computador. Alguém abre a sala e manda o convite.'), erro,
    campo('nome', 'Seu nome', { maxLength: 14, value: document.getElementById('nome')?.value ?? ler('nome') ?? '' }),
    !sala && campo('codigo', 'Código da sala, se já tiver um', { maxLength: 5, autocapitalize: 'characters', style: 'text-transform:uppercase', value: document.getElementById('codigo')?.value ?? '' }),
    h('div.fim', {}, sala ? b('Entrar na sala', comNome(entrar), 'sangue') : [b(ui.abrindo ? 'Abrindo…' : 'Abrir uma sala', comNome(criar), 'sangue', { disabled: ui.abrindo }), b('Entrar com o código', comNome(entrar))],
      sala && b('Abrir outra sala', () => { sala = ''; history.replaceState(null, '', location.pathname); ui.erro = ''; desenhar(true) }), b('Jogar com um celular só', () => { location.href = './' })))]
}
function abrirSala(c) {
  sala = c; dentro = true; espera = 0
  guardar('sala', c)
  history.replaceState(null, '', `${location.pathname}?sala=${c}`)
  desenhar(true); ligar()
}

// ---------- sala ----------
const convite = () => `${location.origin}${location.pathname}?sala=${r.codigo}`
async function convidar() {
  const texto = { title: 'Lobisomem', text: `Entre na minha sala de Lobisomem: ${r.codigo}`, url: convite() }
  try {
    if (navigator.share) return await navigator.share(texto)
    await navigator.clipboard.writeText(convite()); ui.copiou = true; desenhar(); setTimeout(() => { ui.copiou = false; desenhar() }, 2500)
  } catch (e) { if (e.name !== 'AbortError') { ui.erro = `Copie o convite: ${convite()}`; desenhar() } }
}
const estado = x => [x.dono && 'conduz', x.fora && 'na próxima', !x.ligado && 'fora do ar'].filter(Boolean).join(', ')
function gente(editar) {
  return h('div.lista', {}, r.pessoas.map((x, k) => h('div.linha', {}, h('span', { style: 'flex:1' }, x.nome, x.pid === r.eu && h('small', {}, ' você')), estado(x) && h('small', {}, estado(x)),
    editar && k > 0 && h('button.passo', { type: 'button', 'aria-label': `Subir ${x.nome}`, onclick: () => mandar({ t: 'subir', pid: x.pid }) }, '↑'),
    editar && x.pid !== r.eu && h('button.passo', { type: 'button', 'aria-label': `Remover ${x.nome}`, onclick: () => { ui.certeza = { t: 'remover', pid: x.pid, nome: x.nome }; desenhar() } }, '×'))))
}
const certeza = (texto, botao, f) => h('div.aviso', { role: 'alert' }, p(texto), h('div.dupla', { style: 'margin-top:10px' }, b(botao, () => { ui.certeza = null; f() }, 'sangue'), b('Cancelar', () => { ui.certeza = null; desenhar() })))
const certezaDeRemover = () => { const c = ui.certeza; return c?.t === 'remover' && certeza(`Remover ${c.nome}?`, 'Remover', () => { mandar({ t: 'remover', pid: c.pid }); desenhar() }) }
const segundos = (titulo, k) => h('div.regra', { role: 'group', 'aria-label': titulo }, p(titulo, 'it'), h('div.opcoes', {}, TEMPOS[k].map(x => h('button', { type: 'button', 'aria-pressed': String(r.config[k] === x), onclick: () => mandar({ t: 'config', [k]: x }) }, `${x} s`))))

function telaSala() {
  const C = r.config, n = r.pessoas.length, aba = ['cartas', 'regras'].includes(ui.aba) ? ui.aba : 'agora'
  const falta = C.papeis ? pendencias(n, C.papeis) : []
  const partes = {
    agora: () => [h('div.convite.duplo', {}, p('Código da sala', 'it'), h('div.codigo', {}, r.codigo), b(ui.copiou ? 'Convite copiado' : 'Mandar o convite', convidar, 'cheio')),
      h('h2', {}, `Na sala (${n})`), r.dono && n > 1 && p('A ordem da lista é a da roda: alguns personagens dependem do vizinho.', 'it'), certezaDeRemover(), gente(r.dono)],
    cartas: () => r.dono ? editarPapeis({ n, papeis: C.papeis, livre: C.livre, grupos: ui.grupos, mudar: papeis => mandar({ t: 'papeis', papeis }) })
      : !C.papeis ? p('Quem conduz combinou esconder quais personagens estão na mesa.', 'aviso')
      : C.papeis.length ? h('div.livro', {}, h('h2', {}, `Personagens (${C.papeis.length} de ${n})`), lerPapeis(C.papeis)) : p(`Esperando pelo menos ${MIN_JOGADORES} pessoas.`),
    regras: () => r.dono ? [editarTempo(C.minutos, minutos => mandar({ t: 'config', minutos })), segundos('Tempo de cada noite', 'noite'), segundos('Tempo para votar', 'voto'),
      editarRegras({ regras: C.regras, papeis: C.papeis, n, mudar: regras => mandar({ t: 'config', regras }) })]
      : [p(`Conversa: ${tempo(C.minutos)}. Noite: ${C.noite} segundos. Votação: ${C.voto} segundos.`), lerRegras(C.regras)],
  }
  return [h('div.faixa', {}, h('h1', {}, { agora: 'A sala', cartas: 'Personagens', regras: 'Regras' }[aba])), h('div.corpo', {}, avisoErro(), partes[aba](),
    h('div.fim', {}, falta.map(x => p(x, 'it')), r.dono ? b('Começar a partida', () => mandar({ t: 'comecar' }), 'sangue', { disabled: falta.length > 0 }) : p(`${r.pessoas.find(x => x.dono)?.nome} conduz a sala e começa a partida.`, 'it')))]
}

// ---------- partida ----------
const avisoErro = () => ui.erro && h('p.aviso', { role: 'alert' }, ui.erro)
const doDia = x => x.dia === r.v.dia && x.quando === 'discussao'
/** Botão de confirmar a etapa, com quantos já confirmaram (nunca quem). */
function pronto(texto, pode = true) {
  const x = r.espera
  if (!x?.eu) return x && p(`${x.feitos} de ${x.total} já confirmaram.`, 'segredo')
  return [x.pronto ? b('Mudar de ideia', () => naEtapa({ t: 'pronto', sim: false })) : b(texto, () => naEtapa({ t: 'pronto' }), 'cheio', { disabled: !pode }),
    p(x.pronto ? `Esperando os outros: ${x.feitos} de ${x.total}.` : `${x.feitos} de ${x.total} já confirmaram.`, 'segredo')]
}
const igual = (a, c) => JSON.stringify(a ?? null) === JSON.stringify(c ?? null)

/** O que já está valendo para esta ação. */
const dadoDe = a => { const v = r.v; return a.tipo === 'marcar' ? v.recursos.marcado : v.escolhas[a.tipo] ?? (a.tipo === 'mirar' ? v.recursos.mira : a.tipo === 'armar' ? v.armadilha : null) }
/** Uma ação do personagem. Escolher o nome e tocar no botão envia; dá para trocar até a etapa acabar. */
function blocoAcao(a) {
  const v = r.v, T = ACOES[a.tipo], enviar = alvo => { delete ui.sel[a.tipo]; naEtapa({ t: 'agir', acao: a.tipo, alvo }) }
  const cabeca = [T.pergunta && h('h2', {}, T.pergunta), T.nota && p(T.nota), a.tipo === 'atirar' && p(`Balas: ${v.recursos.balas}.`)]
  if (a.opcoes) return h('section.acao', {}, cabeca, a.opcoes.map(o => h('div.item', {}, h('h2', { style: 'font-size:27px' }, PAPEIS[o].nome), p(textoPapel(o)), b(`${T.verbo} ${PAPEIS[o].nome}`, () => enviar(o), 'sangue'))), p('Para continuar como está, só confirme no fim da tela.', 'it'))
  if (!a.alvos) {
    const feito = v.escolhas[a.tipo] === true
    return h('section.acao', {}, cabeca, feito ? [p('Escolhido para esta noite.', 'aviso'), b('Desfazer', () => enviar(false))] : b(T.verbo, () => enviar(undefined), 'sangue'))
  }
  const dado = dadoDe(a)
  const atual = a.tipo in ui.sel ? ui.sel[a.tipo] : dado, quantos = [atual ?? []].flat().length, falta = (a.min ?? 1) - quantos
  return h('section.acao', {}, cabeca, escolha(a.alvos, atual, x => { ui.sel[a.tipo] = x; desenhar() }, a.n ?? 1),
    igual(atual, dado) ? dado !== null && [p(`Escolhido: ${nomes(dado)}.`, 'aviso')]
      : atual === null ? b('Desistir da escolha', () => enviar(null)) : falta > 0 ? b('Escolha mais um nome', () => {}, '', { disabled: true })
      : b(`${T.verbo} ${nomes(atual)}`, () => enviar(atual), 'sangue'))
}
/** Há um nome tocado e ainda não enviado? */
const pendente = () => r.v.acoes.some(a => a.tipo in ui.sel && ui.sel[a.tipo] !== null && !igual(ui.sel[a.tipo], dadoDe(a)))
const respostas = () => r.v.eventos.filter(x => RESPOSTAS.includes(x.tipo) && x.de === r.v.eu && x.dia === r.v.dia && x.quando === 'noite').map(x => h('div.duplo', {}, p('Só você sabe:', 'it'), resposta(x)))
const morto = () => !r.v.vivo && p('Você morreu. Pode acompanhar tudo e conversar com os outros mortos.', 'aviso')

const ETAPAS = {
  papeis() {
    const v = r.v, q = PAPEIS[v.papel]
    return [carta(v.papel), h('div.corpo', {}, avisoErro(), h('div', {}, p(`${v.nome}, esta é a sua sorte:`, 'it'), h('h1.grito', { style: 'font-size:min(16vw,68px)' }, q.nome)),
      p(textoPapel(v.papel)), objetivo(v.papel) && p(objetivo(v.papel)), lacos(v).map(t => p(t, 'duplo')), h('div.fim', {}, pronto('Já vi meu papel')))]
  },
  noite() {
    const v = r.v, votos = Object.entries(v.votosLobos).filter(([l]) => +l !== v.eu)
    return [h('div.faixa', {}, p(`${v.nome}, ${PAPEIS[v.papel].nome}`, 'it'), h('h1', { style: 'font-size:42px' }, `${ordinal(v.dia, 'a')} noite`)), h('div.corpo', {}, avisoErro(), morto(),
      v.vivo && [recados(v).map(t => p(t, 'aviso')), respostas(), lacos(v).map(t => p(t)),
        votos.length > 0 && p(votos.map(([l, x]) => `${nome(l)} escolheu ${nomes(x)}.`).join(' '), 'aviso'), v.lobosDoentes && p('A alcateia passou mal com o Doente e não ataca esta noite.', 'aviso'),
        v.acoes.map(blocoAcao),
        !v.acoes.length && !respostas().length && p(v.bloqueio === 'preso' ? 'Você está preso esta noite: não age, e ninguém pode atacar você.' : v.bloqueio ? 'Um pesadelo prende você na cama: esta noite você não age.' : 'Você dorme. Toque em Pronto para a noite passar mais depressa.')],
      h('div.fim', {}, v.vivo && pendente() && p('Você tocou num nome, mas ainda não confirmou.', 'it'), pronto('Pronto', !pendente())))]
  },
  discussao() {
    const v = r.v, vivos = v.jogadores.filter(j => j.vivo), mortos = v.jogadores.filter(j => !j.vivo), semForca = v.regras.semForca && v.dia === 1
    return [h('div.faixa', {}, h('h1', {}, `${ordinal(v.dia, 'o')} dia`)), h('div.corpo', {}, avisoErro(), h('div.duplo', { style: 'font-size:22px;display:flex;flex-direction:column;gap:8px' }, noticias(v, doDia)), morto(),
      v.vivo && recados(v).map(t => p(t, 'aviso')), b('Conversar com a vila', () => { ui.aba = 'conversa'; desenhar(true) }),
      p(`Vivos (${vivos.length}): ${juntar(vivos.map(j => j.nome))}.`), mortos.length > 0 && p(['Mortos: ', mortos.map((j, k) => [k ? ', ' : '', h('span.morto', {}, j.nome), sobre(j, v.regras)]), '.']),
      v.vivo && v.acoes.length > 0 && [v.acoes.map(blocoAcao)],
      h('div.fim', {}, pronto(semForca ? 'Por mim, pode cair a noite' : 'Por mim, já dá para votar'), p('Quando mais da metade dos vivos confirmar, a conversa acaba.', 'segredo')))]
  },
  segundo() {
    const v = r.v
    return [h('div.faixa', {}, p('A votação empatou', 'it'), h('h1', {}, 'Segundo turno')), h('div.corpo', {}, avisoErro(), h('h1.grito', { style: 'font-size:42px' }, nomes(v.candidatos)), apuracao(v, v.dia, 1),
      p('Quem empatou pode se defender na conversa. Depois, a vila vota só entre eles: vai à forca quem tiver mais votos. Se empatar de novo, ninguém morre.'), h('div.fim', {}, pronto('Já ouvi. Votar')))]
  },
  votacao() {
    const v = r.v, R = v.regras, meu = v.votos[v.eu], sel = 'voto' in ui.sel ? ui.sel.voto : meu ?? null, votei = r.espera.pronto
    return [h('div.faixa', {}, v.candidatos && p('Segundo turno', 'it'), h('h1', {}, 'Quem vai à forca?')), h('div.corpo', {}, avisoErro(), morto(), recados(v).map(t => p(t, 'aviso')),
      !v.podeVotar ? v.vivo && p('Você não vota hoje.', 'aviso') : [v.candidatos && p(`Só entre ${nomes(v.candidatos)}.`), escolha((v.candidatos ?? v.jogadores.filter(j => j.vivo).map(j => j.id)).filter(x => x !== v.eu), sel, x => { ui.sel.voto = x; desenhar() })],
      h('div.fim', {}, v.podeVotar && [votei && p(meu === undefined ? 'Você não votou em ninguém.' : `Seu voto: ${nome(meu)}. Dá para trocar até todos votarem.`, 'aviso'),
        (sel !== (meu ?? null) || !votei) && b(sel === null ? 'Escolha um nome' : `Votar em ${nome(sel)}`, () => naEtapa({ t: 'votar', alvo: sel }), 'sangue', { disabled: sel === null }),
        R.branco && !(votei && meu === undefined) && b('Não voto em ninguém', () => { delete ui.sel.voto; naEtapa({ t: 'votar', alvo: null }) })],
        p(`${r.espera.feitos} de ${r.espera.total} já votaram. ${{ nomes: 'No fim, todos verão em quem você votou.', contagem: 'Ninguém saberá em quem você votou, só a contagem.', resultado: 'Ninguém saberá em quem você votou.' }[R.voto]}`, 'segredo')))]
  },
  sentenca() { const [faixa, conteudo] = sentenca(r.v); return [faixa, h('div.corpo', {}, avisoErro(), conteudo, h('div.fim', {}, pronto('Continuar')))] },
  fim() {
    const [gravura, conteudo] = desfecho(r.v)
    return [gravura, h('div.corpo', {}, avisoErro(), conteudo, h('div.fim', {}, r.dono ? [b('Jogar de novo, mesma mesa', () => mandar({ t: 'comecar' }), 'sangue', { disabled: pendencias(r.pessoas.length, r.config.papeis).length > 0 }), b('Voltar à sala', () => mandar({ t: 'sala' }))] : p('Esperando quem conduz a sala.', 'it')))]
  },
}
const telaFora = () => [h('div.faixa', {}, h('h1', {}, 'Em jogo')), h('div.corpo', {}, avisoErro(), p('A partida já começou. Você entra na próxima.'), gente(false))]

function telaConversa() {
  const silencio = r.etapa === 'noite' ? 'É noite: a vila dorme em silêncio.' : r.etapa === 'votacao' || r.etapa === 'sentenca' ? 'Agora ninguém fala.' : r.etapa === 'papeis' ? 'A conversa abre no primeiro dia.' : 'Você não pode falar agora.'
  ui.lidas = r.conversa.at(-1)?.n ?? 0
  let dia = null
  return [h('div.corpo.conversa', { role: 'log' }, avisoErro(), !r.conversa.length && p('Ninguém falou ainda.', 'it'),
    r.conversa.map(m => { const novo = m.dia !== dia && m.dia > 0; dia = m.dia; return [novo && h('h2', { style: 'font-size:24px' }, `${ordinal(m.dia, 'o')} dia`), h(`p.fala${m.canal === 'lobos' || m.canal === 'mortos' ? '.reservada' : ''}`, {}, h('b', {}, m.meu ? 'Você' : m.nome), m.canal !== 'vila' && m.canal !== 'sala' ? ` (${CANAL[m.canal]})` : '', ': ', m.texto)] }),
    !r.canal && p(silencio, 'it'))]
}
function telaPapel() {
  const v = r.v
  return [carta(v.papel), h('div.corpo', {}, h('h1.grito', {}, PAPEIS[v.papel].nome), p(textoPapel(v.papel)), objetivo(v.papel) && p(objetivo(v.papel)), lacos(v).map(t => p(t, 'duplo')), recados(v).map(t => p(t, 'aviso')),
    v.eventos.filter(x => RESPOSTAS.includes(x.tipo) && x.de === v.eu).map(x => h('div.item', {}, p(`${ordinal(x.dia, 'a')} noite`, 'it'), resposta(x))),
    h('div.fim', {}, b('Todos os personagens e regras', () => { ui.livro = true; desenhar(true) })))]
}
function telaLivro() {
  const lista = r.v ? r.v.composicao : r.config.papeis
  return [h('div.faixa', {}, h('h1', {}, 'Personagens')), h('div.corpo.livro', {}, !lista && p('A mesa combinou esconder quais personagens estão em jogo. Aqui estão todos os que existem.', 'aviso'), lerPapeis(lista?.length ? lista : null),
    h('h2', { style: 'font-size:40px;margin-top:16px' }, 'Regras'), p(`Conversa: ${tempo(r.config.minutos)}.`), lerRegras(r.v?.regras ?? r.config.regras), h('div.fim', {}, b('Voltar', voltar, 'cheio')))]
}
function telaMenu() {
  const jogo = !['sala', 'fim'].includes(r.etapa), item = (t, f) => h('button.linha', { type: 'button', onclick: f }, t), dono = r.dono && jogo
  const fechar = f => () => { ui.menu = false; f(); desenhar(true) }, perguntar = t => () => { ui.certeza = { t }; desenhar() }
  return [h('div.faixa', {}, h('h1', {}, 'Menu')), h('div.corpo', {}, avisoErro(), p(`Sala ${r.codigo}`, 'it'),
    h('div.lista', {}, item(ui.copiou ? 'Convite copiado' : 'Mandar o convite', convidar), item('Personagens e regras', fechar(() => { ui.livro = true })),
      item(casa.som() ? 'Desligar o sino' : 'Ligar o sino', () => { guardar('sem-som', casa.som() ? '1' : null); sino(.25); desenhar() }), item('Sair da sala', perguntar('sair'))),
    ui.certeza?.t === 'sair' && certeza(jogo ? 'Sair agora? A partida segue sem você, e não dá para voltar a ela.' : 'Sair da sala?', 'Sair', () => { mandar({ t: 'sair' }); sala = ''; sairDaTela(); history.replaceState(null, '', location.pathname); desenhar(true) }),
    dono && [h('h2', { style: 'margin-top:10px' }, 'Conduzir'), p('Quem conduz não vê nada a mais. Isto serve para quando alguém some.', 'it'),
      h('div.lista', {}, r.etapa === 'discussao' && r.prazo && item('Pausar o relógio', fechar(() => mandar({ t: 'pausar' }))), r.pausa && item('Seguir com o relógio', fechar(() => mandar({ t: 'seguir' }))),
        (r.prazo || r.pausa) && item('Mais 1 minuto', fechar(() => mandar({ t: 'maisTempo' }))), item('Encerrar esta etapa agora', perguntar('pular')), item('Acabar a partida e voltar à sala', perguntar('encerrar'))),
      ui.certeza?.t === 'pular' && certeza('Passar adiante sem esperar quem falta?', 'Passar adiante', fechar(() => naEtapa({ t: 'pular' }))), ui.certeza?.t === 'encerrar' && certeza('Acabar a partida para todos?', 'Acabar', fechar(() => mandar({ t: 'encerrar' }))),
      h('h2', { style: 'margin-top:10px' }, 'Pessoas'), certezaDeRemover(), gente(true)],
    h('div.fim', {}, b('Fechar', voltar, 'cheio')))]
}

// ---------- voltar ----------
function volta() {
  if (ui.menu) return ['Fechar', () => { ui.menu = false; ui.certeza = null }]
  if (ui.livro) return ['Voltar', () => { ui.livro = false }]
  if (ui.aba !== 'agora') return [r.etapa === 'sala' ? 'Sala' : 'Jogo', () => { ui.aba = 'agora' }]
  return null
}
function voltar() { const v = volta(); if (v) v[1](); else ui.menu = true; desenhar(true) }
function segurarVoltar() { try { if (!history.state?.lobisomem) history.pushState({ lobisomem: 1 }, '') } catch { /* sem histórico */ } }
addEventListener('popstate', () => { if (r) voltar() })
addEventListener('keydown', ev => { if (ev.key === 'Escape' && r) voltar() })

// ---------- desenhar ----------
const falta = () => r?.pausa ? r.pausa / 1000 : r?.prazo ? Math.max(0, (r.prazo - Date.now() - relogioServidor) / 1000) : null
const textoRelogio = () => { const f = falta(); return f === null ? '' : r.pausa ? `${mmss(f)} pausado` : mmss(f) }
setInterval(() => { const n = document.getElementById('relogio'); if (n && n.textContent !== textoRelogio()) n.textContent = textoRelogio() }, 250)

const topo = h('div'), meio = h('div.meio'), pe = h('div.pe')
// o campo da conversa nunca é redesenhado: quem está digitando não perde o texto nem o teclado
const campo = h('input', { id: 'fala', maxLength: 280, autocomplete: 'off', enterKeyHint: 'send', 'aria-label': 'Mensagem' })
const falar = h('form.campo.falar', { onsubmit: ev => { ev.preventDefault(); const texto = campo.value.trim(); if (texto && ws?.readyState === 1) { mandar({ t: 'falar', texto }); campo.value = '' } } }, campo, h('button.b.cheio', { type: 'submit' }, 'Falar'))
const abas = h('nav.abas', { 'aria-label': 'Partes do jogo' })
pe.append(falar, abas)
tela.append(topo, meio, pe)

let trava
async function acesa() { try { if (r && document.visibilityState === 'visible' && (!trava || trava.released)) trava = await navigator.wakeLock?.request('screen') } catch { /* não permitido */ } }

function desenhar(subir = false) {
  const y = scrollY, noFim = innerHeight + scrollY > document.documentElement.scrollHeight - 80
  if (!r) {
    topo.replaceChildren(); pe.hidden = true; tela.className = ''
    const foco = document.activeElement?.id
    meio.replaceChildren(...(dentro ? [h('div.passe', {}, p(ui.erro || 'Entrando na sala…', 'it'), h('h1.grito', {}, sala), b('Desistir', () => { sairDaTela(); desenhar(true) }))] : telaEntrada()).flat(9).filter(Boolean))
    if (foco) document.getElementById(foco)?.focus()
    if (subir) scrollTo(0, 0)
    return
  }
  const naSala = r.etapa === 'sala', v = volta(), conversa = ui.aba === 'conversa' && !ui.menu && !ui.livro
  if (!r.v && ui.aba === 'papel') ui.aba = 'agora'
  tela.className = r.etapa === 'noite' ? 'noite' : ''
  topo.replaceChildren(...[h('nav.barra', { 'aria-label': 'Atalhos' }, v ? h('button', { type: 'button', onclick: voltar }, `‹ ${v[0]}`) : h('span.lugar', {}, r.codigo),
    h('span.lugar', { id: 'relogio', role: 'timer' }, textoRelogio()), h('button', { type: 'button', onclick: () => { if (!ui.menu) { ui.menu = true; ui.certeza = null; mandar({ t: 'ver' }); desenhar(true) } } }, 'Menu')),
  !ligado && h('p.queda', { role: 'status' }, 'Sem conexão. Tentando voltar…')].filter(Boolean))
  const conteudo = ui.menu ? telaMenu() : ui.livro ? telaLivro() : conversa ? telaConversa() : naSala ? telaSala() : !r.v ? telaFora() : ui.aba === 'papel' ? telaPapel() : ETAPAS[r.etapa]()
  meio.replaceChildren(...conteudo.flat(9).filter(Boolean))
  pe.hidden = ui.menu || ui.livro
  falar.hidden = !conversa || !r.canal
  campo.placeholder = { sala: 'Fale com a sala', vila: 'Fale com a vila', lobos: 'Só a alcateia lê', mortos: r.v?.vivo ? 'Só os mortos leem' : 'Só os mortos leem (e o Médium, à noite)' }[r.canal] ?? ''
  const novas = conversa ? 0 : r.conversa.filter(m => m.n > ui.lidas && !m.meu).length
  const l = naSala ? [['agora', 'Sala'], ['cartas', 'Papéis'], ['regras', 'Regras'], ['conversa', 'Conversa']] : r.v ? [['agora', 'Jogo'], ['conversa', 'Conversa'], ['papel', 'Meu papel']] : [['agora', 'Jogo'], ['conversa', 'Conversa']]
  const ativa = l.some(([k]) => k === ui.aba) ? ui.aba : 'agora'
  abas.replaceChildren(...l.map(([k, t]) => h('button', { type: 'button', 'aria-current': k === ativa ? 'page' : undefined, onclick: () => { ui.aba = k; ui.erro = ''; desenhar(true) } }, k === 'conversa' && novas ? `${t} (${novas})` : t)))
  segurarVoltar(); acesa()
  if (conversa ? subir || noFim : false) scrollTo(0, document.documentElement.scrollHeight)
  else scrollTo(0, subir ? 0 : y)
}

// recarregou a página no meio do jogo: volta direto
if (sala && ler('sala') === sala && ler('nome')) { dentro = true; ligar() }
else if (!sala && ler('sala') && ler('nome')) abrirSala(ler('sala'))
desenhar(true)
prepararApp({ livre: () => !dentro && !document.getElementById('nome')?.matches(':focus'), mudou: () => {} })

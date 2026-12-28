// Peças de tela usadas pelos dois modos: um celular só (app.js) e online (online.js).
import { PAPEIS, MIN_JOGADORES, mesaSurpresa, problemasDaMesa, ehMatilha } from './motor.js'
import { REGRAS, comRegras, avisosDasRegras } from './regras.js'
import { recado, publico, cronica } from './textos.js'

/** O que muda de um modo para o outro. Cada modo preenche ao abrir. */
export const casa = { jogadores: () => [], som: () => true, texto: {} }
export const nome = id => casa.jogadores()[id].nome
export const textoPapel = p => casa.texto[p] ?? PAPEIS[p].texto
export const AURAS = { boa: 'boa', ma: 'má', desconhecida: 'desconhecida' }
export const TIMES = { vila: 'da vila', lobos: 'dos lobos', solo: 'sozinho' }
export const ORD = ['', 'Primeir', 'Segund', 'Terceir', 'Quart', 'Quint', 'Sext', 'Sétim', 'Oitav', 'Non', 'Décim']

// ---------- elementos ----------
export function h(tag, props = {}, ...filhos) {
  const [nome, ...classes] = tag.split('.')
  const n = document.createElement(nome)
  if (classes.length) n.className = classes.join(' ')
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== false) k in n && !k.includes('-') ? (n[k] = v) : n.setAttribute(k, v)
  n.append(...filhos.flat(9).filter(x => x != null && x !== false && x !== ''))
  return n
}
export const b = (texto, onclick, classe = '', extra = {}) => h(`button.b${classe && '.' + classe}`, { type: 'button', onclick, ...extra }, texto)
export const p = (texto, classe = '') => h(classe ? `p.${classe}` : 'p', {}, texto)
export const img = (arquivo, alt, classe) => h(`div.gravura.${classe}`, {}, h('img', { src: `arte/${arquivo}.png`, alt }))
export const carta = (id, alt = '') => h('div.gravura.carta', {}, h('img', { src: `arte/${id}.png`, alt }))
export const svg = texto => { const t = document.createElement('template'); t.innerHTML = texto; return t.content.firstElementChild }
export const cruz = () => svg('<svg class="cruz" viewBox="0 0 44 40" aria-hidden="true"><path d="M4 6 Q8 2 12 6 Q22 16 38 33 Q41 37 36 38 Q31 38 27 32 Q16 18 4 6Z"/><path d="M39 3 Q42 6 38 10 Q24 22 10 37 Q6 40 4 35 Q4 31 9 27 Q22 16 34 3 Q37 0 39 3Z"/></svg>')
export const juntar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`
export const ordinal = (n, letra) => ORD[n] ? ORD[n] + letra : `${n}${letra === 'a' ? 'ª' : 'º'}`

/** Lista de nomes para escolher `max` pessoas. `atual`: id, lista ou null. */
export const escolha = (ids, atual, mudar, max = 1) => {
  const l = [atual ?? []].flat()
  const tocar = id => {
    if (max === 1) return mudar(l.includes(id) ? null : id)
    const novo = l.includes(id) ? l.filter(x => x !== id) : [...l, id].slice(-max)
    mudar(novo.length ? novo : null)
  }
  return h('div.lista', {}, ids.map(id => h('button.linha', { type: 'button', 'aria-pressed': String(l.includes(id)), onclick: () => tocar(id) },
    h('span', {}, nome(id)), l.includes(id) ? cruz() : h('span.caixinha', { 'aria-hidden': 'true' }))))
}
export const nomes = x => juntar([x].flat().map(nome))

// ---------- preparação ----------
export const GRUPOS = [['Vila', 'vila'], ['Lobos', 'lobos'], ['Solitários', 'solo']].map(([t, time]) => [t, Object.keys(PAPEIS).filter(id => PAPEIS[id].time === time)])
export const tempo = m => !m ? 'sem relógio' : `${m} ${m === 1 ? 'minuto' : 'minutos'}`
export const editarTempo = (minutos, mudar) => [h('h2', {}, 'Tempo de conversa'),
  h('div', { style: 'display:flex;align-items:center;gap:14px' },
    h('button.passo', { type: 'button', 'aria-label': 'Um minuto a menos', disabled: minutos <= 0, onclick: () => mudar(minutos - 1) }, '−'),
    h('span', { style: 'font-size:24px;flex:1;text-align:center' }, tempo(minutos)),
    h('button.passo', { type: 'button', 'aria-label': 'Um minuto a mais', disabled: minutos >= 15, onclick: () => mudar(minutos + 1) }, '+'))]
/** O que ainda impede de começar. */
export const pendencias = (n, papeis) => { const dif = n - papeis.length; return n < MIN_JOGADORES ? [`Faltam ${MIN_JOGADORES - n} ${MIN_JOGADORES - n === 1 ? 'pessoa' : 'pessoas'} para começar.`]
  : dif > 0 ? [`Falta escolher ${dif} ${dif === 1 ? 'personagem' : 'personagens'}.`]
  : dif < 0 ? [`Há ${-dif} ${dif === -1 ? 'personagem' : 'personagens'} a mais. Tire para continuar.`] : problemasDaMesa(papeis) }
/** Editor de personagens. `mudar(lista)`; null volta à mesa sugerida. Nunca passa de `n`. */
export function editarPapeis({ n, papeis, livre, grupos, mudar }) {
  const dif = n - papeis.length, qtd = x => papeis.filter(y => y === x).length
  return n < MIN_JOGADORES ? p('Junte as pessoas primeiro: a quantidade de personagens é a de jogadores.') : [
    h('h2', {}, `Personagens (${papeis.length} de ${n})`),
    p(livre ? 'Para trocar, tire um e ponha outro.' : 'Esta é a mesa sugerida para vocês. Para trocar, tire um e ponha outro.'),
    h('div.dupla', {}, b('Mesa surpresa', () => mudar(mesaSurpresa(n, crypto.getRandomValues(new Uint32Array(1))[0]))), livre && b('Voltar à sugerida', () => { mudar(null) })),
    dif > 0 && b('Completar com Aldeões', () => mudar([...papeis, ...Array(dif).fill('aldeao')])),
    papeis.length > 0 && p(`Na mesa: ${juntar([...new Set(papeis)].map(id => PAPEIS[id].nome + (qtd(id) > 1 ? ` × ${qtd(id)}` : '')))}.`, 'duplo'),
    GRUPOS.map(([titulo, ids]) => h('details.grupo', { open: grupos.has(titulo), ontoggle: ev => { ev.target.open ? grupos.add(titulo) : grupos.delete(titulo) } },
      h('summary', {}, h('span', {}, titulo), h('small', {}, `${papeis.filter(x => ids.includes(x)).length} na mesa, ${ids.length} para escolher`)),
      ids.map(id => h('div.papelRow', {},
        h('span', {}, PAPEIS[id].nome, h('small', {}, textoPapel(id))),
        h('button.passo', { type: 'button', 'aria-label': `Tirar ${PAPEIS[id].nome}`, disabled: !qtd(id), onclick: () => { const l = [...papeis]; l.splice(l.indexOf(id), 1); mudar(l) } }, '−'),
        h('b', {}, String(qtd(id))),
        h('button.passo', { type: 'button', 'aria-label': `Pôr ${PAPEIS[id].nome}`, disabled: dif <= 0, onclick: () => { if (papeis.length < n) mudar([...papeis, id]) } }, '+')))))]
}
/** Editor das regras da casa. `mudar(parte)`. */
export function editarRegras({ regras, papeis, n, mudar }) {
  return [
    [...new Set(Object.values(REGRAS).map(x => x.grupo))].map(g => [h('h2', { style: 'margin-top:14px' }, g), Object.entries(REGRAS).filter(([, x]) => x.grupo === g).map(([k, x]) =>
      h('div.regra', { role: 'group', 'aria-label': x.titulo }, p(x.titulo, 'it'),
        h('div.opcoes', {}, x.opcoes.map(o => h('button', { type: 'button', 'aria-pressed': String(regras[k] === o[0]), onclick: () => mudar({ [k]: o[0] }) }, o[1]))),
        p(x.opcoes.find(o => o[0] === regras[k])[2], 'segredo')))]),
    avisosDasRegras(regras, papeis, n).map(t => p(t, 'aviso')),
    JSON.stringify(regras) !== JSON.stringify(comRegras()) && b('Voltar às regras comuns', () => mudar(comRegras()))]
}
/** Regras combinadas, só para ler. */
export const lerRegras = R => Object.entries(REGRAS).map(([k, x]) => { const o = x.opcoes.find(o => o[0] === R[k]); return h('div.item', {}, p(`${x.titulo}:`, 'it'), h('h2', { style: 'font-size:27px' }, o[1]), p(o[2])) })
/** Lista de personagens. `composicao`: só os da partida; sem ela, todos. */
export const lerPapeis = composicao => Object.keys(PAPEIS).filter(x => !composicao || composicao.includes(x)).map(id => h('div.item', {}, carta(id), h('div', {},
  h('h2', { style: 'font-size:27px' }, PAPEIS[id].nome + (composicao ? ` × ${composicao.filter(x => x === id).length}` : '')), p(`Joga ${TIMES[PAPEIS[id].time]}`, 'it'), p(textoPapel(id)))))

// ---------- partida ----------
/** O que a pessoa sabe sobre os outros, por causa do papel ou do que lhe aconteceu. */
export function lacos(v) {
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
export function recados(v) {
  return v.eventos.filter(x => x.para && x.dia >= v.dia - (v.fase === 'noite' ? 1 : 0)).map(x => recado(x, v, nomes)).filter(Boolean)
}

export function resposta(x) {
  if (x.tipo === 'visao') return [p(`${nome(x.alvo)} ${x.papel ? 'é' : 'tem aura'}`, 'it'), h('h1.grito', {}, x.papel ? PAPEIS[x.papel].nome : AURAS[x.aura]),
    x.aura && p({ boa: 'Parece ser alguém da vila.', ma: 'Parece ser lobo.', desconhecida: 'Pode ser de qualquer lado: vila com poder forte, Lobo Alfa ou solitário.' }[x.aura])]
  if (x.tipo === 'comparou') return [p(nomes(x.alvos), 'it'), h('h1.grito', {}, x.mesmo ? 'São do mesmo time' : 'São de times diferentes')]
  if (x.tipo === 'farejou') return [p(nomes(x.alvos), 'it'), h('h1.grito', {}, x.achou ? 'Cheira a lobo' : 'Nenhum lobo'), p(x.achou ? 'Pelo menos um deles é lobo.' : 'Você perdeu o faro para sempre.')]
  if (x.tipo === 'procurou') return [p(nome(x.alvo), 'it'), h('h1.grito', {}, x.achou ? 'É a Vidente' : 'Não é a Vidente')]
  return [p('Você espiou pela fresta', 'it'), h('h1.grito', {}, x.achou ? nomes(x.alvos).replace(' e ', ' ou ') : 'Ninguém'), p(x.achou ? 'Um dos dois é lobo.' : 'Não há lobos acordados.')]
}

export function noticias(J, filtro) {
  return J.eventos.filter(filtro).filter(x => !x.para).map(x => publico(x, nome)).filter(Boolean).map(([t, vermelho]) => p([t, vermelho && h('span.grito', {}, ` ${vermelho}`)]))
}
export const mmss = s => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
/** Vela que encolhe: `r` segundos que faltam de `total`. */
export function vela(r, total) {
  const f = Math.min(1, r / (total || 1)), topo = 176 - f * 102
  const chama = r > 0 ? `<g transform="translate(0 ${topo - 74})"><path d="M30 8 Q50 36 40 54 Q34 64 26 60 Q12 52 20 34 Q24 24 30 8Z" fill="#b8260f" stroke="#181310" stroke-width="3.5"/><path d="M30 34 Q36 46 30 54 Q24 48 30 34Z" fill="#d9d3c3"/></g>` : ''
  let marcas = ''
  for (let y = 104; y < 190; y += 20) if (y > topo + 8) marcas += `M34 ${y} L46 ${y} `
  return `<path d="M14 ${topo} L46 ${topo} L46 196 L14 196Z" fill="#d9d3c3" stroke="#181310" stroke-width="4"/>
    <path d="M14 ${topo} Q10 ${topo + 10} 17 ${topo + 16} Q22 ${topo + 20} 20 ${topo + 8} L30 ${topo + 5} Q34 ${topo + 26} 40 ${topo + 14} L46 ${topo}Z" fill="#181310"/>
    <path d="${marcas || 'M0 0'}M30 ${topo} L30 ${topo - 14}" fill="none" stroke="#181310" stroke-width="3"/>${chama}<path d="M4 196 L56 196 L48 212 L12 212Z" fill="#181310"/>`
}

/** O que a mesa sabe de quem morreu, conforme a regra combinada. */
export const sobre = (j, regras) => j.revelado || j.publico ? ` (${PAPEIS[j.papel].nome})` : regras.revelar === 'time' ? ` (${{ vila: 'da vila', lobos: 'dos lobos', solo: 'jogava sozinho' }[j.time ?? PAPEIS[j.papel].time]})` : ''
/** Os votos de um turno, até onde a regra combinada deixa ver. `J`: a partida ou a visão de alguém. */
export function apuracao(J, dia, turno) {
  const deste = J.eventos.filter(x => x.dia === dia && x.quando === 'votacao'), peso1 = id => { const j = J.jogadores[id]; return j.papel === 'prefeito' && (j.revelado || j.publico) ? 2 : 1 }
  const corvo = J.eventos.find(x => x.dia === dia && x.tipo === 'corvo')?.alvo, voto = J.regras.voto
  const l = [], n = x => `${x} ${x === 1 ? 'voto' : 'votos'}`
  if (J.eventos.some(x => x.dia === dia && x.tipo === 'sombras')) l.push('As sombras cobriram a praça: ninguém sabe como foram os votos.')
  else if (voto === 'resultado') l.push('A mesa combinou não mostrar a contagem.')
  else if (voto === 'contagem') { const t = deste.find(x => x.tipo === 'contagem' && x.turno === turno)?.total ?? []; l.push(...(t.length ? t.map(([a, x]) => `${nome(a)}, ${n(x)}.`) : ['Ninguém recebeu votos.'])) }
  else {
    const grupos = new Map(), peso = l => l.reduce((s, x) => s + peso1(x), 0)
    for (const x of deste.filter(x => x.tipo === 'voto' && x.turno === turno)) grupos.set(x.alvo, [...(grupos.get(x.alvo) ?? []), x.de])
    l.push(...[...grupos].sort((a, c) => (a[0] === null) - (c[0] === null) || peso(c[1]) - peso(a[1])).map(([alvo, l]) => alvo === null ? `Sem voto: ${juntar(l.map(nome))}.` : `${nome(alvo)}, ${n(peso(l))}: ${juntar(l.map(x => nome(x) + (peso1(x) > 1 ? ' (vale 2)' : '')))}.`))
  }
  if (corvo !== undefined) l.push(`${voto === 'contagem' ? 'Na conta estão os dois votos do Corvo contra' : 'O Corvo somou dois votos contra'} ${nome(corvo)}.`)
  return h('div.votos.duplo', {}, l.map(t => p(t)))
}

/** Resultado da votação: [faixa, conteúdo]. */
export function sentenca(J) {
  const ev = J.eventos.filter(x => x.quando === 'votacao')
  const dia = ev.at(-1).dia, deste = ev.filter(x => x.dia === dia)
  const exec = deste.find(x => x.tipo === 'executado'), sem = deste.find(x => x.tipo === 'semExecucao')
  const turno = deste.some(x => x.tipo === 'segundoTurno') ? 2 : 1
  return [h('div.faixa', {}, p(sem?.primeiroDia ? 'Fim do primeiro dia' : 'A vila decidiu', 'it'), h('h1', {}, exec ? `${nome(exec.alvo)} vai à forca` : 'Ninguém vai à forca')), [
    h('div', { style: 'font-size:23px' }, sem && p(sem.primeiroDia ? 'Hoje a vila só conversou, como a mesa combinou.' : sem.empate ? 'A votação empatou.' : J.regras.maioria === 'mais' || turno === 2 ? 'Ninguém recebeu votos.' : 'Nenhum nome juntou metade dos vivos.'),
      noticias(J, x => x.dia === dia && x.quando === 'votacao' && !['voto', 'contagem', 'segundoTurno', 'executado', 'semExecucao'].includes(x.tipo))),
    !sem?.primeiroDia && apuracao(J, dia, turno)]]
}
/** Fim da partida: [gravura, conteúdo]. */
export function desfecho(j) {
  const titulo = { vila: 'A vila venceu', lobos: 'Os lobos venceram', casal: 'O casal venceu', zumbi: 'Os Zumbis venceram', bandido: 'Os Bandidos venceram', seita: 'A Seita venceu', empate: 'Ninguém venceu' }[j.vencedor] ?? `O ${PAPEIS[j.vencedor].nome} venceu`
  const crônica = []
  for (let d = 1; d <= j.dia; d++) {
    const l = []
    for (const x of j.eventos.filter(x => x.dia === d)) { const t = cronica(x, nome, nomes); if (t) l.push(t) }
    if (l.length) crônica.push(h('h2', { style: 'font-size:26px;margin-top:8px' }, `${ordinal(d, 'a')} noite e dia`), l.map(t => p(t)))
  }
  return [j.vencedor === 'vila' || j.vencedor === 'empate' ? img('vila', 'Xilogravura da vila', 'vila') : carta({ lobos: 'lobo', casal: 'cupido' }[j.vencedor] ?? j.vencedor), [
    h('h1.grito', {}, titulo), j.vencedores.length > 0 && p(`${j.vencedores.length > 1 ? 'Vencem' : 'Vence'} ${juntar(j.vencedores.map(nome))}.`),
    h('div.lista', {}, j.jogadores.map(x => h('div.linha', {}, h(x.vivo ? 'span' : 'span.morto', {}, x.nome), h('small', {}, PAPEIS[x.papelInicial].nome + (x.papel !== x.papelInicial ? `, depois ${PAPEIS[x.papel].nome}` : ''))))),
    h('h2', { style: 'margin-top:12px' }, 'O que ninguém viu'), crônica]]
}

// ---------- som ----------
let audio
export function sino(volume = .5) {
  if (!casa.som()) return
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

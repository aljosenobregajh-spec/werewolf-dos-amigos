// Todos os textos ligados às ações e aos acontecimentos.
import { PAPEIS } from './motor.js'

const AURAS = { boa: 'boa', ma: 'má', desconhecida: 'desconhecida' }
const P = id => PAPEIS[id].nome
const t = (pergunta, verbo, extra) => ({ pergunta, verbo, ...extra })

export const ACOES = {
  ver: t('Quem você quer desvendar?', 'Olhar'),
  renunciar: t('', 'Virar Lobisomem', { nota: 'Ou deixe de ver papéis para sempre e passe a votar no ataque:' }),
  comparar: t('Quais duas pessoas você compara?', 'Comparar'),
  farejar: t('Quem você fareja?', 'Farejar', { nota: 'Vale para a pessoa e os dois vizinhos vivos, na ordem em que os nomes entraram na mesa.' }),
  espiar: t('Espiar a alcateia?', 'Espiar', { nota: 'Você verá dois nomes, e um deles é lobo. Uma vez em cada quatro, os lobos descobrem você.', pular: 'Ficar na cama' }),
  procurar: t('Quem pode ser a Vidente?', 'Perguntar sobre'),
  proteger: t('Quem você protege esta noite?', 'Proteger'),
  armar: t('Em que casa fica a armadilha?', 'Armar para', { nota: 'Só funciona da próxima noite em diante. Mudar de casa recomeça a espera.', pular: 'Deixar como está' }),
  pocao: t('Quem recebe a poção de proteção?', 'Dar a poção a', { pular: 'Guardar a poção' }),
  veneno: t('Quem bebe o veneno?', 'Envenenar', { pular: 'Guardar o veneno' }),
  executar: t('Executar quem está preso?', 'Executar', { nota: 'Só pode ser feito uma vez na partida.', pular: 'Deixar viver' }),
  prender: t('Quem fica preso na próxima noite?', 'Prender', { nota: 'O preso não age e não pode ser atacado.', pular: 'Não prender ninguém' }),
  visitar: t('Quem você visita esta noite?', 'Visitar', { pular: 'Ficar em casa' }),
  marcarVoto: t('Quem começa a votação com dois votos?', 'Marcar', { pular: 'Não marcar ninguém' }),
  mirar: t('Em quem você mira?', 'Mirar em', { nota: 'O disparo é feito de dia, durante a conversa.', pular: 'Deixar como está' }),
  reviver: t('Quem volta à vida?', 'Reviver', { pular: 'Ainda não' }),
  casar: t('Quem forma o casal?', 'Unir', { nota: 'Escolha duas pessoas. Você pode ser uma delas.', pular: 'Não unir ninguém' }),
  modelo: t('Quem é o seu modelo?', 'Escolher', { nota: 'Se essa pessoa morrer, você vira Lobisomem.', pular: 'Não ter modelo' }),
  caminho: t('Vila ou alcateia?', 'Viver como', { pular: 'Ficar com a vila' }),
  roubar: t('Trocar a sua carta?', 'Virar', { nota: 'Estas duas cartas sobraram.', pular: 'Continuar Ladrão' }),
  atacar: t('Quem a alcateia ataca?', 'Atacar', { pular: 'Não escolher ninguém' }),
  atacar2: t('E a segunda vítima?', 'Atacar também', { nota: 'O Filhote morreu, e a alcateia quer vingança.', pular: 'Não escolher ninguém' }),
  disfarcar: t('Quem vai parecer lobo?', 'Enfeitiçar', { nota: 'Vale para quem investigar na próxima noite.' }),
  assombrar: t('Quem terá um pesadelo?', 'Assombrar', { nota: 'A pessoa não age na próxima noite.', pular: 'Guardar o pesadelo' }),
  escurecer: t('Escurecer a próxima votação?', 'Escurecer', { nota: 'O voto dos lobos valerá dois, e ninguém verá quem votou em quem. Uma vez por partida.' }),
  enfurecer: t('Enfurecer a alcateia esta noite?', 'Enfurecer', { nota: 'O ataque ignora proteções e mata quem protegia o alvo. Uma vez por partida.' }),
  salvarForca: t('Quem você salvaria da forca amanhã?', 'Salvar', { nota: 'O poder só é gasto se a pessoa for condenada.', pular: 'Não salvar ninguém' }),
  trair: t('Matar um dos lobos?', 'Matar', { nota: 'Ele não saberá que foi você.', pular: 'Ainda não' }),
  matar: t('Quem você mata esta noite?', 'Matar', { pular: 'Não matar ninguém' }),
  encharcar: t('Quem você encharca de óleo?', 'Encharcar', { nota: 'Escolha até duas pessoas.', pular: 'Não encharcar ninguém' }),
  incendiar: t('Pôr fogo?', 'Pôr fogo em todos os encharcados', { nota: 'Ou, em vez disso:' }),
  corromper: t('Quem você corrompe?', 'Corromper', { pular: 'Não corromper ninguém' }),
  devorar: t('Quem você devora?', 'Devorar', { nota: 'Cada pessoa gasta uma fome. Guardar fome permite devorar mais gente depois.', pular: 'Guardar a fome' }),
  plantar: t('Com quem fica a bomba?', 'Esconder com', { nota: 'Explode na próxima noite e atinge também os dois vizinhos vivos.' }),
  recrutar: t('Quem você recruta?', 'Recrutar', { nota: 'Só alguém da vila aceita.' }),
  assaltar: t('Quem os Bandidos matam?', 'Matar', { pular: 'Não escolher ninguém' }),
  morder: t('Quem a horda morde?', 'Morder', { pular: 'Não escolher ninguém' }),
  converter: t('Quem você converte?', 'Converter', { nota: 'Só alguém da vila aceita.' }),
  encantar: t('Quem você encanta?', 'Encantar', { nota: 'Escolha até duas pessoas.' }),
  marcar: t('Quem você deixa marcado?', 'Marcar', { nota: 'Vale para quando você morrer.', pular: 'Não marcar ninguém' }),
  revelar: t('', 'Revelar a todos que sou o Prefeito'),
  atirar: t('Em quem você atira?', 'Atirar em', { nota: 'O tiro é anunciado a todos.' }),
  aguaBenta: t('Em quem você joga a água benta?', 'Jogar em', { nota: 'Se não for lobo, quem morre é você. É anunciado a todos.' }),
  flechar: t('Disparar a flecha?', 'Disparar em', { nota: 'Se for alguém da vila, quem morre é você. É anunciado a todos.' }),
}

/** Aviso secreto, para quem o recebeu. `v` é a visão dessa pessoa. */
export function recado(x, v, N) {
  const eu = v.eu
  switch (x.tipo) {
    case 'visao': return x.de === eu ? null : `${N(x.de)} viu que ${N(x.alvo)} é ${P(x.papel)}.`
    case 'ataqueFalhou': return `O ataque a ${N(x.alvo)} falhou.`
    case 'pocaoUsada': return `Sua poção salvou ${N(x.alvo)}.`
    case 'virouLobo': return x.de === eu ? 'Você agora é Lobisomem e caça com a alcateia.' : `${N(x.de)} agora é da alcateia.`
    case 'virou': return x.de === eu ? `Você agora é ${P(x.papel)}. ${PAPEIS[x.papel].texto}` : `${N(x.de)} agora é ${P(x.papel)}, como você.`
    case 'espiadaVista': return `${N(x.de)} foi vista espiando a alcateia: é a Menina.`
    case 'golpe': return x.golpes < 2 ? 'Você recebeu um golpe. O próximo será fatal.' : null
    case 'brigou': return `Você brigou com ${N(x.alvo)}: é ${P(x.papel)}.`
    case 'disparou': return `Sua armadilha disparou na casa de ${N(x.alvo)}.`
    case 'ferido': return 'Você foi atacado e está ferido. Morre ao anoitecer.'
    case 'mordido': return 'Você foi mordido. Na próxima noite vira Zumbi.'
    case 'recrutou': return x.deu ? null : `${N(x.alvo)} não aceitou ser Bandido.`
    case 'converteu': return x.deu ? null : `${N(x.alvo)} não pode ser da Seita.`
    case 'convertido': return `Você foi convertido à Seita de ${N(x.de)}.`
    case 'naoReviveu': return `${N(x.alvo)} não era da vila e não voltou. Seu poder acabou.`
    case 'casal': return `O Cupido uniu você a ${N(x.alvo)}.`
    case 'encantados': return `Você está sob o encanto da flauta. Encantados: ${N(x.alvos)}.`
    case 'lobosDoentes': return 'A presa estava doente: a alcateia não ataca na próxima noite.'
    case 'vinganca': return 'O Filhote morreu: na próxima noite a alcateia ataca duas pessoas.'
  }
  return null
}

const MORTE = {
  noite: 'foi achado sem vida ao amanhecer.', cacador: 'morreu junto, levado pelo Caçador.', loboJunior: 'morreu junto, levado pelo Lobo Júnior.',
  tiro: 'caiu com o tiro.', voto: 'foi à forca.', agua: 'morreu com a água benta.', flecha: 'morreu com a flecha.', casal: 'morreu de amor.',
  bode: 'pagou pelo empate.', ferida: 'não resistiu aos ferimentos.', corrompido: 'morreu corrompido.', seita: 'morreu com o Líder da Seita.',
}
const TIME = { vila: 'Era da vila.', lobos: 'Era do time dos lobos.', solo: 'Jogava sozinho.' }
// sem revelar o personagem, a causa não pode entregá-lo
const DISCRETA = { cacador: 'morreu junto.', loboJunior: 'morreu junto.', seita: 'morreu junto.' }
/** Notícia que todos ouvem: [texto, destaque]. */
export function publico(x, nome) {
  const a = x.alvo != null ? nome(x.alvo) : '', de = x.de != null ? nome(x.de) : ''
  switch (x.tipo) {
    case 'morte': return [`${a} ${(!x.papel && DISCRETA[x.causa]) || MORTE[x.causa]}`, x.papel ? `Era ${P(x.papel)}.` : TIME[x.time]]
    case 'segundoTurno': return ['Empate. A vila vota de novo, só entre os empatados.']
    case 'sorteio': return [`Empate. A sorte apontou ${a}.`]
    case 'ninguemMorreu': return ['Ninguém morreu esta noite.']
    case 'reviveu': return [`${a} voltou à vida.`]
    case 'tiro': return [`${de} é Pistoleiro e atirou em ${a}.`]
    case 'agua': return [`${de} é Padre e jogou água benta em ${a}.`]
    case 'flecha': return [`${de} é Atirador e disparou em ${a}.`]
    case 'prefeito': return [`${de} é Prefeito. O voto dele agora vale dois.`]
    case 'contou': return [`Antes de morrer, ${de} contou um segredo:`, `${a} é ${P(x.papel)}.`]
    case 'semPoder': return ['A vila matou o Ancião: todos os poderes da vila acabaram.']
    case 'corvo': return [`O Corvo pousou na casa de ${a}: começa a votação com dois votos contra.`]
    case 'corrompido': return [`${a} amanheceu corrompido: hoje não fala, não vota e morre ao anoitecer.`]
    case 'urso': return ['O urso rosnou: há um lobo ao lado do Domador.']
    case 'sombras': return ['Sombras cobrem a praça. Hoje ninguém verá quem votou em quem.']
    case 'forcaFalhou': return [`A corda arrebentou. ${a} escapou da forca.`]
    case 'principe': return [`${a} mostrou a coroa e foi solto.`, 'É o Príncipe.']
    case 'perdoado': return [`${a} foi perdoado, mas nunca mais vota.`, 'É o Idiota da Vila.']
  }
  return null
}

const POR = {
  lobos: 'pelos lobos', assassino: 'pelo Assassino', veneno: 'pelo veneno da Bruxa', canibal: 'pelo Canibal', bandido: 'pelos Bandidos', bomba: 'pela bomba',
  branco: 'pelo Lobo Branco', fogo: 'pelo Incendiário', prisao: 'pelo Carcereiro', armadilha: 'pela armadilha', furia: 'pela fúria dos lobos ao proteger alguém', visita: 'numa visita perigosa',
}
/** Linha do tempo revelada no fim. */
export function cronica(x, nome, N) {
  const a = x.alvo != null ? nome(x.alvo) : '', de = x.de != null ? nome(x.de) : ''
  switch (x.tipo) {
    case 'segredo': return {
      proteger: `${de} protegeu ${a}.`, imune: `Os lobos atacaram ${a}, que é imune.`, salvo: `${a} foi atacado e salvo por ${de}.`, morte: `${a} foi morto ${POR[x.causa]}.`,
      preso: `${a} foi atacado, mas estava a salvo na prisão.`, fora: `${a} foi atacado, mas não estava em casa.`, escudo: `${de} recebeu o golpe destinado a ${a}.`,
      briga: `${de} enfrentou quem atacava ${a}.`, armadilha: `A armadilha de ${de} protegeu ${a}.`, anciao: `${a} resistiu ao ataque dos lobos.`, durao: `${a} foi ferido, mas aguentou.`,
      roubou: `${de} trocou de carta e virou ${x.papel && P(x.papel)}.`, casou: x.alvos && `${de} uniu ${N(x.alvos)}.`,
    }[x.acao]
    case 'visao': return `${de} viu que ${a} ${x.papel ? `parece ${P(x.papel)}` : `tem aura ${AURAS[x.aura]}`}.`
    case 'comparou': return `${de} descobriu que ${N(x.alvos)} são de times ${x.mesmo ? 'iguais' : 'diferentes'}.`
    case 'farejou': return `${de} farejou ${N(x.alvos)}: ${x.achou ? 'havia lobo' : 'nenhum lobo'}.`
    case 'procurou': return `${de} perguntou se ${a} era a Vidente: ${x.achou ? 'era' : 'não era'}.`
    case 'espiou': return `${de} espiou a alcateia.`
    case 'pocaoUsada': return `A poção da Bruxa salvou ${a}.`
    case 'virouLobo': return `${de} passou a caçar com os lobos.`
    case 'virou': return `${de} virou ${P(x.papel)}.`
    case 'mordido': return `${N(x.para)} foi mordido.`
    case 'converteu': return x.deu ? `${N(x.para)} converteu ${a} à Seita.` : null
    case 'executado': return `A vila enforcou ${a}.`
    case 'semExecucao': return 'A vila não enforcou ninguém.'
    case 'morte': return ['noite', 'voto'].includes(x.causa) ? null : `${a} ${MORTE[x.causa]}`
    case 'sorteio': case 'reviveu': case 'tiro': case 'agua': case 'flecha': case 'corrompido': case 'forcaFalhou': case 'principe': case 'perdoado': case 'contou': case 'semPoder': return publico(x, nome).join(' ')
  }
  return null
}

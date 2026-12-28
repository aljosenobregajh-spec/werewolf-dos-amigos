// Todos os personagens. `ameaca`: enquanto viver, a vila não vence. `matilha`: caça com os lobos.
// `humano`: joga pelos lobos, mas não conta como lobo. `imune`: o ataque dos lobos não o mata.
const p = (nome, time, aura, pontos, texto, extra) => ({ nome, time, aura, pontos, texto, ...extra })
const V = 'vila', L = 'lobos', S = 'solo', B = 'boa', M = 'ma', D = 'desconhecida'
const lobo = { matilha: true, ataca: true, ameaca: true }, solo = { ameaca: true, imune: true }

export const PAPEIS = {
  aldeao: p('Aldeão', V, B, 1, 'Sem poder: conversa e vota.'),
  vidente: p('Vidente', V, B, 7, 'A cada noite descobre o papel de uma pessoa.'),
  videnteAura: p('Vidente de Aura', V, B, 3, 'A cada noite descobre se a aura de alguém é boa, má ou desconhecida.'),
  aprendiz: p('Aprendiz de Vidente', V, B, 4, 'Vira Vidente quando a Vidente morrer.'),
  detetive: p('Detetive', V, B, 4, 'A cada noite escolhe duas pessoas e descobre se são do mesmo time.'),
  raposa: p('Raposa', V, B, 4, 'À noite fareja alguém e os dois vizinhos vivos. Se não houver lobo ali, perde o faro para sempre.'),
  menina: p('Menina', V, B, 4, 'Pode espiar a alcateia: vê dois nomes, e um deles é lobo. Uma vez em cada quatro, os lobos descobrem quem espiou.'),
  domador: p('Domador de Ursos', V, B, 4, 'De manhã o urso rosna para todos ouvirem, se um dos dois vizinhos vivos dele for lobo.'),
  medico: p('Médico', V, B, 4, 'A cada noite protege uma pessoa. Não pode ser ele mesmo nem a da noite anterior.'),
  defensor: p('Defensor', V, B, 4, 'A cada noite protege uma pessoa, ou a si mesmo. Não repete a da noite anterior.'),
  guardaCostas: p('Guarda-costas', V, B, 4, 'Recebe os ataques no lugar de quem protege. Também resiste em casa. Aguenta o primeiro golpe e morre no segundo.'),
  valentao: p('Valentão', V, B, 4, 'Protege alguém. No primeiro ataque a ele ou ao protegido, ninguém morre, e ele e o atacante veem o papel um do outro.'),
  cacadorFeras: p('Caçador de Feras', V, D, 5, 'Arma uma armadilha na casa de alguém. Da noite seguinte em diante ela protege a pessoa e mata um lobo que atacar ali.'),
  bruxa: p('Bruxa', V, D, 4, 'Tem uma poção que protege (só é gasta se a pessoa for atacada) e um veneno, proibido na primeira noite.'),
  carcereiro: p('Carcereiro', V, D, 5, 'À noite escolhe quem ficará preso na noite seguinte: o preso não age nem é atacado. Pode executar um preso, uma vez.'),
  damaVermelha: p('Dama Vermelha', V, B, 3, 'À noite pode visitar alguém e escapa de ataques em casa. Morre se visitar um lobo, um assassino ou quem for morto.'),
  corvo: p('Corvo', V, B, 3, 'À noite marca alguém, que começa a votação seguinte com dois votos contra.'),
  pistoleiro: p('Pistoleiro', V, D, 5, 'Tem duas balas, no máximo uma por dia. O primeiro tiro revela quem ele é.'),
  atirador: p('Atirador', V, D, 4, 'À noite mira em alguém; de dia pode disparar. Se o alvo for da vila, quem morre é o Atirador. Tem duas flechas.'),
  padre: p('Padre', V, B, 3, 'De dia, uma vez, joga água benta em alguém. Se for lobo, ele morre. Se não for, morre o Padre.'),
  cacador: p('Caçador', V, B, 3, 'Marca alguém. Se o Caçador morrer, o marcado morre junto.'),
  bocaGrande: p('Boca Grande', V, B, 2, 'Marca alguém. Quando a Boca Grande morrer, todos ficam sabendo o papel do marcado.'),
  prefeito: p('Prefeito', V, B, 2, 'De dia pode se revelar; daí em diante o voto dele vale dois.'),
  medium: p('Médium', V, D, 4, 'Ouve os mortos à noite e pode reviver uma pessoa da vila, uma vez.'),
  cupido: p('Cupido', V, B, 1, 'Na primeira noite une um casal. Se um morrer, o outro morre junto. Um casal de times diferentes vence se restarem só os dois.'),
  macom: p('Maçom', V, B, 2, 'Os Maçons sabem quem são os outros Maçons. Ponha pelo menos dois na mesa.'),
  principe: p('Príncipe', V, B, 3, 'Não morre na forca: mostra a coroa e é solto.'),
  idiota: p('Idiota da Vila', V, B, 2, 'Se for condenado, a vila o perdoa, uma vez. Ele vive, mas nunca mais vota.'),
  anciao: p('Ancião', V, B, 2, 'Resiste ao primeiro ataque dos lobos. Se for morto pela própria vila, todos os poderes dela acabam.'),
  durao: p('Durão', V, B, 2, 'Se for atacado à noite, aguenta até o fim do dia seguinte.'),
  doente: p('Doente', V, B, 3, 'Se os lobos o matarem, passam mal e não atacam na noite seguinte.'),
  bode: p('Bode Expiatório', V, B, -1, 'Se a votação empatar, quem morre é ele.'),
  licano: p('Licano', V, M, -1, 'É da vila, mas parece Lobisomem para quem investiga.'),
  amaldicoado: p('Amaldiçoado', V, B, -3, 'É da vila até os lobos o atacarem. Aí, em vez de morrer, vira Lobisomem.'),
  crianca: p('Criança Selvagem', V, B, -1, 'Na primeira noite escolhe um modelo. Se ele morrer, a Criança vira Lobisomem.'),
  caoLobo: p('Cão-Lobo', V, D, -2, 'Na primeira noite pode escolher viver como Lobisomem. Se não, segue na vila.'),
  ladrao: p('Ladrão', V, D, 0, 'Na primeira noite vê duas cartas que sobraram e pode trocar a dele por uma.'),
  lobo: p('Lobisomem', L, M, -6, 'À noite vota com a alcateia em quem atacar.', lobo),
  loboAlfa: p('Lobo Alfa', L, D, -7, 'Lobo cujo voto noturno vale dois.', lobo),
  loboVidente: p('Lobo Vidente', L, M, -8, 'A cada noite descobre um papel, mas não vota no ataque. Pode abrir mão disso e virar Lobisomem (automático se for o último lobo).', { ...lobo, ataca: false }),
  loboJunior: p('Lobo Júnior', L, M, -7, 'Ataca com a alcateia e marca alguém. Se ele morrer, o marcado morre junto.', lobo),
  filhote: p('Filhote', L, M, -7, 'Ataca com a alcateia. Se ele morrer, os lobos atacam duas pessoas na noite seguinte.', lobo),
  loboXama: p('Lobo Xamã', L, M, -7, 'Ataca com a alcateia e enfeitiça alguém, que parecerá Lobisomem para quem investigar na noite seguinte.', lobo),
  loboPesadelo: p('Lobo Pesadelo', L, M, -8, 'Ataca com a alcateia. Duas vezes por partida, impede alguém de agir na noite seguinte.', lobo),
  loboSombras: p('Lobo das Sombras', L, M, -7, 'Ataca com a alcateia. Uma vez, escurece a próxima votação: o voto dos lobos vale dois e ninguém vê quem votou em quem.', lobo),
  loboBerserk: p('Lobo Berserk', L, M, -8, 'Uma vez, enfurece a alcateia: o ataque daquela noite ignora proteções e mata quem protegia o alvo.', lobo),
  loboGuardiao: p('Lobo Guardião', L, M, -7, 'Ataca com a alcateia. À noite escolhe quem salvar da forca no dia seguinte. Só consegue uma vez.', lobo),
  feiticeira: p('Feiticeira', L, D, -3, 'Joga pelos lobos sem conhecê-los nem contar como lobo. A cada noite pergunta se alguém é a Vidente.', { humano: true }),
  lacaio: p('Lacaio', L, B, -4, 'Humano que joga pelos lobos. Sabe quem eles são, mas eles não o conhecem. Não conta como lobo.', { humano: true }),
  bobo: p('Bobo', S, D, -2, 'Vence sozinho se for executado na votação.'),
  recompensas: p('Caçador de Recompensas', S, D, -3, 'Recebe um alvo da vila e vence se ele for executado na votação. Se o alvo morrer de outro jeito, vira Lacaio dos lobos.'),
  assassino: p('Assassino em Série', S, D, -6, 'Mata uma pessoa por noite e é imune aos lobos.', solo),
  incendiario: p('Incendiário', S, D, -6, 'À noite encharca até duas pessoas de óleo ou põe fogo em todas as encharcadas. O fogo ignora proteções. É imune aos lobos.', solo),
  corruptor: p('Corruptor', S, D, -6, 'A cada noite corrompe alguém, que no dia seguinte não fala, não vota, não usa poder e morre ao anoitecer. É imune aos lobos.', solo),
  canibal: p('Canibal', S, D, -6, 'Ganha uma fome por noite, até cinco. Pode devorar de uma vez tantas pessoas quanta fome tiver. É imune aos lobos.', solo),
  bomba: p('Homem-Bomba', S, D, -6, 'Esconde uma bomba com alguém. Na noite seguinte ela atinge a pessoa e os dois vizinhos vivos. É imune aos lobos.', solo),
  loboBranco: p('Lobo Branco', S, M, -8, 'Caça com os lobos e parece Lobisomem até para eles, mas quer vencer sozinho. Nas noites pares pode matar um deles.', { matilha: true, ataca: true, ameaca: true }),
  bandido: p('Bandido', S, D, -6, 'À noite recruta alguém da vila como Bandido. Quando são dois ou mais, matam uma pessoa por noite.', { ameaca: true }),
  zumbi: p('Zumbi', S, D, -6, 'A horda morde uma pessoa por noite. A mordida vira Zumbi na noite seguinte.', { ameaca: true }),
  seita: p('Líder da Seita', S, D, -5, 'A cada noite converte alguém da vila, até cinco. Se o Líder morrer, os convertidos morrem juntos.', { ameaca: true }),
  flautista: p('Flautista', S, D, -5, 'A cada noite encanta até duas pessoas. Os encantados sabem quem são os outros.', { ameaca: true }),
}

/** Os 14 da primeira versão: usados no protótipo contra bots. */
export const BASICOS = ['aldeao', 'vidente', 'videnteAura', 'medico', 'bruxa', 'cacador', 'prefeito', 'medium', 'pistoleiro', 'lobo', 'loboAlfa', 'loboVidente', 'bobo', 'assassino']

export const OBJETIVO = {
  vila: 'Vence quando não restar lobo nem outra ameaça.',
  lobos: 'Vence quando os lobos forem metade dos vivos ou mais, sem outra ameaça viva.',
}
const RESTO = 'Vence se restar só ele, ou ele e mais uma pessoa.'
export const OBJETIVO_SOLO = {
  assassino: RESTO, incendiario: RESTO, corruptor: RESTO, canibal: RESTO, bomba: RESTO, loboBranco: RESTO,
  bandido: 'Vencem quando os Bandidos forem metade dos vivos ou mais, sem outra ameaça viva.',
  zumbi: 'Vencem quando todos os vivos forem Zumbis.',
  seita: 'Vence quando todos os vivos forem da Seita.',
  flautista: 'Vence quando todos os outros vivos estiverem encantados.',
}
export const objetivo = id => OBJETIVO_SOLO[id] ?? OBJETIVO[PAPEIS[id].time] ?? ''
export const ehLobo = id => PAPEIS[id]?.time === 'lobos' && !PAPEIS[id].humano
export const ehMatilha = id => !!PAPEIS[id]?.matilha
export const ehAmeaca = id => !!PAPEIS[id]?.ameaca

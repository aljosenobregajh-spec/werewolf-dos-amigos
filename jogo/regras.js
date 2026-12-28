// Regras da casa: o que a mesa combina antes de começar. O motor lê `e.regras`; a tela mostra estes textos.
const S = (padrao, titulo, sim, nao) => ({ padrao, titulo, opcoes: [[true, 'Sim', sim], [false, 'Não', nao]] })
export const REGRAS = {
  revelar: { grupo: 'Mortes', padrao: 'papel', titulo: 'Quando alguém morre, a mesa descobre', opcoes: [
    ['papel', 'O personagem', 'A vila aprende muito a cada morte. É o jeito mais comum.'],
    ['time', 'Só o time', 'Diz se era da vila, dos lobos ou se jogava sozinho.'],
    ['nada', 'Nada', 'Mais difícil para a vila. Tudo aparece só no fim.']] },
  voto: { grupo: 'Votação', padrao: 'nomes', titulo: 'No fim da votação, a mesa vê', opcoes: [
    ['nomes', 'Quem votou em quem', 'Cada um responde pelo próprio voto.'],
    ['contagem', 'Só a contagem', 'Aparece quantos votos cada um levou, sem dizer de quem.'],
    ['resultado', 'Só o resultado', 'Nem a contagem aparece: só quem foi à forca.']] },
  maioria: { grupo: 'Votação', padrao: 'metade', titulo: 'Para condenar, é preciso', opcoes: [
    ['metade', 'Metade dos vivos', 'Votos espalhados não condenam ninguém.'],
    ['mais', 'Ser o mais votado', 'Basta ter mais votos que os outros.']] },
  empate: { grupo: 'Votação', padrao: 'ninguem', titulo: 'Se empatar', opcoes: [
    ['ninguem', 'Ninguém morre', 'A noite cai sem forca.'],
    ['segundo', 'Segundo turno', 'Vota-se de novo só entre os empatados. Vai quem tiver mais votos; outro empate salva todos.'],
    ['sorteio', 'Sorteio', 'A sorte escolhe um dos empatados.']] },
  branco: { grupo: 'Votação', ...S(true, 'Pode deixar de votar', 'Existe o botão de não votar em ninguém.', 'Todo mundo precisa escolher um nome.') },
  noiteCalma: { grupo: 'Primeiro dia', ...S(false, 'Primeira noite sem ataques', 'Quem investiga já começa, mas ninguém ataca.', 'Os lobos já atacam na primeira noite.') },
  semForca: { grupo: 'Primeiro dia', ...S(false, 'Primeiro dia sem forca', 'No primeiro dia a vila só conversa.', 'Já se vota no primeiro dia.') },
  mesaSecreta: { grupo: 'Personagens', ...S(false, 'Esconder quais personagens estão na mesa', 'Durante a partida, a lista mostra todos os personagens do jogo. Só quem montou a mesa sabe.', 'Todos podem conferir quais personagens foram sorteados.') },
  medicoASi: { grupo: 'Personagens', ...S(false, 'Médico pode proteger a si mesmo', 'Vale a cada duas noites, como com qualquer pessoa.', 'Ele só protege os outros.') },
}
export const REGRAS_PADRAO = Object.fromEntries(Object.entries(REGRAS).map(([k, r]) => [k, r.padrao]))
/** Completa e confere: valor desconhecido volta ao padrão. */
export const comRegras = (r = {}) => Object.fromEntries(Object.entries(REGRAS).map(([k, d]) => [k, d.opcoes.some(o => o[0] === r?.[k]) ? r[k] : d.padrao]))
/** Combinações que mudam o jogo de um jeito que a mesa talvez não espere. */
export function avisosDasRegras(r, papeis, n) {
  const tem = x => papeis.includes(x), l = []
  if (tem('bode') && r.empate !== 'ninguem') l.push('Com o Bode Expiatório vivo, o empate mata o Bode, sem segundo turno nem sorteio.')
  if (tem('medium') && r.revelar === 'nada') l.push('O Médium não saberá quem era da vila. Se chamar a pessoa errada, perde o poder.')
  if (tem('loboSombras') && r.voto !== 'nomes') l.push('Com o voto anônimo, o Lobo das Sombras só dobra o voto dos lobos.')
  if (n > 0 && n <= 4 && r.semForca) l.push('Com tão pouca gente, os dois primeiros momentos passam sem mortes.')
  if (!r.branco && r.maioria === 'mais') l.push('Alguém vai à forca quase todo dia.')
  return l
}

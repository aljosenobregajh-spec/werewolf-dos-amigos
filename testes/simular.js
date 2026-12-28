// Partidas só de bots, para achar erros e medir equilíbrio. Uso: npm run simular [partidas] [nivel] [mesa inicial] [mesa final]
import { criarPartida, mesaPadrao, mesaSurpresa, aplicarEm, somaPontos } from '../jogo/motor.js'
import { NIVEIS, botsNoite, botsConversam, botsVotam } from '../jogo/bots.js'

export function jogarSozinho(papeis, semente, nivel = NIVEIS.medio, verNaHora = false, regras) {
  const e = criarPartida({ nomes: papeis.map((_, i) => `B${i}`), papeis, semente, verNaHora, regras })
  let passos = 0
  while (e.fase !== 'fim') {
    if (++passos > 300) throw new Error(`Partida ${semente} não termina`)
    if (e.fase === 'noite') botsNoite(e, [], nivel)
    else if (e.fase === 'discussao') { botsConversam(e, [], nivel, 0); if (e.fase === 'discussao') botsConversam(e, [], nivel, 1) }
    else { botsVotam(e, [], nivel, 0); botsVotam(e, [], nivel, 1) }
    if (e.fase !== 'fim') aplicarEm(e, { tipo: 'avancar' })
  }
  return e
}

if (process.argv[1]?.endsWith('simular.js')) {
  const N = +(process.argv[2] ?? 600), nivel = NIVEIS[process.argv[3] ?? 'medio']
  const de = +(process.argv[4] ?? 3), ate = +(process.argv[5] ?? 20)
  for (let n = de; n <= ate; n++) {
    const c = { vila: 0, lobos: 0, bobo: 0, assassino: 0, empate: 0 }, mesa = i => process.argv[6] === 'surpresa' ? mesaSurpresa(n, i) : mesaPadrao(n); let dias = 0
    for (let i = 0; i < N; i++) { const e = jogarSozinho(mesa(i), i * 7919 + n, nivel); c[e.vencedor] = (c[e.vencedor] ?? 0) + 1; dias += e.dia }
    console.log(`mesa ${String(n).padStart(2)} soma`, String(somaPontos(mesaPadrao(n))).padStart(5), '|', Object.entries(c).map(([k, x]) => `${k} ${Math.round(100 * x / N)}%`.padEnd(14)).join(''), '|', (dias / N).toFixed(1))
  }
}

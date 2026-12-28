// Atualiza a lista do que o aplicativo guarda para jogar sem internet. Uso: npm run app (depois de mudar qualquer coisa em jogo/)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const raiz = new URL('../jogo/', import.meta.url)
const FORA = ['sw.js', 'solo.html', 'solo.js', 'bots.js'] // o protótipo com bots não vai no aplicativo
export function lista() {
  const l = readdirSync(raiz, { recursive: true, withFileTypes: true }).filter(x => x.isFile()).map(x => `${x.parentPath}/${x.name}`.replace(raiz.pathname, '').replace(/^\/+/, '')).filter(x => !FORA.includes(x) && !x.endsWith('.txt')).sort()
  const h = createHash('sha256')
  for (const x of l) h.update(x).update(readFileSync(new URL(x, raiz)))
  return { versao: h.digest('hex').slice(0, 12), arquivos: l.map(x => x === 'index.html' ? './' : x) }
}
export function gerar(texto) {
  const { versao, arquivos } = lista()
  return texto.replace(/const VERSAO = .*/, `const VERSAO = '${versao}'`).replace(/const ARQUIVOS = .*/, `const ARQUIVOS = ${JSON.stringify(arquivos)}`)
}
if (process.argv[1]?.endsWith('aplicativo.mjs')) { const f = new URL('sw.js', raiz); writeFileSync(f, gerar(readFileSync(f, 'utf8'))); console.log('Aplicativo na versão', lista().versao) }

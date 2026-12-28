import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gerar, lista } from '../design/aplicativo.mjs'
test('o aplicativo guarda a versão atual de tudo (se falhar: npm run app)', () => {
  const s = readFileSync(new URL('../jogo/sw.js', import.meta.url), 'utf8'); assert.equal(s, gerar(s)); assert.ok(lista().arquivos.length > 70)
})
test('nada do jogo vem de fora do aparelho', () => {
  for (const x of lista().arquivos) if (/html|css|js$|\/$/.test(x)) assert.doesNotMatch(readFileSync(new URL('../jogo/' + (x === './' ? 'index.html' : x), import.meta.url), 'utf8'), /(src|href)="https?:|url\(https?:|from 'https?:/, x)
})

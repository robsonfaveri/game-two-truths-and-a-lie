import test from 'node:test'
import assert from 'node:assert/strict'
import { lobby } from './public/views/lobby.js'
import { round, podium } from './public/views/match.js'
import { loadAssets } from './src/assets.js'

test('cada módulo importado pela interface é servido como JavaScript', () => {
  const assets = loadAssets()
  const pending = new Set(['/app.js'])
  for (const path of pending) {
    const [source, type] = assets.get(path) ?? []
    assert.equal(type, 'text/javascript', path)
    for (const [, file] of source.matchAll(/from ['"](.+?)['"]/g)) {
      pending.add(new URL(file, 'http://localhost' + path).pathname)
    }
  }
  assert.equal(assets.has('/game.js'), false)
})

const players = ['Ana <A>', 'Beto'].map((name, id) => ({
  name, id, ready: true, hits: 1, fooled: 0, misses: 0, score: 1
}))
const state = { players, round: 1, author: 0, options: ['A', 'B', 'C'], count: 0 }

test('telão sem cadastro, leitura bloqueada e voto único na interface', () => {
  const screen = lobby(state, undefined, { screenMode: true, code: 'ABC' })
  assert.doesNotMatch(screen, /<form|data-do="start"/)
  assert.match(screen, /Ana &lt;A&gt;/)
  const enabled = data => (round({ ...state, phase: 'vote', ...data })
    .match(/<button class="choice [^>]+>/g) ?? []).filter(tag => !tag.includes('disabled')).length
  assert.equal(enabled({ me: 1, phase: 'reading' }), 0)
  assert.equal(enabled({}), 0)
  assert.equal(enabled({ me: 0 }), 0)
  assert.equal(enabled({ me: 1 }), 3)
  assert.equal(enabled({ me: 1, choice: 0 }), 0)
})

test('pódio mantém empates, categorias zeradas e salas antigas', () => {
  const html = podium({ players, phase: 'end' })
  assert.match(html, /Ana &lt;A&gt; • Beto/)
  assert.equal(html.match(/Sem vencedor/g).length, 2)
  assert.match(podium({ players: players.map(p => ({ ...p, misses: undefined })) }), /antes do registro/)
})

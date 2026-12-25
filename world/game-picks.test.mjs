import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { gamePick } from './game-picks.js'

const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
test('game picks match the corresponding catalog entries without confusing similar names', () => {
  const get = (id) => gamePick(catalog.byKey.get('item-' + id))
  assert.equal(get('d879a56fa16b46b4').title, 'Pond Link')
  assert.equal(get('6fb3f3648316874e').title, 'Spanworks')
  assert.equal(get('49d6cce4f984dff1'), get('997cbc06a6074f8e'))
  assert.equal(get('e0d11f581f48a945'), null)
  assert.equal(get('b3b6cec7c7b34b03'), null)
  assert.equal(gamePick({ cat: 'entertainment', sub: 'games', name: '连连看同人' }), null)
  assert.equal(gamePick({ cat: 'history', sub: 'games', name: '人类' }), null)
})

test('curated games use dedicated HTTPS pages and identify the connection and source', () => {
  const matches = catalog.all.filter(gamePick)
  const games = new Set(matches.map(gamePick))
  assert.equal(matches.length, 28)
  assert.equal(games.size, 14)
  assert.equal(new Set([...games].map((p) => p.url)).size, games.size)
  for (const { title, reason, url, source } of games) {
    const target = new URL(url)
    assert.equal(target.protocol, 'https:')
    assert.equal(target.username + target.password + target.port, '')
    assert.notEqual(target.hostname, 'github.com')
    assert.equal(source, 'https://github.com/momozi1996/awesome-gpt-6.3-astra-games/blob/main/games.yaml')
    assert.ok(title && reason.length >= 16)
  }
})

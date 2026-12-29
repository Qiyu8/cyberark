import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clues, hit, initialTiles, restore, solved } from './adventure.js'
import { readFileSync, existsSync } from 'node:fs'
import { createCatalog } from './districts.js'

test('All three clues resolve to local paintings in the same hall', () => {
  const { byKey } = createCatalog(
    JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
  )
  const works = clues.map((c) => {
    assert.ok(existsSync(new URL('./plates/' + c.plate, import.meta.url)))
    return [...byKey.values()].find((e) => e.name === c.title && e.subName.startsWith('世界名画'))
  })
  assert.equal(works[0].court.part, 1)
  for (const work of works) assert.equal(work.court, works[0].court)
})
test('Detail checks distinguish the hands, vanishing point and moon', () => {
  const points = [
    [42, 81],
    [51, 44],
    [89, 13],
  ]
  clues.forEach((c, i) => points.forEach(([x, y], j) => assert.equal(hit(c, x, y), i === j)))
})
test('Restore keeps puzzle progress and rejects corrupt boards or premature completion', () => {
  const tiles = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  assert.ok(solved(restore({ step: 3, tiles }).tiles))
  assert.equal(restore({ step: 3, tiles, active: true }).active, false)
  assert.equal(restore({ step: -1 }).step, 0)
  assert.deepEqual(restore({ step: 2, tiles }).tiles, initialTiles)
  assert.deepEqual(restore({ step: 3, tiles: Array(9).fill(1) }).tiles, initialTiles)
  const partial = [0, 1, 2, 3, 4, 5, 6, 8, 7]
  assert.deepEqual(restore({ step: 3, tiles: partial }).tiles, partial)
})

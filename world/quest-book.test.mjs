import { test } from 'node:test'
import assert from 'node:assert/strict'
import { expedition } from './quest-book.js'
import { ringAt } from './star-lock.js'

test('The restoration commission saves partial alignment and consumes exactly one star core', () => {
  const q = expedition()
  assert.equal(q.advance('trace'), false)
  assert.equal(q.advance('accept'), true)
  assert.equal(q.advance('trace'), true)
  assert.equal(q.advance('unlock'), false)
  assert.equal(q.turn(0), false)
  const restored = expedition(JSON.parse(JSON.stringify(q.snapshot())))
  assert.deepEqual(restored.lock().rings, [1, 0, 0])
  for (const i of [1, 1, 1, 2]) assert.equal(restored.turn(i), false)
  assert.equal(restored.turn(2), true)
  assert.deepEqual(restored.bag(), { chart: 1, star: 1 })
  assert.equal(restored.advance('deliver'), true)
  const done = expedition(restored.snapshot())
  assert.equal(done.stage(), 'done')
  assert.equal(done.advance('deliver'), false)
  assert.equal(done.turn(1), false)
  assert.deepEqual(done.bag(), { chart: 1, badge: 1 })
  assert.equal(done.lock().opened, true)
})
test('Taps target each projected ring, excluding the center gem and outer shell', () => {
  const project = (x, y) => ({ x: 400 + x * 200, y: 300 - (y - 1.88) * 200 })
  for (const [x, i] of [
    [548, 0],
    [503, 1],
    [458, 2],
    [400, -1],
    [600, -1],
  ])
    assert.equal(ringAt({ x: 0, z: 0 }, project, x, 300), i)
})
import { routes } from './hall-quests.js'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { buildStoryNpc } from './story-npc.js'

test('The three commissions use distinct, reachable exhibits and preserve the original dial save', () => {
  const catalog = createCatalog(
    JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
  )
  const halls = new Set()
  const old = expedition()
  old.advance('accept')
  old.advance('trace')
  old.turn(0)
  const { quests, rings } = old.snapshot()
  const m = expedition({ quests, rings })
  for (const q of routes) {
    const matches = [...catalog.byKey.values()].filter(q.match)
    assert.equal(matches.length, 1, q.id)
    const c = matches[0].court
    halls.add(c)
    const npc = buildStoryNpc(c, q)
    npc.update(1, { x: c.x, z: c.z - 15 })
    npc.dispose()
    assert.ok(m.engine.fire(q.id, 'accept'))
    assert.ok(m.engine.fire(q.id, 'find'))
    m.puzzles[q.id] = { example: q.id }
  }
  assert.equal(halls.size, 3)
  const saved = expedition(JSON.parse(JSON.stringify(m.snapshot())))
  for (const q of routes) {
    assert.equal(saved.puzzles[q.id].example, q.id)
    assert.ok(saved.engine.fire(q.id, 'solve'))
    assert.ok(saved.engine.fire(q.id, 'claim'))
    assert.ok(!saved.engine.fire(q.id, 'claim'))
    assert.equal(saved.bag()[q.id + 'Badge'], 1)
    assert.equal(saved.bag()[q.id + 'Prize'], undefined)
  }
  assert.equal(saved.stage(), 'align')
  assert.deepEqual(saved.lock().rings, [1, 0, 0])
})

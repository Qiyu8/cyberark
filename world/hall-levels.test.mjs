import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog, inGallery } from './districts.js'
import { floorPlan, floorHit, spiral, standHeight } from './hall-levels.js'

const { regions } = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
const courts = Object.values(regions).flatMap((r) => r.courts)
const example = (id) => courts.find((c) => floorPlan(c).id === id)

test('entry, docent and every display footprint stay level; stair columns block travel', () => {
  for (const c of courts) {
    const plan = floorPlan(c)
    assert.equal(Math.abs(plan.level(0, -15.15)), 0)
    assert.equal(Math.abs(plan.level(1.62, -14.35)), 0)
    for (const { x, z } of plan.columns) assert.equal(inGallery(c, x, z), false)
    for (const e of c.items) {
      const y = standHeight(e)
      assert.ok(Number.isFinite(y))
      for (const u of [-0.92, 0.92])
        for (const v of [-0.92, 0.92]) assert.ok(Math.abs(plan.at(e.x + u, e.z + v) - y) < 0.001, e.key)
    }
  }
})

test('the book circuit climbs, returns to the door and has no seam across either axis', () => {
  const heights = Array.from({ length: 720 }, (_, i) =>
    spiral(12 * Math.sin((i * Math.PI) / 360), -12 * Math.cos((i * Math.PI) / 360)),
  )
  assert.ok(Math.max(...heights) > 3.5)
  assert.equal(heights[0], 0)
  assert.equal(heights.at(-1), 0)
  heights.forEach((y, i) => assert.ok(Math.abs(y - heights[(i + 1) % 720]) < 0.2))
})

test('walkable terraces go up two levels and descend two levels; rays stop on the nearest stair', () => {
  const c = example('art'),
    d = example('history')
  assert.equal(floorPlan(c).level(0, 13), 3.6)
  assert.equal(floorPlan(d).level(0, 0), -3.6)
  const first = floorHit(c, { origin: { x: c.x, y: 0.9, z: c.z }, direction: { x: 0, y: 0, z: 1 } })
  assert.ok(Math.abs(first.z - c.z - 5.5) < 0.002)
  for (const id of ['book', 'science', 'art', 'history']) {
    const room = example(id)
    const p = floorHit(room, { origin: { x: room.x, y: 7, z: room.z }, direction: { x: 0, y: -1, z: 0 } })
    assert.deepEqual(p, { x: room.x, z: room.z })
  }
})

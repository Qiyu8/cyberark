import test from 'node:test'
import assert from 'node:assert/strict'
import { canyonGeometry, fishGeometry, swimSchool } from './reef-render.js'
import { reefFloor } from './dive.js'

test('the reef stays below the swimming lane across shallow water and the trench', () => {
  const g = canyonGeometry(reefFloor)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    assert.ok(p.getY(i) < 0)
    if (Math.abs(p.getZ(i)) < 0.5) assert.ok(p.getY(i) < reefFloor(p.getX(i)) + 0.3)
  }
  g.dispose()
})

test('six species have valid indexed body, fins and colours', () => {
  for (let kind = 0; kind < 6; kind++) {
    const g = fishGeometry(kind)
    assert.ok(g.attributes.position.count > 1000)
    assert.equal(g.attributes.position.count, g.attributes.color.count)
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    g.dispose()
  }
})

test('fish separate and avoid the diver while staying between the seabed and surface', () => {
  const fish = [0, 0.2].map((base) => ({ kind: 0, base, phase: 0, depth: 4, respawn: 0, x: base, y: -4 }))
  const diver = { x: -0.72, y: -4 }
  for (let i = 0; i < 100; i++) swimSchool(fish, i / 60, 1 / 60, reefFloor, diver)
  assert.ok(Math.hypot(fish[1].x - fish[0].x, fish[1].y - fish[0].y) > 0.3)
  for (const f of fish) {
    assert.ok(f.y >= reefFloor(f.x) + 0.92 && f.y <= -0.6)
    assert.ok(Number.isFinite(f.heading))
  }
})

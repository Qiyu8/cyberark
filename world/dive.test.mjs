import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catchFish, consumeFish, openRelic, reefFloor, airCapacity, waterPassage } from './dive.js'

test('Catch inventory survives duplicate catches and food is spent only if needed', () => {
  const s = { species: [], food: 0, total: 0 }
  assert.equal(consumeFish(s, 50), 50)
  catchFish(s, 0)
  catchFish(s, 0)
  assert.deepEqual(s, { species: ['小丑鱼'], food: 2, total: 2 })
  assert.equal(consumeFish(s, 100), 100)
  assert.equal(s.food, 2)
  assert.equal(consumeFish(s, 30), 70)
  assert.equal(consumeFish(s, 90), 100)
  assert.equal(s.food, 0)
})
test('The trench treasure requires three species, proximity and can only be unlocked once', () => {
  const s = { species: [], food: 0, total: 0 }
  catchFish(s, 0)
  catchFish(s, 1)
  catchFish(s, 0)
  assert.equal(openRelic(s, 24, -18.8), false)
  catchFish(s, 2)
  assert.equal(openRelic(s, 24, -3), false)
  assert.ok(reefFloor(24) + 1 < -18.8)
  assert.ok(openRelic(s, 24, -18.8))
  assert.ok(s.relic)
  assert.equal(openRelic(s, 24, -18.8), false)
  for (let i = 0; i < 6; i++) catchFish(s, i)
  assert.equal(s.species.length, 6)
})
test('Surface to reef passage eases continuously to the free swimming position and camera', () => {
  let y = Infinity
  for (let i = 0; i <= 100; i++) {
    const frame = waterPassage(true, null, i / 100)
    assert.ok(frame.y <= y)
    assert.ok(frame.zoom >= 0.6 && frame.zoom <= 1)
    y = frame.y
  }
  const end = waterPassage(true, null, 1)
  assert.ok(Math.abs(end.y + 4.4) < 1e-8 && Math.abs(end.pitch) < 1e-8 && Math.abs(end.lift) < 1e-8)
  assert.equal(end.x, -2)
  assert.equal(end.zoom, 1)
  const diver = { x: 4, y: -0.62, dir: -1 }
  const start = waterPassage(false, diver, 0)
  assert.equal(start.x, diver.x)
  assert.equal(start.y, diver.y)
  assert.equal(start.zoom, 1)
  const up = waterPassage(false, diver, 1)
  assert.ok(up.x < diver.x && up.y > 0 && up.pitch > 0)
})
test('Air tanks add 20 percent per level to the original capacity independently of the relic', () => {
  assert.equal(airCapacity(false), 100)
  assert.equal(airCapacity(false, 1), 120)
  assert.equal(airCapacity(true, 2), 185)
  assert.equal(airCapacity(true, 3), 205)
  assert.equal(airCapacity(true, 12), 205)
})

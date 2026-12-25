import test from 'node:test'
import assert from 'node:assert/strict'
import { airspace, flightController, landingPoint } from './flight.js'

test('Flight envelope joins island, causeway and courts but excludes open water', () => {
  const area = { width: 180, end: 218 }
  for (const [x, z] of [
    [0, -26],
    [0, 16],
    [0, 35],
    [89, 210],
  ])
    assert.equal(airspace(area, x, z), true)
  for (const [x, z] of [
    [0, -30],
    [16, 32],
    [95, 210],
    [0, 224],
  ])
    assert.equal(airspace(area, x, z), false)
  assert.equal(airspace(null, 0, 70), false)
})
test('Landing corrects a blocked spot and falls back to the takeoff point', () => {
  const p = { x: 0, z: 0 },
    origin = { x: 1, z: 3 }
  assert.deepEqual(
    landingPoint(p, () => true, origin),
    p,
  )
  assert.deepEqual(
    landingPoint(p, (x, z) => z >= 1, origin),
    { x: 0, z: 1 },
  )
  assert.deepEqual(
    landingPoint(p, () => false, origin),
    origin,
  )
})
test('Ascent is capped and descent reaches a safe position before touchdown', () => {
  const controller = flightController(),
    p = { x: 0, z: 3 }
  const allowed = (x, z) => z >= 3
  const tick = (fly) => controller.step(p, { fly, x: 1 }, 0.05, allowed)
  for (let i = 0; i < 90; i++) tick(true)
  assert.equal(controller.height, 38)
  p.z = -24
  for (let i = 0; i < 120; i++) {
    tick(false)
    if (!allowed(p.x, p.z)) assert.ok(controller.height >= 16)
  }
  assert.equal(controller.height, 0)
  assert.ok(allowed(p.x, p.z))
})
test('Re-engaging flight cancels landing and island changes reset bank and height', () => {
  const f = flightController(),
    p = { x: 0, z: 0 }
  const step = (fly) => f.step(p, { fly, x: 1 }, 0.08, () => true)
  step(true)
  step(false)
  const h = f.height
  step(true)
  assert.ok(f.height > h && f.bank < 0)
  f.reset()
  assert.equal(f.height, 0)
  assert.equal(f.bank, 0)
})

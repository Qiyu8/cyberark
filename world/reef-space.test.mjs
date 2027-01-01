import test from 'node:test'
import assert from 'node:assert/strict'
import { blocked, clearShot, waypoint, reefFloor } from './reef-space.js'
import { openRelic } from './dive.js'
import { swimSchool } from './reef-render.js'

test('the archway is swimmable but pillars stop shots across depth', () => {
  assert.equal(blocked(16, -15, -4), false)
  const across = (x) => clearShot({ x, y: -15, z: -7 }, { x, y: -15, z: 0 })
  assert.equal(across(16), true)
  assert.equal(across(18.6), false)
})
test('the relic requires proximity on all three axes', () => {
  const state = { species: [0, 1, 2] }
  assert.equal(openRelic(state, 24, -18.8, -4), false)
  assert.equal(openRelic(state, 24, -18.8, 1), true)
})
test('directions turn with the diver and report spatial distance', () => {
  const p = { x: 0, y: -2, z: 0 }
  assert.equal(waypoint(p, 0, -5, 4, 0).text, '右转下潜 · 5 m')
  assert.equal(waypoint(p, 0, -5, 4, Math.PI / 2).text, '前方下潜 · 5 m')
})
test('a cross-current changes school depth coordinates', () => {
  function run(z) {
    const f = { kind: 0, phase: 0, base: 0, depth: 4, lane: -4, respawn: 0 }
    for (let i = 0; i < 60; i++)
      swimSchool([f], i / 60, 1 / 60, reefFloor, { x: 8, y: -8, z: 0 }, () => ({ x: 0, z }))
    return f.z
  }
  assert.ok(run(0.4) > run(-0.4))
})

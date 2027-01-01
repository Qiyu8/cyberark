import test from 'node:test'
import assert from 'node:assert/strict'
import { court, dock, ground, covered } from './sky-palace.js'
import { climate } from './sky-life.js'

test('walk from dock up four steps to star instrument without falling through the floor', () => {
  const y = (z) => ground(dock.x, z, [])
  assert.equal(y(dock.z), court.y)
  let last = y(dock.z)
  for (let z = dock.z; z > court.z + 1.21; z -= 0.1) {
    assert.ok(Math.abs(y(z) - last) < 0.21)
    last = y(z)
  }
  assert.equal(last, court.y + 0.8)
  assert.equal(y(court.z), null)
  assert.equal(ground(court.x + 4, court.z, []), null)
  assert.equal(y(court.z + 16), null)
  assert.ok(covered(court.x, court.z))
  assert.ok(!covered(dock.x, dock.z))
})
test('beacon terraces and open sea have separate landing rules', () => {
  const sites = [{ xyz: [0, 19, 5] }]
  assert.equal(ground(0, 5, sites), 15.09)
  assert.equal(ground(4.2, 5, sites), null)
  assert.equal(ground(0, 50, sites), null)
})
test('daylight cycles independently of rain', () => {
  assert.equal(climate(0).noon, 1)
  assert.equal(climate(150).night, 1)
  assert.equal(climate(300).night, 0)
  assert.equal(climate(113 / 4).rain, 1)
  assert.equal(climate(0).rain, 0)
})

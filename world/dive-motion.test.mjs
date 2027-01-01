import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from '../vendor/three.module.min.js'
import { createDiveMotion } from './dive-motion.js'

function dive(floor = () => -10, blocked) {
  const camera = new PerspectiveCamera(52, 1.7, 0.1, 80)
  const p = { x: -2, y: -4.4, z: 0, dir: 1 }
  const m = createDiveMotion(camera, p, floor, blocked)
  return { camera, p, m }
}

test('diver steers in three axes and follows a unit vector with bounded pitch', () => {
  const { m, p } = dive()
  m.step(0.5, 1, 0, 0, 4)
  assert.ok(p.x > -1 && p.y < -4.4)
  const x = p.x
  m.step(0.5, 0, 1, 0, 4)
  assert.ok(p.z > 1)
  m.turn(Math.PI * 100, -120)
  assert.ok(m.forward.y > 0 && m.forward.z > 0.85 && Math.abs(m.forward.length() - 1) < 1e-6)
  m.step(0.5, 1, 0, 0, 4)
  assert.ok(p.z > 3 && p.y > -4.4 && p.x - x < 0.6)
  m.turn(5000, 5000)
  assert.ok(m.pitch > -Math.PI / 2)
  m.reset()
  assert.equal(m.yaw, 0)
  assert.equal(m.step(0.1, 0, 0, 0, 4), 0)
})

test('inertia and water drift remain frame-rate independent; diagonals do not sprint', () => {
  function run(fps) {
    const { m, p } = dive()
    for (let i = 0; i < fps; i++) m.step(1 / fps, 1, 1, 0, 4)
    assert.ok(Math.hypot(p.x + 2, p.y + 4.4, p.z) < 4)
    const z = p.z
    for (let i = 0; i < fps; i++) m.step(1 / fps, 0, 0, 0, 4, { x: 0, z: -1.5 })
    assert.ok(p.z < z - 0.4)
    return p
  }
  const a = run(30),
    b = run(120)
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.03)
})

test('boost cannot tunnel through narrow pillars and the camera retracts before impact', () => {
  const blocked = (x, y, z, r) => Math.abs(x + 3) < r + 0.05
  const { m, p, camera } = dive(() => -10, blocked)
  m.follow(0)
  assert.ok(camera.position.x > -2.75)
  m.step(0.4, -1, 1, 0, 9.2)
  assert.ok(p.x >= -2.52 && p.z > 1)
  m.follow(0.1)
  assert.ok(camera.position.x > -2.75)
})

test('surface, seabed and all four boundaries constrain both ascent and descent', () => {
  const { p, m, camera } = dive()
  for (const sign of [-1, 1]) {
    m.reset()
    m.step(12, sign, sign, 0, 8)
    assert.equal(p.x, sign < 0 ? -13.6 : 28.8)
    assert.equal(p.z, sign < 0 ? -13 : 5)
    m.step(3, 0, 0, sign, 8)
    assert.equal(p.y, sign < 0 ? -9 : -0.44)
    camera.aspect = 0.48
    camera.updateProjectionMatrix()
    m.turn(0, sign * 500)
    m.follow(0)
    assert.ok(camera.position.y <= -0.24 && camera.position.y >= -9.76)
    const screen = new Vector3(p.x, p.y, p.z).project(camera)
    assert.ok(Math.abs(screen.x) < 0.6 && Math.abs(screen.y) < 0.6)
  }
})

test('camera rises above intervening reefs or retracts if headroom runs out', () => {
  const floor = (x) => (x < -4 ? -1.5 : -10)
  const { m, p, camera } = dive(floor)
  m.follow(0)
  assert.ok(camera.position.y > floor(camera.position.x))
  for (let i = 0; i <= 20; i++) {
    const v = camera.position.clone().lerp(p, i / 20)
    assert.ok(v.y > floor(v.x))
  }
})


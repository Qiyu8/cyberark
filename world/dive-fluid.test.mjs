import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import { createWaveField, createDiveFluid } from './dive-fluid.js'

test('a splash propagates to neighbours and dissipates without pumping water into the basin', () => {
  const f = createWaveField()
  f.disturb(0, 0, 0.5, 0.25, 0.9)
  assert.ok(f.current(0, 0).x > 0.2)
  f.advance(0.03125)
  assert.ok(f.height(0, 0) < 0)
  const initial = f.height(3, 0)
  for (let n = 1; n < 32; n++) f.advance(0.03125)
  assert.ok(Math.abs(f.height(3, 0)) > Math.abs(initial) + 0.00001)
  for (let n = 0; n < 32 * 30; n++) f.advance(0.03125)
  assert.ok(Math.abs(f.height(0, 0)) < 0.0001)
})
test('the gravity solver gives consistent results across display frame rates', () => {
  const a = createWaveField(),
    b = createWaveField()
  for (const f of [a, b]) f.disturb(-8, 1, 0, 1, 0.9)
  for (let n = 0; n < 64; n++) a.advance(1 / 64)
  for (let n = 0; n < 16; n++) b.advance(1 / 16)
  assert.deepEqual(a.pixels, b.pixels)
  assert.deepEqual(a.current(-7, 2), b.current(-7, 2))
})
test('the scene handles surfacing, descent, and disposal without leaking fluid objects', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const f = createDiveFluid(scene)
  f.update(0.04, 1, { x: 0, y: -1, z: -4 }, camera)
  f.update(0.04, 1.04, { x: 0, y: -0.5, z: -4 }, camera)
  const water = scene.getObjectByName('Wind waves and diver wake')
  const texture = water.material.uniforms.wake.value
  assert.ok(texture.image.data.some((v, i) => i % 4 === 3 && v > 0))
  let released = false
  texture.addEventListener('dispose', () => (released = true))
  f.dispose()
  assert.ok(released)
  assert.equal(scene.children.length, 0)
})

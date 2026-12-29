import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from '../vendor/three.module.min.js'
import { lockLocation, lockView, starLock } from './star-lock.js'
import { createCatalog, inGallery, pathTo } from './districts.js'

test('Only the first masterworks hall has a reachable star lock', () => {
  const { regions } = createCatalog(
    JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
  )
  const halls = Object.values(regions)
    .flatMap((r) => r.courts)
    .filter(lockLocation)
  assert.equal(halls.length, 1)
  const [c] = halls
  const { x, z } = lockLocation(c)
  assert.ok(c.items.every((e) => Math.hypot(e.x - x, e.z - z) > 3))
  const valid = (a, b) => inGallery(c, a, b) && Math.hypot(a - x, b - z) > 1.36
  assert.ok(pathTo({ x, z: z - 15.15 }, { x, z: z - 2.2 }, valid).length)
  assert.ok(pathTo({ x, z: z - 2.2 }, { x, z: z + 2.2 }, valid).length)
})

test('The compass and bezel fit above the controls in landscape and portrait views', () => {
  for (const [w, h] of [
    [1200, 720],
    [370, 820],
    [720, 380],
  ]) {
    const camera = new T.PerspectiveCamera(w < h ? 66 : 52, w / h, 0.08, 1400)
    lockView(camera, { x: 0, z: 0 }, h)
    camera.updateMatrixWorld()
    for (const side of [-1, 1]) {
      const edge = new T.Vector3(side * 1.06, 1.88 + side * 1.06, -0.24).project(camera)
      assert.ok(Math.abs(edge.x) < 1 && Math.abs(edge.y) < 1)
      assert.ok((h * (1 - edge.y)) / 2 < h - 185)
    }
  }
})

test('All three rings turn through compass positions, open and release', () => {
  const state = { rings: [0, 0, 0], opened: false }
  const lock = starLock({ x: 0, z: 0 }, state)
  state.rings = [1, 2, 3]
  for (let i = 0; i < 60; i++) lock.update(i / 60, 1 / 60, state)
  const frames = state.rings.map((_, i) => lock.group.getObjectByName('Astrolabe ' + i))
  frames.forEach((f, i) => {
    const v = new T.Vector3(0, 1, 0).applyQuaternion(f.children[0].quaternion)
    assert.ok(
      v.distanceTo([new T.Vector3(1, 0, 0), new T.Vector3(0, -1, 0), new T.Vector3(-1, 0, 0)][i]) < 0.001,
    )
  })
  state.opened = true
  for (let i = 0; i < 80; i++) lock.update(i / 60, 1 / 60, state)
  assert.ok(frames.every((f) => Math.abs(f.rotation.y) > 1))
  lock.dispose()
  assert.equal(lock.group.children.length, 0)
})

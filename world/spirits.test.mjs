import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import { spirits } from './spirit-data.js'
import { encounters, beatWindow, captureCursor } from './spirits.js'
import { buildSpirit } from './spirit-models.js'
import { islands } from './atlas.js'
test('All species available on foot, including a starter in reach of every spawn', () => {
  const found = new Set()
  for (const { id } of islands) {
    const wild = encounters(id)
    assert.equal(wild.length, 5)
    assert.equal(wild[0].d.rarity, 1)
    assert.ok(Math.hypot(wild[0].x, 13.35 - wild[0].z) < 2.96)
    for (const { d, x, z } of wild) {
      found.add(d.id)
      assert.ok(Math.hypot(x, z + 4) < 14.35 || Math.hypot(x, z - 8) < 7.12 || Math.hypot(x, z - 14) < 6.04)
    }
  }
  assert.equal(found.size, 21)
})
test('Capture timing is playable at every rarity and becomes forgiving after misses', () => {
  for (const tier of [1, 2, 3]) {
    assert.ok(beatWindow(tier, 0) > 0)
    assert.ok(beatWindow(tier, 0, true) > beatWindow(tier, 0))
    assert.equal(beatWindow(tier, 8), 0.5)
    assert.equal(captureCursor((2780 - 180 * tier) / 4, tier), 0.5)
  }
})
test('Every base and evolved model is animated, batched into a small number of meshes and removable', () => {
  const scene = new T.Scene()
  for (const d of spirits)
    for (const evolved of [false, true]) {
      const pet = buildSpirit(d, evolved)
      scene.add(pet.group)
      pet.update(5)
      const box = new T.Box3().setFromObject(pet.group)
      assert.ok(box.max.y > 1 && box.max.y < 2.2, d.name)
      let n = 0
      pet.group.traverse((m) => {
        if (m.isMesh) n++
      })
      assert.ok(n >= 2 && n <= 5)
      pet.dispose()
      assert.equal(scene.children.length, 0)
    }
})

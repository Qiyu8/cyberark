import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import { campusHeight, courtPlane, coastline } from './terraces.js'
import { groundHeight, buildLandscape } from './landtown.js'
import { climates } from './island-climates.js'
import { SIZE, SHORE } from './districts.js'
const region = { width: SIZE * 11, end: SHORE + SIZE * 10 }
test('Adjacent exhibition courts agree with player and picking heights along every edge', () => {
  for (let x = -5 * SIZE; x <= 5 * SIZE; x += SIZE)
    for (let z = SHORE + SIZE / 2; z < region.end; z += SIZE) {
      const plane = courtPlane({ x, z })
      for (const u of [-18, 0, 6, 18])
        for (const v of [-18, -12, 0, 18]) {
          const p = new T.Vector3(x + u, 0, z + v).applyMatrix4(plane)
          assert.ok(Math.abs(p.y - campusHeight(region, p.x, p.z)) < 1e-8)
        }
    }
  for (let i = -2; i <= 2; i++) assert.equal(campusHeight(region, i, SHORE), 0)
})
test('All five islands preserve the main path and release landscape resources on departure', () => {
  const scene = new T.Scene()
  for (const model of Object.keys(climates)) {
    for (let z = 0; z <= 18; z += 0.5) assert.equal(groundHeight(model, 0, z), 0)
    assert.ok(groundHeight(model, 5.9, 9) > 0.05)
    const town = buildLandscape(scene, model)
    const coast = coastline(region, climates[model])
    scene.add(coast)
    for (const child of [coast, ...town.group.children]) {
      child.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(child.geometry.boundingSphere.radius))
    }
    town.dispose()
    coast.dispose()
    assert.equal(scene.children.length, 0)
  }
})

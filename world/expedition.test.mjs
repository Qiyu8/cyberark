import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog, onCampus, pathTo } from './districts.js'
import { campusHeight } from './terraces.js'
import { valleyHeight } from './town-valleys.js'
import { treasureRoute, bearing } from './expedition.js'

test('Treasure seals can be reached on foot on every island and sit on the terrain', () => {
  const { regions } = createCatalog(
    JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
  )
  const rewards = new Set()
  for (const region of Object.values(regions)) {
    for (const c of region.courts) {
      const { points, order, relic } = treasureRoute(c)
      rewards.add(relic)
      assert.equal(new Set(points.map((p) => p.name)).size, 4)
      assert.deepEqual([...order].sort(), [0, 1, 2, 3])
      assert.equal(order[3], 3)
      let prev = { x: c.x, z: c.z - 9.45 }
      for (const i of order) {
        const { pos } = points[i]
        assert.ok(
          Math.abs(pos.y - campusHeight(region, pos.x, pos.z) - valleyHeight(pos.x, pos.z, c.island)) < 0.001,
        )
        assert.ok(pathTo(prev, pos, (x, z) => onCampus(region, x, z)).length, c.address)
        prev = pos
      }
    }
  }
  assert.equal(rewards.size, 5)
})
test('Compass bearings match both camera directions', () => {
  assert.equal(bearing(1, 0, 0), Math.PI / 2)
  assert.ok(Math.abs(Math.sin(bearing(1, 0, Math.PI)) + 1) < 1e-6)
  assert.ok(Math.abs(Math.cos(bearing(0, 1, Math.PI)) - 1) < 1e-6)
})

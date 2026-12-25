import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog, onCampus, SIZE } from './districts.js'
import { riverX, valleyBlocked, valleyHeight } from './town-valleys.js'
import { inGallery, pathTo } from './districts.js'
import { islands } from './atlas.js'
const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
test('Consecutive gallery rooms have a clear route from the entrance to each display', () => {
  const checked = new Set()
  for (const { id } of islands)
    for (const g of catalog.regions[id].groups) {
      const rooms = [...new Set(g.items.map((e) => e.court))]
      rooms.forEach((c, i) => {
        assert.equal(c.part, i + 1)
        if (i) assert.equal(Math.hypot(rooms[i - 1].x - c.x, rooms[i - 1].z - c.z), SIZE)
        if (checked.has(c.items.length)) return
        checked.add(c.items.length)
        const allowed = (x, z) => inGallery(c, x, z)
        assert.ok(!allowed(c.x, c.z - 17))
        for (const e of c.items)
          assert.ok(pathTo({ x: c.x, z: c.z - 15.15 }, { x: e.x, z: e.z - 1.94 }, allowed).length, e.key)
      })
    }
})
test('Creeks block walking outside crossings, while every central bridge is continuous', () => {
  for (const region of Object.values(catalog.regions))
    for (const c of region.courts) {
      const x = riverX(c, c.z)
      assert.ok(valleyBlocked(riverX(c, c.z + 4), c.z + 4))
      for (let dx = -2; dx <= 2; dx += 0.25) {
        assert.ok(onCampus(region, x + dx, c.z))
        assert.ok(valleyHeight(x + dx, c.z) >= 0)
      }
    }
})

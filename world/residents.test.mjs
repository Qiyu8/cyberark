import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog, onCampus } from './districts.js'
import { islands } from './atlas.js'
import { createResidents } from './residents.js'
import { valleyHeight, valleyBlocked } from './town-valleys.js'

const { regions } = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)

test('Each street has three distinct residents with recommendations from the local list', () => {
  for (const { id, model } of islands)
    for (const c of regions[id].grid.values()) {
      const set = createResidents(c, model)
      const { group, people } = set
      assert.equal(people.length, c.items.length ? 3 : 0)
      assert.equal(new Set(people.map((p) => p.name)).size, people.length)
      assert.equal(new Set(people.map((p) => p.item.key)).size, Math.min(3, c.items.length))
      for (const person of people) {
        assert.ok(person.role && person.name)
        assert.ok(c.items.includes(person.item))
        assert.ok(person.lines.every((s) => typeof s === 'string' && s.length > 0))
        const text = person.lines.join('')
        assert.ok(text.includes(person.item.name) && text.includes(c.group.subName))
        assert.doesNotMatch(text, /undefined|\[object Object\]/)
      }
      assert.ok(group.children.length <= 4)
      set.dispose()
      assert.equal(group.children.length, 0)
    }
})

test('Residents stay on the streets, including both bridge orientations, and stop for conversation', () => {
  for (const { id, model } of islands) {
    const region = regions[id]
    for (const c of region.courts.slice(0, 2)) {
      const set = createResidents(c, model)
      const [host] = set.people
      const viewer = { x: c.x, z: c.z - 9.45 }
      const initial = host.position.clone()
      assert.ok(Math.hypot(viewer.x - initial.x, viewer.z - initial.z) < 2.85)
      for (let i = 0; i <= 12; i++) set.update(i * 0.1, viewer, valleyHeight)
      assert.ok(initial.distanceTo(host.position) < 1e-6)
      let crossed = false,
        moved = false
      for (let i = 0; i <= 160; i++) {
        set.update(1.3 + i * 0.25, null, valleyHeight)
        for (const person of set.people) {
          const { x, y, z } = person.position
          assert.ok(onCampus(region, x, z))
          assert.equal(valleyBlocked(x, z), false)
          assert.ok(Math.abs(y - valleyHeight(x, z) - 0.03) < 1e-6)
          if (y > 0.28) crossed = true
        }
        if (initial.distanceTo(host.position) > 1) moved = true
      }
      assert.ok(crossed && moved)
      set.dispose()
    }
  }
})

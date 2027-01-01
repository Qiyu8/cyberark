import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catchFish, reefFloor } from './dive.js'
import { nearestUnseen, marineLife, populateReef, drawBottom } from './reef-life.js'
import { fishGeometry, swimSchool } from './reef-render.js'
import { clearShot, blocked } from './reef-space.js'

test('all 50 ranking entries have finite models and a reachable habitat', () => {
  const ranking = JSON.parse(
    readFileSync(
      new URL('../data/entities/science/biology/most-expensive-marine-lifeTop50.json', import.meta.url),
      'utf8',
    ),
  )
  assert.deepEqual(
    marineLife.map((a) => a.name),
    ranking.map((a) => a.name),
  )
  const residents = populateReef(6)
  const fish = residents.filter((f) => f.depth)
  assert.equal(fish.length, 47)
  for (const f of residents) {
    if (f.depth) {
      const g = fishGeometry(f.kind, f.profile)
      for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
      g.dispose()
    } else {
      let parts = 0
      drawBottom(
        (_, ...values) => {
          parts++
          assert.ok(values.every(Number.isFinite))
        },
        f,
        1,
      )
      assert.ok(parts > 10)
    }
  }
  const seen = new Set()
  for (let i = 0; i < 300; i++) {
    swimSchool(fish, i / 20, 0.05, reefFloor, { x: -2, y: -4, z: 0 })
    for (const f of residents) {
      const above = { ...f, y: Math.min(-0.5, f.y + 1.7) }
      if (!blocked(f.x, f.y, f.z) && !blocked(above.x, above.y, above.z) && clearShot(above, f))
        seen.add(f.profile.name)
    }
  }
  assert.deepEqual(
    marineLife.filter((a) => !seen.has(a.name)),
    [],
  )
})

test('original saves can complete the ranked journal without repeating first-catch or milestone bonuses', () => {
  const s = { species: ['小丑鱼'], total: 1, food: 1 }
  for (let i = 0; i < 50; i++) {
    const { fresh, bonus, count } = catchFish(s, i + 6)
    assert.ok(fresh)
    assert.equal(count, i + 1)
    assert.equal(bonus, (i < 5 ? 5 : i < 15 ? 3 : 1) + (i === 49 ? 30 : i % 10 === 9 ? 8 : 0))
    assert.equal(catchFish(s, i + 6).bonus, 0)
  }
  assert.equal(s.species.length, 51)
  assert.equal(s.food, 101)
})

test('continuous tracking chooses the closest uncollected resident in 3D until the journal is complete', () => {
  const ranked = populateReef(6)
  const p = { x: -2, y: -4.4, z: 0 }
  const species = ['小丑鱼']
  for (let i = 0; i < 50; i++) {
    const f = nearestUnseen(ranked, species, p)
    assert.ok(f && !species.includes(f.profile.name))
    const d = (a) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z)
    assert.ok(ranked.every((a) => species.includes(a.profile.name) || d(a) >= d(f)))
    species.push(f.profile.name)
    Object.assign(p, { x: f.x, y: f.y, z: f.z })
  }
  assert.equal(nearestUnseen(ranked, species, p), null)
})

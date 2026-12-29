import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readSpiritState, spiritProgress, spirits, spiritById } from './spirit-data.js'
import { sanctuaries } from './sanctuaries.js'
import { gyms } from './arena-rules.js'

test('old saves unlock no partners and all five islands have compatible abilities', () => {
  const s = readSpiritState()
  assert.deepEqual(s, { owned: {}, active: null, secrets: [], badges: [] })
  for (const gym of gyms) {
    const local = spirits.filter((d) => d.world === gym.id)
    assert.equal(local.length, 3)
    for (const def of local) assert.equal(def.ability, sanctuaries[gym.id].ability)
  }
  assert.equal(new Set(spirits.flatMap((d) => [d.name, d.form])).size, 42)
})
test('first capture follows, awards stack, evolution and selected skills survive reload', () => {
  const s = readSpiritState()
  let saved
  const api = spiritProgress(s, () => {
    saved = JSON.stringify(s)
  })
  const id = 'athens-1'
  assert.equal(api.follow(id), false)
  assert.ok(api.catch(id))
  assert.ok(!api.catch(id))
  assert.ok(api.catch('giza-2'))
  assert.equal(s.active, id)
  assert.equal(api.xp(id, 45), 45)
  assert.equal(api.level(id), 2)
  assert.ok(!api.evolve(id))
  s.secrets.push('athens')
  s.badges.push('athens')
  api.xp(id, 60)
  assert.equal(api.level(id), 4)
  assert.ok(api.evolve(id))
  assert.ok(!api.evolve(id))
  s.owned[id].skill = 'nova'
  api.follow('giza-2')
  const restored = readSpiritState(JSON.parse(saved))
  assert.deepEqual(restored, s)
  assert.equal(api.name(id), spiritById(id).form)
  assert.equal(api.xp(id, 9999), 465)
  assert.equal(api.level(id), 20)
})
test('bad values cannot unlock extra forms, inflate collection counts or award experience', () => {
  const s = readSpiritState({
    owned: { x: {}, 'rome-1': { xp: -1, evolved: true } },
    active: 'x',
    badges: ['rome', 'rome', 'invalid'],
    secrets: null,
  })
  assert.deepEqual(s, {
    owned: { 'rome-1': { xp: 0, evolved: false } },
    active: 'rome-1',
    badges: ['rome'],
    secrets: [],
  })
  const api = spiritProgress(s, () => assert.fail('invalid input should not save'))
  assert.ok(!api.catch('invalid'))
  assert.equal(api.xp('rome-1', NaN), 0)
  assert.equal(api.xp('x', 45), 0)
})

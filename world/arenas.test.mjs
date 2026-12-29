import { test } from 'node:test'
import assert from 'node:assert/strict'
import { duel, gyms, moves, intent, resolve, settle } from './arena-rules.js'
import { spirits, readSpiritState, spiritProgress } from './spirit-data.js'
test('all five gyms award distinct badges once and have winning strategies at recommended levels', () => {
  const badges = []
  for (const [i, path] of ['02002', '0211222', '000203', '0013113', '10312103'].entries()) {
    const g = gyms[i]
    const b = duel(g, spirits[0], g.level, g.level >= 3, false, g.level >= 3 ? 'nova' : 'heal')
    for (const key of path) assert.ok(resolve(b, Number(key)))
    assert.equal(b.result, 'win')
    assert.equal(settle(b, badges).xp, 60)
    assert.equal(settle(b, badges), null)
    assert.equal(resolve(b, 0), null)
    assert.deepEqual(settle({ ...b, paid: false }, badges), { badge: false, xp: 24 })
  }
  assert.deepEqual(
    badges,
    gyms.map((g) => g.id),
  )
})
test('guard blocks physical attacks, special attacks pierce shields, illegal moves do not advance', () => {
  const b = duel(gyms[0], spirits[0], 1, false)
  assert.equal(moves(b)[2].disabled, true)
  assert.equal(resolve(b, 2), null)
  assert.equal(resolve(b, 3), null)
  assert.equal(b.turn, 1)
  assert.equal(resolve(b, 1).taken, 0)
  assert.equal(b.energy, 3)
  assert.equal(intent(b).type, '盾')
  assert.equal(resolve(b, 2).hit, 30)
  assert.equal(b.energy, 2)
  assert.equal(resolve(b, 1).taken, 0)
  assert.equal(b.energy, 4)
  const mirror = duel(gyms[2], spirits[0], 1, false)
  assert.equal(resolve(mirror, 0).taken, 10)
  const erosion = duel(gyms[1], spirits[0], 1, false)
  assert.equal(resolve(erosion, 1).taken, 3)
})
test('two training victories evolve a captured companion and unlock the fourth skill without a badge', () => {
  const state = readSpiritState()
  const progress = spiritProgress(state, () => {})
  const ally = spirits[0]
  progress.catch(ally.id)
  for (let i = 0; i < 2; i++) {
    assert.equal(progress.evolve(ally.id), false)
    const b = duel(gyms[0], ally, progress.level(ally.id), false, true, 'nova')
    assert.equal(b.slot, 'heal')
    while (!b.result) resolve(b, 0)
    const award = settle(b, state.badges)
    assert.equal(award.xp, 30)
    progress.xp(ally.id, award.xp)
  }
  assert.equal(state.badges.length, 0)
  assert.equal(progress.evolve(ally.id), true)
  assert.equal(progress.name(ally.id), ally.form)
  const battle = duel(gyms[0], ally, 3, true, false, 'nova')
  assert.equal(moves(battle)[3].cost, 4)
  assert.equal(moves(battle)[3].disabled, true)
})
test('passive play expires on round thirty and cannot collect a badge', () => {
  const b = duel(gyms[0], spirits[0], 1, false)
  while (!b.result) resolve(b, 1)
  assert.equal(b.turn, 30)
  assert.equal(b.result, 'loss')
  assert.equal(settle(b, []).badge, false)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { sanctuaries, newChamber, releaseSeals, stepInto } from './sanctuaries.js'
import { skyAt } from './sanctuary-world.js'
import { spirits } from './spirit-data.js'
function solve(id, ability) {
  const queue = [newChamber(id)],
    seen = new Set()
  for (let i = 0; i < queue.length; i++) {
    const run = queue[i]
    if (ability) releaseSeals(id, run)
    const key = [run.at, run.taken.sort().join(','), run.opened.sort().join(',')].join('-')
    if (seen.has(key)) continue
    seen.add(key)
    for (const d of [1, -1, 7, -7]) {
      const next = structuredClone(run),
        result = stepInto(id, next, next.at + d)
      if (result === 'finish') return next
      if (['walk', 'gem'].includes(result)) queue.push(next)
    }
  }
  return null
}
for (const [id, s] of Object.entries(sanctuaries)) {
  test(id + ' sanctuary requires the local power and both fragments, and has a reachable chest', () => {
    assert.ok(spirits.some((x) => x.world === id && x.ability === s.ability))
    const solved = solve(id, true)
    assert.equal(solved?.taken.length, 2)
    assert.equal(solve(id, false), null)
    assert.equal(stepInto(id, solved, solved.at + 1), 'wall')
    assert.equal(stepInto(id, newChamber(id), -1), 'wall')
  })
}
test('climate interpolates at sunset and repeats after dawn; each gate has a weather window', () => {
  const all = new Set()
  for (const [id, s] of Object.entries(sanctuaries)) {
    assert.equal(skyAt(id, 12).night, 0)
    assert.equal(skyAt(id, 1).night, 1)
    assert.equal(skyAt(id, 23.5).hour, 23.5)
    assert.deepEqual(skyAt(id, 5), skyAt(id, 29))
    assert.ok(skyAt(id, 18).night > 0 && skyAt(id, 18).night < 1)
    assert.equal(skyAt(id, s.hour).weather, skyAt(id, s.hour + 2).weather)
    for (let h = 0; h < 24; h++) all.add(skyAt(id, h).weather)
  }
  assert.equal(all.size, 5)
})
import { currentPath, glidePath } from './sanctuaries.js'
test('Tide reveals objectives and Wind advances up to three squares, without bypassing terrain or local seals', () => {
  for (const id of Object.keys(sanctuaries)) {
    const r = newChamber(id)
    let casts = 0
    for (let count = 0; count < 35 && !r.finished; count++) {
      const tide = currentPath(id, r)
      assert.ok(tide.length > 0)
      const jump = glidePath(id, r)
      assert.ok(jump.length <= 3)
      if (!jump.length) {
        assert.equal(stepInto(id, r, tide[0]), 'sealed')
        assert.ok(releaseSeals(id, r) > 0)
        casts++
      }
      for (const n of jump) assert.ok(['walk', 'gem', 'finish'].includes(stepInto(id, r, n)))
    }
    assert.ok(casts && r.finished && r.taken.length === 2)
  }
})

test('weather selection overrides cloud cover independently of time on all islands', () => {
  for (const id of Object.keys(sanctuaries)) {
    assert.equal(skyAt(id, 12, 'rain').overcast, 0.85)
    assert.equal(skyAt(id, 12, 'rain').night, 0)
    assert.equal(skyAt(id, 23, 'clear').overcast, 0)
    assert.equal(skyAt(id, 23, 'clear').night, 1)
    for (const weather of ['clear', 'petals', 'snow', 'rain', 'mist'])
      assert.equal(skyAt(id, 18, weather).weather, weather)
    for (const mode of ['auto', 'invalid', 'constructor'])
      assert.deepEqual(skyAt(id, 12, mode), skyAt(id, 12))
  }
})

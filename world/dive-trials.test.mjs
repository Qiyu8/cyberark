import { test } from 'node:test'
import assert from 'node:assert/strict'
import { logbook, trialEngine } from './dive-trials.js'
import { reefFloor } from './dive.js'

const at = ([x, y]) => ({ x, y })
const start = { x: -2, y: -4.4 }
test('Vacant or corrupted trial data cannot inject records or duplicate finds', () => {
  const clean = logbook(null)
  assert.deepEqual(logbook({ xp: -1, times: ['1', Infinity], finds: ['?'] }), clean)
  assert.deepEqual(logbook({ finds: ['鲸歌石', '鲸歌石'] }).finds, ['鲸歌石'])
})

test('Every course can be navigated at normal speed, saves its best time and resets dash', () => {
  const book = logbook()
  const engine = trialEngine(book, reefFloor)
  for (let course = 0; course < 3; course++) {
    engine.start('race', start, course)
    engine.step(50, { x: 27, y: -3 })
    assert.equal(engine.run.elapsed, 0)
    const p = at(engine.run.goal)
    engine.skill(p)
    assert.ok(engine.cooldown)
    engine.step(0.04, p)
    assert.equal(engine.cooldown, 0)
    let result
    for (let i = 0; engine.run && i < 1000; i++) {
      const [x, y] = engine.run.goal
      const a = Math.atan2(y - p.y, x - p.x)
      p.x += 0.176 * Math.cos(a)
      p.y = Math.max(reefFloor(p.x) + 1, p.y + 0.176 * Math.sin(a))
      result = engine.step(0.04, p)
    }
    assert.ok(result.reward >= 4)
    assert.ok(book.times[course] > 0)
    const best = book.times[course]
    engine.start('race', start, course)
    engine.step(0.1, at(engine.run.goal))
    assert.equal(engine.step(40, start).reward, 0)
    assert.equal(book.times[course], best)
  }
  assert.deepEqual(logbook(JSON.parse(JSON.stringify(book))), book)
})

test('Sonar reveals a location, mistimed retrieval can retry, and all 12 discoveries precede repeats', () => {
  const book = logbook()
  const engine = trialEngine(book, reefFloor, () => 0.5)
  for (let i = 0; i < 13; i++) {
    engine.start('hunt', start)
    engine.skill(start)
    assert.ok(engine.ping)
    const p = at(engine.run.goal)
    engine.step(Math.PI * 1.5, p)
    assert.ok(engine.skill(p).message)
    engine.step(Math.PI / 6, p)
    assert.equal(engine.skill(p).reward, i === 12 ? 2 : 4)
    assert.equal(engine.run, null)
  }
  assert.equal(book.finds.length, 12)
  assert.equal(book.xp, 50)
  engine.skill(start)
  assert.ok(Math.abs(engine.cooldown - 2.2) < 1e-6)
})

test('Urchin contacts have a grace period, pearls extend time, and settlement is capped', () => {
  const book = logbook()
  const engine = trialEngine(book, reefFloor, () => 0.5)
  engine.start('rush', start)
  const h = engine.run.hazards[0]
  const p = { x: h.x, y: h.base }
  engine.step(0.01, p)
  engine.step(0.01, p)
  assert.ok(Math.abs(engine.run.left - 13.98) < 0.001)
  for (let i = 0; i < 18; i++) engine.step(0.01, at(engine.run.goal))
  assert.equal(engine.run.hazards.length, 4)
  assert.equal(engine.run.left, 18)
  assert.equal(engine.step(19, start).reward, 15)
  assert.equal(book.streak, 18)
  assert.equal(engine.step(1, start), undefined)
  assert.equal(book.xp, 15)
})

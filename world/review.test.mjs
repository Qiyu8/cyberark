import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRoute, localDay } from './progress.js'
import { posterData } from './poster.js'
const route = createRoute(JSON.parse(readFileSync(new URL('../data/curation/paris.json', import.meta.url))))
const { change, initial, schedule, stats, valid } = route
const s = route.steps[0]
const start = change(initial(['mona']), { type: 'answer', id: s.id, choice: s.answer }, 100)
const review = (round, wrong = false) => ({
  type: 'review',
  id: s.id,
  round,
  choice: (s.reviews[round][2] + Number(wrong)) % 3,
})
test('calendar dates cross months, years and daylight saving by local date', () => {
  for (const date of [new Date(2026, 11, 31), new Date(2026, 2, 8), new Date(2028, 1, 29)]) {
    const tomorrow = new Date(date)
    tomorrow.setDate(date.getDate() + 1)
    assert.equal(localDay(tomorrow), localDay(date) + 1)
  }
})
test('first success schedules days 1,3,7 without XP farming or duplicate answers', () => {
  let state = start
  for (const [round, day] of [101, 103, 107].entries()) {
    assert.equal(schedule(state, day - 1).due.length, 0)
    assert.equal(change(state, review(round), day - 1), state)
    assert.equal(schedule(state, day).due[0].round, round)
    state = change(state, review(round), day)
    assert.ok(valid(state))
    assert.equal(schedule(state, day).answered, 1)
    assert.equal(change(state, review(round), day), state)
    assert.deepEqual(stats(state), stats(start))
  }
  assert.deepEqual(schedule(state, 200).pending, [])
})
test('missed days and failed reviews never stack on the same date', () => {
  const missed = change(start, review(0, true), 125)
  assert.equal(schedule(missed, 125).pending[0].due, 126)
  assert.equal(schedule(missed, 126).due[0].round, 0)
  const retry = change(missed, review(0), 126)
  assert.equal(schedule(retry, 126).pending[0].due, 127)
  assert.equal(change(retry, review(0), 127), retry)
  assert.equal(change(retry, review(1), 125), retry)
  assert.equal(valid({ ...retry, reviews: { mona: { round: 99 } } }), false)
})
test('old saves get one immediate review and muting does not erase progress', () => {
  const old = { ...initial(['louvre']), cards: { mona: 'rare', louvre: 'legacy' } }
  assert.ok(valid(old))
  assert.equal(schedule(old, 100).due.length, 1)
  const muted = change(old, { type: 'reminders', enabled: false })
  assert.equal(muted.muted, true)
  assert.deepEqual(schedule(old, 100), schedule(muted, 100))
  assert.equal(schedule(change(muted, review(0), 100), 100).due.length, 0)
})
test('poster exports only selected public fields and an optional title', () => {
  const wall = { title: '私人展名', notes: { mona: '私人说明' }, items: ['supper', 'mona', 'leonardo'] }
  const data = posterData(route, wall)
  assert.equal(data.entries[0].name, '最后的晚餐')
  assert.doesNotMatch(data.text, /私人展名|私人说明|localhost|127\.0\.0\.1/)
  assert.equal(posterData(route, wall, true).title, wall.title)
  assert.doesNotMatch(JSON.stringify(posterData(route, wall, true)), /私人说明/)
})

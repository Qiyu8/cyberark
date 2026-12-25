import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createRoute } from './progress.js'
import { routeStore } from './storage.js'
import { credits } from './credits.js'
import { createCatalog } from './districts.js'

const json = (path) => JSON.parse(readFileSync(new URL('../data/' + path, import.meta.url)))
const pack = json('curation/paris.json')
const route = createRoute(pack)
const { change, stats, initial, valid } = route
const draft = { title: '微笑与晚餐', items: ['mona', 'leonardo', 'supper'], notes: { mona: '光影' } }
const observe = (id) => ({ type: 'observe', id })
const answer = ({ id, answer: choice }) => ({ type: 'answer', id, choice })

test('Paris references real exhibits, local images, credits and bidirectional relationships', () => {
  const catalog = createCatalog(json('world-catalog.json'))
  for (const step of route.steps) {
    assert.equal(catalog.byKey.get(step.key).island, 'paris')
    assert.ok(existsSync(new URL('./plates/' + step.image, import.meta.url)))
    assert.ok(credits[step.id])
    for (const alias of step.aliases) assert.equal(route.byKey.get(alias), step)
  }
  assert.deepEqual(
    route.related('mona').map((r) => r.step.id),
    ['leonardo', 'louvre'],
  )
  assert.deepEqual(
    route.related('leonardo').map((r) => r.step.id),
    ['mona', 'supper'],
  )
  assert.throws(() => createRoute({ ...pack, steps: [...pack.steps, pack.steps[0]] }))
})
test('aliases import just one legacy card without granting XP on load', () => {
  const step = route.steps[0]
  const state = initial([...step.aliases, step.key, 'unrelated'])
  assert.deepEqual(state.cards, { mona: 'legacy' })
  assert.equal(stats(state).xp, 0)
  assert.equal(stats(change(state, answer(step))).xp, 20)
})
test('observation precedes challenge, retries and editing do not duplicate rewards', () => {
  let state = initial([])
  for (const s of route.steps) {
    assert.equal(stats(state).next, s)
    assert.equal(change(state, answer(s)), state)
    state = change(state, observe(s.id))
    assert.equal(change(state, observe(s.id)), state)
    assert.equal(change(state, { ...answer(s), choice: (s.answer + 1) % 3 }), state)
    state = change(state, answer(s))
    assert.equal(change(state, answer(s)), state)
  }
  assert.equal(stats(state).xp, 120)
  state = change(state, { type: 'save', draft })
  assert.deepEqual(stats(state), { xp: 140, count: 4, level: 2, next: undefined })
  const other = { ...draft, items: ['supper', 'mona', 'louvre'] }
  state = change(state, { type: 'edit', draft: other })
  assert.deepEqual(state.wall.items, draft.items)
  assert.ok(valid(state))
  state = change(state, { type: 'save', draft: other })
  assert.deepEqual(state.wall.items, other.items)
  assert.equal(state.wall.notes.mona, '光影')
  assert.equal(stats(state).xp, 140)
})
test('reject incomplete, unearned and duplicated exhibits and damaged saves', () => {
  const state = initial(['mona', 'louvre'])
  for (const items of [[], ['mona', 'mona', 'louvre'], draft.items])
    assert.throws(() => change(state, { type: 'save', draft: { ...draft, items } }))
  assert.ok(valid(state))
  for (const patch of [
    { version: 0 },
    { cards: null },
    { draft: {} },
    { wall: draft },
    { cards: { invalid: 'rare' } },
  ])
    assert.equal(valid({ ...state, ...patch }), false)
})
test('memory mode serializes concurrent commits without IndexedDB', async () => {
  const store = await routeStore(route, [])
  assert.equal(store.persistent, false)
  await Promise.all([
    store.commit(observe('mona')),
    store.commit(answer(route.steps[0])),
    store.commit(observe('leonardo')),
  ])
  assert.equal(stats(store.state).xp, 25)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createQuests } from './quest-core.js'

const definitions = [
  {
    id: 'vault',
    title: '守望者的委托',
    steps: [
      { event: 'meet', text: '拜访守望者', when: { npc: 'keeper' }, give: { map: 1 } },
      { event: 'open', need: { map: 1 }, take: { key: 2 }, when: { dial: 3 }, log: '密室已开启' },
      { event: 'return', take: { map: 1 }, give: { badge: 1 } },
    ],
  },
  {
    id: 'keysmith',
    steps: [
      { event: 'meet', give: { key: 1 } },
      { event: 'copy', need: { key: 1, map: 1 }, give: { key: 1 } },
    ],
  },
]

test('Quest events match their stage and payload and do not double-grant', () => {
  const q = createQuests(definitions)
  assert.equal(q.status('other'), null)
  assert.equal(q.fire('other', 'meet'), false)
  assert.equal(q.status('vault').started, false)
  assert.equal(q.fire('vault', 'return'), false)
  assert.equal(q.fire('vault', 'meet'), false)
  assert.equal(q.fire('vault', 'meet', { npc: 'another' }), false)
  assert.equal(q.fire('vault', 'meet', { npc: 'keeper' }), true)
  assert.equal(q.fire('vault', 'meet', { npc: 'keeper' }), false)
  assert.equal(q.status('vault').step.event, 'open')
  assert.deepEqual(q.bag(), { map: 1 })
})

test('One quest can spend another’s rewards and restore their order across reloads', () => {
  const q = createQuests(definitions)
  assert.ok(q.fire('keysmith', 'meet'))
  assert.equal(q.fire('keysmith', 'copy'), false)
  assert.ok(q.fire('vault', 'meet', { npc: 'keeper' }))
  assert.equal(q.fire('vault', 'open', { dial: 3 }), false)
  assert.ok(q.has('key'))
  assert.ok(q.fire('keysmith', 'copy'))
  const resumed = createQuests(definitions, JSON.parse(JSON.stringify(q.snapshot())))
  assert.equal(resumed.fire('vault', 'open', { dial: '3' }), false)
  assert.ok(resumed.has('key', 2))
  assert.ok(resumed.fire('vault', 'open', { dial: 3 }))
  assert.deepEqual(resumed.bag(), { map: 1 })
  assert.deepEqual(resumed.status('vault').log, ['拜访守望者', '密室已开启'])
  assert.ok(resumed.fire('vault', 'return'))
  const complete = createQuests(definitions, resumed.snapshot())
  assert.equal(complete.fire('vault', 'return'), false)
  assert.equal(complete.status('vault').done, true)
  assert.equal(complete.status('vault').step, null)
  assert.deepEqual(complete.bag(), { badge: 1 })
})

test('Malformed saves, invalid transitions and duplicate events cannot create items', () => {
  const meet = { id: 'vault', event: 'meet', when: { npc: 'keeper' } }
  const q = createQuests(definitions, {
    version: 1,
    events: [null, {}, { id: 'vault', event: 'return' }, meet, meet, { id: 'vault', event: 'open' }],
    bag: { key: 2, badge: 8 },
  })
  q.bag().map = 20
  q.snapshot().events[0].when.npc = 'another'
  assert.deepEqual(q.bag(), { map: 1 })
  assert.deepEqual(q.snapshot().events, [meet])
  assert.equal(q.status('vault').index, 1)
  assert.deepEqual(createQuests(definitions, { version: 1, events: {} }).bag(), {})
})

test('Invalid definitions fail early and overflowing rewards never spend items', () => {
  assert.throws(() => createQuests([...definitions, definitions[0]]), TypeError)
  const build = (...steps) => createQuests([{ id: 'test', steps }])
  assert.throws(() => build({ event: 'a' }, { event: 'a' }), TypeError)
  assert.throws(() => build({ event: 'a', take: { key: -1 } }), TypeError)
  const q = build(
    { event: 'a', give: { key: 1, coin: Number.MAX_SAFE_INTEGER } },
    { event: 'b', take: { key: 1 }, give: { coin: 1 } },
  )
  q.fire('test', 'a')
  assert.equal(q.fire('test', 'b'), false)
  assert.ok(q.has('key'))
  assert.equal(q.status('test').index, 1)
})

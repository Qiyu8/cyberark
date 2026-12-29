import test from 'node:test'
import assert from 'node:assert/strict'
import { skyPassage, skySalvage, skyQuest } from './skies.js'
test('Sky beacons require full sequences, recover after mistakes and persist a single crown', () => {
  const state = { beacons: ['fake', 'fake'], crown: true }
  let q = skyQuest(state)
  assert.equal(q.goal().id, 'dawn')
  assert.equal(q.play(0), 'note')
  assert.equal(q.play(2), 'miss')
  assert.equal(q.count(), 0)
  for (let i = 0; i < 3; i++) {
    for (const note of q.goal().code) q.play(note)
    assert.equal(state.beacons.length, i + 1)
    q = skyQuest(state)
  }
  assert.equal(q.goal().id, 'ship')
  assert.equal(q.play(), 'crown')
  assert.equal(q.goal(), null)
  assert.equal(skyQuest(state).play(), 'done')
  assert.equal(state.crown, true)
})
test('Cloud passage requires sustained descent, works without auto-entry and respects reduced motion', () => {
  const gate = skyPassage(true)
  assert.equal(gate.advance(0).depth, 1)
  for (let i = 0; i < 20; i++) gate.advance(0.1, true)
  assert.equal(gate.phase, 'free')
  gate.advance(1, true)
  assert.equal(gate.advance(0.01, false).hold, 0)
  gate.advance(1.1, true)
  assert.equal(gate.phase, 'free')
  gate.advance(0.32, true)
  assert.equal(gate.phase, 'dive')
  assert.equal(gate.advance(0.8, false).depth, 1)
  assert.equal(gate.phase, 'arrived')
  assert.equal(skyPassage(false).phase, 'free')
  assert.equal(skyPassage(true, true).advance(0.28).depth, 0)
})
test('Harvested star rings have independent cooldowns that survive a return to the archipelago', () => {
  const state = {}
  assert.equal(skySalvage(state, 0, 10000), true)
  assert.equal(skySalvage(state, 1, 10500), true)
  assert.equal(skySalvage(JSON.parse(JSON.stringify(state)), 0, 54999), false)
  assert.equal(skySalvage(state, 0, 55000), true)
  assert.equal(skySalvage(state, 1, 55000), false)
  assert.equal(skySalvage(state, -1, 56000), false)
})

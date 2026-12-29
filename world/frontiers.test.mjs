import { test } from 'node:test'
import assert from 'node:assert/strict'
import { travelRecord, milestones, nextTrail } from './frontiers.js'

test('voyages keep three separate records and read old saves safely', () => {
  const record = travelRecord({ skies: [], dive: null, trail: 123 })
  assert.deepEqual(record, { skies: {}, trail: {}, dive: {}, market: {} })
  record.trail.relics = ['athens', 'giza', 'beijing', 'rome', 'rome']
  record.dive.species = ['小丑鱼']
  record.skies.beacons = ['dawn', 'tide', 'star']
  assert.equal(milestones(record).trail.done, false)
  assert.equal(milestones(record).skies.done, false)
  record.trail.relics.push('paris')
  record.dive.relic = record.skies.crown = true
  assert.ok(Object.values(milestones(travelRecord(JSON.parse(JSON.stringify(record))))).every((x) => x.done))
})
test('treasure route prefers the most advanced unfinished street, then an unexplored street', () => {
  const streets = ['京001', '京002', '京003'].map((address) => ({ address }))
  assert.equal(nextTrail(streets, { 京001: 4, 京002: 1, 京003: 3 }), streets[2])
  assert.equal(nextTrail(streets, { 京001: 4 }), streets[1])
  assert.equal(nextTrail(streets, { 京001: 4, 京002: 4, 京003: 4 }), streets[0])
})

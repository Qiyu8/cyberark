import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ledger } from './exchange.js'
const noop = () => {}
test('legacy exploration earns its rewards once, including partial inscriptions', () => {
  const r = {
    trail: { trails: { 雅001: 2, 京002: 4, 京003: 3, unexpected: 4 } },
    dive: { total: 4, relic: true },
    skies: { beacons: ['dawn', 'tide', 'star', 'dawn'], crown: true },
  }
  const bank = ledger(r, noop)
  assert.deepEqual(r.market.stock, { land: 12, sea: 8, sky: 19 })
  assert.ok(bank.upgrade('sea'))
  const copy = JSON.parse(JSON.stringify(r))
  ledger(copy, noop)
  assert.deepEqual(copy.market, r.market)
})
test('all three equipment paths spend cross-world materials and stop at level 3', () => {
  const r = {}
  let saves = 0
  const b = ledger(r, () => saves++)
  for (const id of ['sea', 'land', 'sky']) {
    assert.equal(b.upgrade(id), false)
    assert.equal(b.earn(id, 20), 20)
  }
  for (const id of ['sea', 'land', 'sky']) {
    for (let i = 1; i <= 3; i++) {
      assert.ok(b.upgrade(id))
      assert.equal(b.equipment()[id], i)
    }
    assert.equal(b.upgrade(id), false)
    assert.equal(b.recipe(id), null)
  }
  assert.equal(saves, 12)
  assert.deepEqual(r.market.stock, { land: 0, sea: 0, sky: 0 })
})
test('daily offer is limited, batch discounts are carried across saves, midnight invalidates stale prices', () => {
  const r = {}
  let day = 6
  const b = ledger(r, noop, () => day)
  b.earn('land', 15)
  assert.equal(b.quote('land', 'sea').max, 9)
  assert.ok(b.trade('land', 'sea', 2, 2))
  const next = ledger(JSON.parse(JSON.stringify(r)), noop, () => day)
  assert.equal(next.offer().left, 1)
  day++
  assert.equal(next.trade('land', 'sea', 1, 1), false)
  assert.equal(next.offer().left, 3)
  assert.ok(next.trade('sea', 'sky', 3, 3))
  assert.equal(next.offer().left, 0)
  assert.ok(b.trade('sea', 'sky', 3, 3))
  assert.equal(b.quote('sea', 'sky').max, 0)
})
test('reject invalid and unaffordable trades without mutating balances or saving', () => {
  const record = {}
  const b = ledger(
    record,
    () => assert.fail('unexpected save'),
    () => 1,
  )
  const before = JSON.stringify(record)
  for (const invalid of [-1, 0, 0.1, Infinity, NaN, '1', null]) {
    assert.equal(b.earn('sea', invalid), 0)
    assert.equal(b.trade('land', 'sea', invalid, 1), false)
  }
  assert.equal(b.trade('sea', 'sea', 1, 0), false)
  assert.equal(b.earn('other', 1), 0)
  assert.equal(b.upgrade('other'), false)
  assert.equal(b.trade('land', 'sea', 2, 4), false)
  assert.equal(b.trade('sea', 'sky', 1, 2), false)
  assert.equal(JSON.stringify(record), before)
})
test('daily bulk pricing never overdraws and only discounts the first three units', () => {
  for (let land = 0; land < 24; land++) {
    const r = { market: { stock: { land, sky: 2 } } }
    const b = ledger(r, noop, () => 0)
    const count = b.quote('land', 'sea').max
    assert.equal(b.trade('land', 'sea', count + 1, b.quote('land', 'sea', count + 1).cost), false)
    if (!count) continue
    assert.equal(b.trade('land', 'sea', count, count * 2 - Math.min(count, 3)), true)
    assert.ok(r.market.stock.land >= 0 && r.market.stock.land < 2)
    assert.equal(r.market.stock.sea, count)
  }
})
test('restocking preserves ingredients needed for the selected gear and prioritizes the daily rate', () => {
  const record = {}
  const b = ledger(record, noop, () => 0)
  assert.equal(b.restock('land'), null)
  b.earn('land', 1)
  b.upgrade('land')
  b.earn('land', 6)
  b.earn('sky', 4)
  const q = b.restock('land')
  assert.equal(q.from, 'land')
  assert.equal(q.to, 'sea')
  assert.equal(q.cost, 2)
  assert.equal(q.count, 2)
  assert.ok(b.trade(q.from, q.to, q.count, q.cost))
  assert.ok(b.upgrade('land'))
})

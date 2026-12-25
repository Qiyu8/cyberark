import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { labTitle, labSection, milestones } from './history-lab.js'
const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
test('chronological timeline uses named targets across eras and six collections', () => {
  const rows = milestones(catalog)
  assert.equal(rows.length, 151)
  assert.equal(new Set(rows.map((x) => x.target.key)).size, rows.length)
  assert.equal(new Set(rows.map((x) => x.topic)).size, 6)
  assert.equal(rows.find((s) => s.name === '泰坦尼克号沉没').year, 1912)
  assert.equal(rows.find((s) => s.name === '中国汉朝刘氏皇室').year, -202)
  assert.ok(rows[0].year < 0 && rows.at(-1).year > 2000)
  for (const [i, s] of rows.entries()) {
    assert.ok(s.year && s.caption)
    if (i) assert.ok(s.year >= rows[i - 1].year)
    assert.equal(catalog.byKey.get(s.target.key), s.target)
    assert.equal(labTitle(s.target), '历史时间轴')
  }
})
test('timeline distinguishes homonyms and unavailable data', () => {
  const battle = catalog.byKey.get('item-f220e36c06bdd364')
  assert.equal(labTitle(battle), '历史时间轴')
  assert.equal(labTitle({ ...battle, sub: 'modern-history' }), null)
  assert.equal(labSection(battle, '', null), null)
  assert.equal(labSection(battle, '', { all: [] }), null)
})

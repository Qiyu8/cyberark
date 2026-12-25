import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { labs, labFor, labResults, labCaption } from './labs.js'

const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
test('the activity directory reaches each exhibit and collapses repeated experiences after filtering', () => {
  const expected = { history: 151, painting: 7, listening: 9, literature: 42, science: 6, games: 14 }
  for (const lab of labs) {
    const entries = catalog.all.filter(lab.labTitle)
    const rows = labResults(lab, entries, catalog)
    assert.ok(rows.length >= expected[lab.id], lab.id)
    if (lab.identity) assert.equal(new Set(entries.map(lab.identity)).size, rows.length)
    for (const item of entries) {
      assert.equal(labFor(item), lab)
      assert.deepEqual(labResults(lab, [item], catalog), [item])
      assert.ok(labCaption(lab, item, catalog))
    }
  }
  assert.deepEqual(labs.map((lab) => lab.id).sort(), Object.keys(expected).sort())
})

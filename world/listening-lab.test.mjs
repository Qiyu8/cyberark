import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { labTitle, arrangement, renderSamples } from './listening-lab.js'
import { createCatalog } from './districts.js'
const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
const works = catalog.all.filter(labTitle)
test('previews only match curated pieces, including alternate exhibits', () => {
  assert.equal(works.length, 21)
  assert.equal(new Set(works.map((e) => arrangement(e).title)).size, 9)
  assert.equal(labTitle({ name: '天鹅湖' }), null)
  for (const e of works) assert.ok(e.sub === 'music' || e.file.startsWith('music/'))
})
test('each score renders audible finite audio without clipping', () => {
  for (const score of new Map(works.map((e) => [arrangement(e).title, arrangement(e)])).values()) {
    assert.ok(score.duration > 8 && score.duration < 40)
    const samples = renderSamples(score)
    assert.ok(samples.every((n) => Number.isFinite(n) && Math.abs(n) < 1))
    assert.ok(samples.some((n) => n > 0.08))
    assert.ok(Math.abs(samples.at(-1)) < 0.002)
  }
})

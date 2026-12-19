// Run from the repository root with node --test world/atlas.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { islands, sites } from './atlas.js'
import { exhibits } from './exhibits.js'
import { credits } from './credits.js'

test('Each exhibit has a guide and two locally available, credited photos', () => {
  for (const { key } of sites) {
    assert.equal(exhibits[key]?.length, 6, key)
    assert.ok(exhibits[key].every(Boolean))
    for (const id of [key, key + '-detail']) {
      assert.equal(credits[id]?.length, 3, id)
      assert.ok(credits[id].every(Boolean))
      assert.match(credits[id][2], /^(?:cc0|pd|(?:by|sa)[234](?:\.5)?)$/)
      const bytes = readFileSync(new URL('./plates/' + id + '.jpg', import.meta.url))
      assert.equal(bytes.readUInt16BE(), 0xffd8, id)
      assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, id)
    }
  }
})

const index = JSON.parse(readFileSync(new URL('../data/search-index.json', import.meta.url), 'utf8'))
const entries = new Map(index.map((entry) => [entry.name, entry]))

test('Every landmark has a stable share key, a valid question and a local article', () => {
  assert.equal(new Set(islands.map((i) => i.id)).size, islands.length)
  assert.equal(new Set(sites.map((s) => s.key)).size, sites.length)
  for (const i of islands) {
    assert.equal(i.sites.length, 3)
    for (const s of i.sites) {
      assert.match(s.key, /^[a-z0-9-]+$/)
      assert.equal(s.island, i.id)
      assert.equal(new Set(s.choices).size, 3)
      assert.ok(s.choices[s.answer])
      const e = entries.get(s.source)
      assert.ok(e, s.source)
      const sub = e.file.includes('/') ? e.sub.split('/')[0] : e.sub
      assert.ok(
        existsSync(new URL('../data/md/' + e.cat + '/' + sub + '/' + e.file, import.meta.url)),
        s.source,
      )
    }
  }
})

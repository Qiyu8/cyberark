import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createCatalog } from './districts.js'
import { relatedEntries } from './relations.js'
const catalog = createCatalog(
  JSON.parse(fs.readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
const get = (key) => catalog.byKey.get('item-' + key)
test('physics and main world connections resolve in both catalog and archive', () => {
  for (const item of catalog.all.filter((i) => i.sub === 'nobel-physicsTop50'))
    assert.ok(relatedEntries(item, catalog).length, item.name)
  const { cat, sub, file, name } = get('3ef1f02e6d9a0d75')
  assert.equal(relatedEntries({ cat, sub, file, name }, catalog)[0].target, get('4285e541faf2c373'))
  for (const id of ['6a2605a1a7369135', '18b0f4cfc22b5e40', '136cf15b038870a5']) {
    const edges = relatedEntries(get(id), catalog)
    assert.equal(edges[0].target, get('be01d83b8bfd6804'))
    assert.ok(edges.some((edge) => edge.target === get('f3fbe4d5c2f780a2')))
  }
  assert.deepEqual(relatedEntries({ cat, sub, file, name: '同名误配' }, catalog), [])
})
test('linked exhibits are navigable, unique and explain their connection', () => {
  let covered = 0
  for (const item of catalog.all) {
    const edges = relatedEntries(item, catalog)
    if (edges.length) covered++
    assert.ok(edges.length <= 4)
    assert.equal(new Set(edges.map((e) => e.target.key)).size, edges.length)
    for (const { target, label, reason } of edges) {
      assert.equal(catalog.byKey.get(target.key), target)
      assert.notEqual(item, target)
      assert.ok(label && reason)
    }
  }
  console.log({ covered })
  assert.ok(covered > 1000)
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { displayKind, exhibitionRecords } from './display-catalog.js'
import { buildArtDisplays } from './art-displays.js'
import { buildMediaDisplays } from './media-displays.js'

const { regions } = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
)
const items = Object.values(regions).flatMap((r) => r.courts.flatMap((c) => c.items))

test('Gallery image selections keep artworks separate from their creators', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({
    ok: true,
    json: async () => JSON.parse(readFileSync(url, 'utf8')),
  }))
  const records = await exhibitionRecords({ items })
  for (const { e, url } of records) {
    if (url.startsWith('file:')) assert.ok(existsSync(new URL(url)), e.name)
  }
  for (const [name, file] of [
    ['向日葵', 'sunflowers.jpg'],
    ['创世纪', 'creation.jpg'],
    ['雅典学院', 'school-athens.jpg'],
  ]) {
    const work = records.find((r) => r.e.subName.includes('世界名画') && r.e.name.startsWith(name))
    assert.equal(work?.kind, 'painting', name)
    assert.ok(work.url.endsWith('/' + file), name)
    const [renamed] = await exhibitionRecords({ items: [{ ...work.e, name: '未知作品' }] })
    assert.equal(renamed.url, '')
  }
})

test('Four hall types build and release their displays even without textures', () => {
  for (const [list, kind] of [
    ['世界名画', 'painting'],
    ['哲学家', 'portrait'],
    ['最启智书籍', 'book'],
    ['古典音乐', 'record'],
  ]) {
    const e = items.find((e) => e.subName.startsWith(list))
    assert.equal(displayKind(e), kind, list)
    const build = ['painting', 'portrait'].includes(kind) ? buildArtDisplays : buildMediaDisplays
    const display = build([{ e, kind, url: '' }], 'temple')
    display.update?.(1)
    assert.ok(display.group.children.length)
    display.dispose()
    assert.equal(display.group.children.length, 0)
  }
})

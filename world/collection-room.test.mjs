import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { sites } from './atlas.js'
import { arrange, collectionIndex, renderPoster } from './collection-room.js'

const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
)
function build() {
  const favorites = new Set(),
    seals = new Set(),
    stamps = new Set()
  return { favorites, seals, stamps, ...collectionIndex({ catalog, sites, favorites, seals, stamps }) }
}

test('each exhibit and landmark belongs to one set of at most five', () => {
  const { all, sets, byKey } = build()
  assert.equal(all.size, catalog.byKey.size + sites.length)
  assert.equal(byKey.size, all.size)
  assert.equal(sets.flatMap((s) => s.items).length, all.size)
  for (const s of sets) {
    assert.ok(s.items.length >= 1 && s.items.length <= 5)
    for (const e of s.items) {
      assert.equal(all.get(e.key), e)
      assert.equal(byKey.get(e.key), s)
    }
  }
})

test('favorites and seals count once, with a distinct completion reward', () => {
  const idx = build()
  const { items } = idx.sets.find((s) => s.items[0].sub && s.items.length === 5)
  const last = items.at(-1)
  assert.equal(idx.reward(last), '获得印记卡')
  for (const e of items.slice(0, -1)) idx.favorites.add(e.key)
  idx.seals.add(items[0].key)
  assert.equal(idx.progress(last).count, 4)
  assert.equal(idx.reward(last), '套装集齐 · 典藏卡已点亮')
  idx.seals.add(last.key)
  assert.equal(idx.reward(last), '')
  assert.ok(items.every((e) => idx.progress(e).complete))
  idx.stamps.add(sites[0].key)
  assert.ok(idx.stamped(sites[0]))
  assert.equal(idx.progress(sites[0]).count, 1)
})

test('moving, swapping and replacing cards leave input slots intact', () => {
  const original = ['a', 'b', null]
  assert.deepEqual(arrange(original, 2, 'a'), [null, 'b', 'a'])
  assert.deepEqual(arrange(original, 0, 'b'), ['b', 'a', null])
  assert.deepEqual(arrange(original, 1, 'c'), ['a', 'c', null])
  assert.deepEqual(original, ['a', 'b', null])
})

test('missing landmark images still draw titles and glyphs in card and room PNGs', async (t) => {
  const idx = build()
  const labels = []
  const context = new Proxy(
    {
      createRadialGradient: () => ({ addColorStop() {} }),
      fillText(text) {
        labels.push(text)
      },
      drawImage() {
        assert.fail('image was unavailable')
      },
    },
    { get: (target, key) => target[key] ?? (() => {}) },
  )
  const canvas = { getContext: () => context, toBlob: (fn, type) => fn(new Blob([], { type })) }
  for (const [key, value] of Object.entries({
    document: { createElement: () => canvas },
    Image: class {
      async decode() {
        throw Error('offline')
      }
    },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else delete globalThis[key]
    })
  }
  for (const [count, room] of [
    [1, false],
    [1, true],
    [3, true],
  ]) {
    labels.length = 0
    const items = sites.slice(0, count)
    const png = await renderPoster(items, idx, room)
    assert.equal(png.type, 'image/png')
    assert.deepEqual([canvas.width, canvas.height], room ? [1800, 1080] : [1080, 1440])
    for (const e of items) {
      assert.ok(labels.includes(e.title))
      assert.ok(labels.includes(Array.from(e.title)[0]))
    }
  }
})

import { readings } from './thinking/works.js'
import { vignettes } from './thinking/vignettes.js'
import { bookUrl } from './thinking/launch.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { bookName, labTitle, labSection } from './literature-lab.js'
const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
test('literature features match only intended editions', () => {
  const entries = catalog.all.filter(labTitle)
  console.log({ literature: entries.length })
  assert.equal(new Set(entries.map(bookName)).size, 43)
  assert.equal(entries.length, 61)
  assert.ok(entries.every((e) => labTitle(e) === '3D 有声绘本'))
  const trials = entries.filter((e) => bookName(e) === '思考，快与慢')
  assert.deepEqual(trials.map((e) => e.key).sort(), ['item-9103698239f69036', 'item-e2b46bb30c044c3d'])
  assert.equal(bookName(catalog.byKey.get('item-34d6298349f40284')), '李白诗选')
  assert.equal(bookName(catalog.byKey.get('item-f6012b8bd1f6116d')), '红楼梦')
  assert.equal(labTitle({ name: '小王子立体书版', cat: 'literature' }), null)
  assert.equal(labSection({ name: '小王子', cat: 'entertainment' }), null)
})
test('每本书拥有独立的绘本链接、预览和关联阅读', () => {
  const editions = catalog.all.filter(labTitle)
  const names = new Set(editions.map(bookName))
  assert.equal(readings.size, 42)
  assert.equal(new Set([...names].map(bookUrl)).size, names.size)
  for (const [i, [name, [question, a, first, b, second, technique, prompt, next]]] of [
    ...readings,
  ].entries()) {
    assert.ok(names.has(name))
    assert.equal(new URL(bookUrl(name)).searchParams.get('work'), name)
    assert.ok([question, a, first, b, second, technique, prompt, ...vignettes[name]].every(Boolean))
    assert.notEqual(a, b)
    assert.ok(readings.has(next) && next !== name)
    assert.ok(readFileSync(new URL('./thinking/covers/' + i + '.jpg', import.meta.url)).length > 8000)
  }
})
test('序幕、两个视角与赏析均配有完整旁白', () => {
  const { pages } = JSON.parse(readFileSync(new URL('./thinking/voices/manifest.json', import.meta.url)))
  assert.equal(pages.length, readings.size * 4)
  assert.equal(new Set(pages.map((p) => p.file)).size, pages.length)
  for (const [i, p] of pages.entries()) {
    assert.equal(p.page, i + 1)
    assert.equal(p.paraStartsSec.length, i % 4 === 0 ? 2 : 1)
    assert.ok(p.paraStartsSec.every((t) => t >= 0 && t < p.durationSec))
    assert.ok(readFileSync(new URL(p.file, new URL('./thinking/', import.meta.url))).length > 10000)
  }
})
import { edition, styles } from './thinking/editions.js'

test('每部赏读作品都有独立且有效的插画位置，三部重点绘本四面分别配图', () => {
  const tiles = new Set()
  const counts = { paper: 0, oil: 0, felt: 0 }
  const albums = new Map()
  for (const [i, name] of [...readings.keys()].entries()) {
    const { file, style, cols, tile, multi } = edition(i)
    assert.ok(styles[style])
    counts[style]++
    if (!albums.has(file)) {
      const png = readFileSync(new URL('./thinking/plates/' + file + '.png', import.meta.url))
      assert.equal(png.toString('ascii', 1, 4), 'PNG')
      assert.equal(png.readUInt32BE(16), png.readUInt32BE(20))
      assert.ok(png.readUInt32BE(16) / cols >= 300)
      albums.set(file, cols)
    }
    assert.equal(albums.get(file), cols)
    assert.equal(multi, ['红楼梦', '小王子', '老人与海'].includes(name))
    for (const index of multi ? [0, 1, 2, 3] : [tile]) {
      assert.ok(index >= 0 && index < cols * cols)
      const slot = file + '/' + index
      assert.ok(!tiles.has(slot))
      tiles.add(slot)
    }
  }
  assert.deepEqual(counts, { paper: 17, oil: 15, felt: 10 })
  assert.equal(tiles.size, 51)
})

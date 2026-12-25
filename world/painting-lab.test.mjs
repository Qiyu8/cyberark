import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { indexedPhoto } from './covers.js'
import { labTitle, labSection, detailsFor } from './painting-lab.js'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)))
test('each painting has three distinct observations and a corresponding plate', () => {
  const index = read('./covers/art.json')
  const seen = new Set()
  let count = 0
  for (const [cat, , sub, , items] of read('../data/world-catalog.json')) {
    for (const [name, file] of items) {
      const entry = { cat, sub, name, file },
        points = detailsFor(entry)
      if (!points) continue
      count++
      seen.add(points)
      assert.equal(new Set(points.map((x) => x[0])).size, 3)
      for (const [, x, y, text] of points) assert.ok(x > 0 && x < 100 && y > 0 && y < 100 && text.length > 20)
      if (name.includes('蒙娜丽莎') || name.includes('The Last Supper')) {
        const file = name.includes('蒙娜丽莎') ? 'mona' : 'supper'
        assert.ok(existsSync(new URL('./plates/' + file + '.jpg', import.meta.url)))
      } else {
        const image = indexedPhoto(entry, index)
        assert.equal(image.format, 'plate')
        assert.equal(image.code, '公有领域')
        assert.ok(!image.role)
      }
    }
  }
  assert.equal(seen.size, 7)
  assert.equal(count, 9)
})
test('no lookalike, reproduction or artist portrait is promoted', () => {
  for (const name of ['蒙娜丽莎唯一摹本', '最后的晚餐 The Sacrament of the Last Supper', '向日葵 Sunflowers'])
    assert.equal(labSection({ cat: 'art', sub: 'painting', name }), null)
  assert.equal(labTitle({ cat: 'entertainment', sub: 'movies', name: '蒙娜丽莎' }), null)
})

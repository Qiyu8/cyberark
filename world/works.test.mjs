import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { worksFor, linksFor } from './works.js'
import { recordings } from './recordings.js'
const read = (path) => readFileSync(new URL('../' + path.split('/').map(encodeURIComponent).join('/'), import.meta.url), 'utf8')
const pathFor = runInNewContext(read('pathUtils.js') + '\nbuildMdPath')
const readWorks = (cat, sub, file) => worksFor({ cat, sub, file }, read(pathFor(cat, sub, file)))
const direct = (w) => linksFor(w).filter((l) => l.direct)

test('combine actor summary and tables, preserving years and excluding remakes', () => {
  const amy = readWorks('entertainment', 'World-Top100-Actresses', '43_am_yds.md')
  assert.equal(amy.length, 5)
  assert.deepEqual(
    amy.map((w) => w.year),
    ['2007', '2012', '2013', '2016', '2018'],
  )
  assert.ok(amy.every((w) => direct(w).length === 2))
  assert.deepEqual(direct({ ...amy[1], year: '1990' }), [])
  assert.deepEqual(direct({ ...amy[1], year: '', owner: '另一人' }), [])
})
test('recordings match both artist and song and use HTTPS track IDs', () => {
  const songs = readWorks('entertainment', 'music', 'top-latin-singersTop100/033_Ana_Gabriel.md')
  assert.equal(songs.length, 3)
  assert.equal(new Set(songs.map((w) => direct(w)[0].url)).size, 3)
  assert.deepEqual(direct({ ...songs[0], owner: 'Other' }), [])
  for (const artist of Object.values(recordings))
    for (const url of Object.values(artist)) {
      const parsed = new URL(url)
      assert.equal(parsed.origin, 'https://music.apple.com')
      assert.match(parsed.searchParams.get('i'), /^\d+$/)
    }
})
test('works under a subheading and books without any edition', () => {
  const works = worksFor(
    { cat: 'art', sub: 'classical-art' },
    '# 达·芬奇\n## 代表作\n### 绘画\n- 《蒙娜丽莎》\n## 参考\n- 《其他》',
  )
  assert.equal(works.length, 1)
  assert.equal(new URL(direct(works[0])[0].url).hostname, 'collections.louvre.fr')
  const books = readWorks('culture', 'philosophy', 'top-100-philosophers/02_baiLatour.md')
  assert.ok(books.every((w) => direct(w).some((l) => l.url.includes('gutenberg.org'))))
  const unknown = { kind: 'book', title: 'A&B #未知', owner: '作者' }
  assert.deepEqual(direct(unknown), [])
  assert.ok(
    linksFor(unknown).every((link) => new URL(link.url).searchParams.get('keyword') === 'A&B #未知 作者'),
  )
})
test('all catalog work actions use HTTPS and distinguish platform searches', (t) => {
  let articles = 0,
    works = 0,
    matched = 0
  for (const [cat, , sub, , rows] of JSON.parse(read('data/world-catalog.json'))) {
    for (const [, file] of rows) {
      const list = readWorks(cat, sub, file)
      if (list.length) articles++
      for (const work of list) {
        works++
        const links = linksFor(work)
        assert.ok(links.length)
        if (links.some((l) => l.direct)) matched++
        for (const link of links) {
          assert.equal(new URL(link.url).protocol, 'https:')
          if (!link.direct) assert.match(link.label, /搜/)
        }
      }
    }
  }
  t.diagnostic(JSON.stringify({ articles, works, matched }))
})

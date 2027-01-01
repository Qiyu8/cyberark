import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { allLabs, browseLabs, labs, labFor, labResults, labCaption, matchesEntry, searchPriority } from './labs.js'
import { vibePick } from './vibe-picks.js'

const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)

test('海洋生物 lists all 50 ranked articles before related aquarium activities', () => {
  const search = (term) => catalog.all
    .filter((item) => matchesEntry(item, term, catalog))
    .sort((a, b) => searchPriority(b, term) - searchPriority(a, term))
  const ranked = search('最贵海洋生物')
  assert.equal(ranked.length, 50)
  assert.equal(ranked[0].name, '蓝鳍金枪鱼')
  ranked.forEach((entry, i) => {
    assert.equal(entry.subName, '世界最贵海洋生物 Top50')
    assert.equal(entry.rank, i + 1)
  })
  const results = search('海洋生物')
  assert.deepEqual(results.slice(0, 50).map(e => e.key), ranked.map(e => e.key))
  assert.ok(results.slice(50).some(e => vibePick(e)?.title === '黑潮大水槽'))
})
test('the activity directory reaches each exhibit and collapses repeated experiences after filtering', () => {
  const expected = { history: 151, painting: 7, listening: 9, literature: 43, science: 6, games: 14 }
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

test('Son Doong opens the same local game from catalog and nested geography entries', () => {
  const item = catalog.byKey.get('item-cfef006e3152f307')
  const lab = labFor(item)
  assert.equal(lab.id, 'games')
  assert.equal(lab.identity(item), './cave.html')
  assert.equal(lab.identity({sub:'geography/famous-cavesTop20', file:'001_Son-Doong-Cave.md'}), './cave.html')
  assert.equal(lab.identity({sub:'geography', file:'another-cave.md'}), undefined)
})

test('the featured and games views lead with the local cave and search its alternate titles', () => {
  const cave = catalog.byKey.get('item-cfef006e3152f307')
  for (const tab of [allLabs, labFor(cave)]) {
    assert.equal(browseLabs(catalog, catalog.all, tab)[0], cave)
    for (const term of ['韩松洞', '拾光洞天', 'son doong', 'son-doong', 'sơn đoòng', '矿物图鉴']) {
      assert.deepEqual(browseLabs(catalog, catalog.all, tab, term).map((e) => e.key), [cave.key])
      assert.ok(matchesEntry(cave, term, catalog))
    }
    assert.equal(browseLabs(catalog, catalog.regions.paris.items, tab, '韩松洞').length, 0)
  }
})

test('VibeGamer games are distinct, playable from their articles, and searchable before deduplication', () => {
  const entries = catalog.all.filter(vibePick)
  const games = browseLabs(catalog, catalog.all, allLabs, 'vibegamer')
  assert.equal(entries.length, 74)
  assert.equal(games.length, 33)
  assert.equal(new Set(games.map((entry) => vibePick(entry).url)).size, games.length)
  for (const entry of entries) {
    const pick = vibePick(entry)
    assert.equal(labFor(entry).id, 'games')
    assert.equal(labFor(entry).identity(entry), pick.url)
    assert.equal(new URL(pick.url).protocol, 'https:')
    assert.equal(pick.source, 'https://vibegamer.io/zh/game/' + pick.slug)
    assert.ok(pick.topic && pick.reason.length >= 20)
    assert.equal(vibePick({ ...entry, cat: 'unrelated' }), null)
    assert.equal(browseLabs(catalog, [entry], allLabs, pick.title.toLowerCase())[0], entry)
  }
  const search = (term) => browseLabs(catalog, catalog.all, allLabs, term)
  assert.equal(vibePick(search('活字印刷')[0]).title, '云上活字局')
  assert.equal(search('向日葵兜风').length, 1)
  assert.equal(search('星夜 the starry night')[0].name, '星夜 The Starry Night')
})

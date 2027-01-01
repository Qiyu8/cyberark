import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createCatalog, inGallery, onCampus, SHORE, SIZE, pathTo } from './districts.js'
import { entrances } from './rank-towns.js'
import { islands } from './atlas.js'
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const catalog = createCatalog(JSON.parse(read('data/world-catalog.json')))
const stats = JSON.parse(read('build-report.json')).stats
const buildMdPath = runInNewContext(read('pathUtils.js') + '\nbuildMdPath')
test('Amy Adams has a credited local portrait and stills matching the roles in her article', () => {
  const entry = catalog.all.find((e) => e.name === '艾米·亚当斯（Amy Adams）')
  const path = buildMdPath(entry.cat, entry.sub, entry.file)
  const article = read(path)
  const media = JSON.parse(read(path.replace(/\.md$/, '_media.json')))
  const portrait = new URL(media.avatar, new URL('../' + path, import.meta.url))
  assert.equal(portrait.protocol, 'file:')
  assert.equal(readFileSync(portrait).readUInt16BE(), 0xffd8)
  assert.ok(article.includes(`![${media.name}](${media.avatar})`))
  assert.ok(media.avatarCredit && media.avatarLicense && media.avatarSource)
  assert.ok(new Set(media.gallery.map((film) => film.url)).size >= 3)
  for (const film of media.gallery) {
    assert.ok(article.includes(`| ${film.year} | ${film.caption} | ${film.role} |`))
    assert.ok(film.credit)
    assert.equal(new URL(film.url).protocol, 'https:')
    assert.equal(new URL(film.source).protocol, 'https:')
  }
})

test('music gates, ranks and seals belong to individual lists, not the parent topic', () => {
  const music = catalog.regions.paris.groups.filter((g) => g.cat === 'entertainment' && g.sub === 'music')
  assert.equal(music.length, 12)
  assert.equal(music.flatMap((g) => g.items).length, 1060)
  const artists = catalog.regions.paris.items.filter(
    e => e.cat === 'entertainment' && e.sub === 'music' && e.file.startsWith('entities/'),
  )
  assert.equal(artists.length, 5)
  assert.ok(artists.every(e => e.court.group.sub === 'stage-arts'))
  for (const g of music) {
    assert.notEqual(g.subName, '音乐')
    assert.equal(new Set(g.items.map((e) => e.file.split('/')[0])).size, 1)
    g.items.forEach((item, i) => {
      assert.equal(item.rank, i + 1)
      assert.equal(item.court.group, g)
      assert.ok(item.search.includes('音乐'))
    })
  }
  const singer = catalog.byKey.get('item-23cc489209d9db09')
  assert.equal(singer.name, 'Ana Gabriel')
  assert.equal(singer.subName, '拉丁歌手 Top100')
  assert.equal(singer.rank, 33)
  assert.equal(singer.court.group.items.length, 100)
  assert.equal(singer.court.section, '第 1 厅 / 共 3 厅')
  assert.equal(catalog.all.find((e) => e.name === '可惜没如果').subName, '华语流行音乐 Top100')
})

test('every published ranking and town has at least ten distinct exhibits', () => {
  const nav = JSON.parse(read('data/nav-tree.json'))
  const published = nav.flatMap(c => c.subcategories.flatMap(s => [s, ...(s.subcategories || [])]))
  assert.equal(published.length, stats.rankings)
  for (const list of published) assert.ok(list.entityCount >= 10, list.name)
  const ranks = Object.values(catalog.regions).flatMap((r) => r.groups)
  for (const group of ranks) {
    assert.ok(new Set(group.items.map(item => item.name)).size >= 10, group.subName)
    group.items.forEach((item, index) => {
      assert.equal(item.rank, index + 1)
      assert.equal(item.court.group, group)
    })
  }
  const resorts = ranks.find(g => g.subName === '滑雪胜地 Top50')
  assert.equal(resorts.items.length, 50)
  assert.equal(resorts.items[0].name, '惠斯勒黑梳山')
  assert.equal(resorts.items.at(-1).name, '努克')
  resorts.items.forEach((e, i) => assert.equal(e.file, 'World-Top-Ski-Resorts-Top50/' + String(i+1).padStart(2, '0') + '_.md'))
})

test('Every membership has an independent address and resolves to a local article', () => {
  assert.equal(catalog.all.length, stats.entities)
  assert.equal(catalog.byKey.size, stats.entities)
  assert.equal(new Set(catalog.all.map((e) => e.cat + '/' + e.sub)).size, stats.source_lists)
  assert.equal(new Set(catalog.all.map((e) => e.cat)).size, stats.categories)
  for (const [cat, , sub, , rows] of JSON.parse(read('data/world-catalog.json'))) {
    for (const [name, file, id] of rows) {
      const item = catalog.byKey.get('item-' + id)
      assert.deepEqual([item.cat, item.sub, item.name, item.file], [cat, sub, name, file])
    }
  }
  assert.equal(new Set(catalog.all.map((e) => e.name)).size, stats.search_entries)
  const addresses = new Set()
  for (const e of catalog.all) {
    const position = [e.island, e.x, e.z].join(':')
    assert.ok(!addresses.has(position), position)
    addresses.add(position)
    const path = buildMdPath(e.cat, e.sub, e.file)
    assert.ok(
      existsSync(new URL('../' + path.split('/').map(encodeURIComponent).join('/'), import.meta.url)),
      path,
    )
    const quiz = catalog.challenge(e)
    if (!quiz) continue
    assert.equal(new Set(quiz.choices).size, 3)
    assert.ok(quiz.choices.every(Boolean))
    assert.ok(quiz.explanation && quiz.hint && quiz.choices[quiz.answer])
    if (!quiz.scenario)
      assert.ok(e.fields.some(([field, value]) => field === quiz.field && quiz.explanation.includes(value)))
  }
})
for (const i of islands)
  test(i.name + ' · walk from the bridge to each gallery entrance', () => {
    const region = catalog.regions[i.id]
    assert.ok(region.items.length)
    const has = (x, z) => onCampus(region, x, z)
    // Flood fill a one-unit walking grid from the actual bridge entrance.
    const stride = region.width + 2
    const key = (x, z) => z * stride + x
    const visited = new Set([key(0, 18)])
    const queue = [[0, 18]]
    for (let h = 0; h < queue.length; h++) {
      const [x, z] = queue[h]
      for (const [a, b] of [
        [x - 1, z],
        [x + 1, z],
        [x, z - 1],
        [x, z + 1],
      ]) {
        if (visited.has(key(a, b)) || !has(a, b) || !has((a + x) / 2, (b + z) / 2)) continue
        visited.add(key(a, b))
        queue.push([a, b])
      }
    }
    assert.ok(visited.has(key(0, SHORE + SIZE / 2)))
    for (const c of region.courts) {
      for (const d of entrances(c)) {
        const x = Math.round(d.x),
          z = Math.round(d.z)
        assert.ok(
          [-1, 0, 1].some((u) =>
            [-1, 0, 1].some(
              (v) => visited.has(key(x + u, z + v)) && Math.hypot(d.x - x - u, d.z - z - v) < 1.48,
            ),
          ),
        )
      }
      for (const e of c.items) {
        assert.equal(region.at(e.x, e.z), c)
        assert.ok(has(e.x, e.z), e.key)
        assert.ok(!inGallery(c, e.x, e.z))
        assert.ok(inGallery(c, e.x, e.z - 1.94))
      }
    }
    const first = region.courts[0].items[0]
    assert.ok(pathTo({ x: 0, z: 20 }, { x: first.x, z: first.z - 1.65 }, has).length)
  })

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { coverDesign, hasPortrait, indexedPhoto, loadCover, siteForArticle } from './covers.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const catalog = JSON.parse(read('../data/world-catalog.json'))
const indexes = new Map()
const all = catalog.flatMap(([cat, , sub, subName, entries]) => {
  if (!indexes.has(cat)) indexes.set(cat, JSON.parse(read('./covers/' + cat + '.json')))
  return entries.map(([name, file]) => ({ cat, sub, subName, name, file }))
})

test('Every listing has a title cover and every photo belongs to an existing listing', (t) => {
  const counts = { landmark: 0, portrait: 0, subject: 0, related: 0, design: 0 }
  const seen = new Set()
  for (const entry of all) {
    const { cat, sub, file, name } = entry
    const path = sub + '/' + file
    const index = indexes.get(cat)
    const photo = indexedPhoto(entry, index)
    const design = coverDesign(entry, '')
    assert.ok(design.main.trim() && design.mark && design.kind, path)
    if (Object.hasOwn(index, path)) {
      seen.add(cat + '/' + path)
      assert.ok(photo, path)
      assert.ok(photo.subject && photo.credit && photo.code, path)
      assert.match(photo.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      assert.match(photo.src, /^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//)
      assert.doesNotMatch(photo.src, /Wikipedia-logo|placeholder|No_image_available/i)
      if (photo.src.match(/Colosseo_2020|Colosseum_in_Rome/i)) assert.match(name, /斗兽场|科罗西姆/)
      if (photo.code.startsWith('CC')) assert.ok(photo.license, path)
      if (photo.role) assert.ok(photo.title.includes(photo.role) && photo.title.includes(photo.subject))
      assert.equal(indexedPhoto({ ...entry, name: name + '?' }, index), undefined)
    }
    if (siteForArticle(entry)) counts.landmark++
    else if (hasPortrait(entry)) counts.portrait++
    else if (photo?.role) counts.related++
    else if (photo) counts.subject++
    else counts.design++
  }
  for (const [cat, index] of indexes) {
    for (const path of Object.keys(index)) assert.ok(seen.has(cat + '/' + path), path)
  }
  t.diagnostic(JSON.stringify(counts))
})

test('Actor covers use only credited portraits, with no landmark fallback', () => {
  for (const entry of all.filter((e) => e.subName.includes('演员'))) {
    assert.equal(siteForArticle(entry), undefined)
    if (hasPortrait(entry)) {
      const media = JSON.parse(
        read('../data/md/' + entry.cat + '/' + entry.sub + '/' + entry.file.replace(/\.md$/, '_media.json')),
      )
      assert.equal(media.name, coverDesign(entry, '').main)
      assert.ok(media.avatar && media.avatarSource && media.avatarCredit)
    } else {
      const photo = indexedPhoto(entry, indexes.get(entry.cat))
      assert.equal(photo?.format, 'portrait', entry.name)
      assert.equal(photo.role, '')
    }
  }
})

test('Similar names and missing images never borrow unrelated covers', async (t) => {
  const photo = (name) => {
    const entry = all.find((e) => e.name === name)
    return indexedPhoto(entry, indexes.get(entry.cat))
  }
  assert.equal(photo('白鲸').subject, 'Moby-Dick')
  assert.notEqual(photo('陆逊 Lu Xun')?.subject, 'Lu Xun')
  assert.equal(photo('霍奇 William Hodge').subject, 'W. V. D. Hodge')
  assert.equal(photo('盗梦空间').role, '导演')
  const film = { cat: 'entertainment', sub: 'movies', subName: '电影', file: 'test.md', name: '长城' }
  assert.equal(siteForArticle(film), undefined)
  assert.equal(coverDesign(film, '').kind, 'cinema')
  assert.equal(coverDesign({ ...film, name: '🏨 勒 Bristol 巴黎酒店' }, '').main, '勒 Bristol 巴黎酒店')
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('offline')
  })
  assert.equal(await loadCover(film), undefined)
})

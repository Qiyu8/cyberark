import { galleryPlate } from './gallery-plates.js'
import { sites } from './atlas.js'

// Only reuse landmark plates for other listings of the very same subject.
const alternateNames = new Map([
  ['科罗西姆竞技场', 'colosseum'],
  ['帕台农神庙', 'parthenon'],
  ['金字塔', 'khufu'],
])
const placeLists = new Set([
  'tourism',
  'travel',
  'geography',
  'cultural-heritageTop50',
  'famous-museumsTop30',
  'architectural-engineering/most-fantastic-castlesTop50',
])
export function siteForArticle(entry) {
  return sites.find(
    (site) =>
      site.source === entry.name ||
      (placeLists.has(entry.sub) &&
        (site.title === entry.name || alternateNames.get(entry.name) === site.key)) ||
      (site.key === 'mona' && entry.sub === 'painting' && entry.name === '蒙娜丽莎 Mona Lisa'),
  )
}

// Names repeat across rankings. Check the ranking, file AND title before showing a photo.
const indexes = new Map()
// Local copies of the public-domain plates listed in covers/art.json.
// Keep the catalog's original source and attribution for the reader and zoom view.
const localPaintings = new Map([
  ['维纳斯的诞生 The Birth of Venus', 'venus'],
  ['呐喊 The Scream', 'scream'],
  ['戴珍珠耳环的少女 Girl with a Pearl Earring', 'pearl'],
  ['夜巡 The Night Watch', 'night-watch'],
  ['拾穗者 The Gleaners', 'gleaners'],
  ['最后的晚餐 The Last Supper', 'supper'],
  ['达·芬奇《蒙娜丽莎》', 'mona'],
])
// Only these companion files contain curated media. Others may be template data.
const portraits = new Map([
  ['World-Top100-Actresses/43_am_yds.md', '艾米·亚当斯（Amy Adams）'],
  ['top-100-male-actors/98_Lei_Jiayin.md', '雷佳音 Lei Jiayin'],
])
export function hasPortrait(entry) {
  return entry.cat === 'entertainment' && portraits.get(entry.sub + '/' + entry.file) === entry.name
}

export async function loadCover(entry, signal) {
  const { cat } = entry
  if (hasPortrait(entry) || siteForArticle(entry) || !/^[a-z]+$/.test(cat)) return
  try {
    if (!indexes.has(cat)) {
      const response = await fetch(new URL('./covers/' + cat + '.json', import.meta.url), { signal })
      if (!response.ok) return
      indexes.set(cat, await response.json())
    }
    const photo = indexedPhoto(entry, indexes.get(cat))
    const local = cat === 'art' && localPaintings.get(entry.name)
    if (local && photo?.format === 'plate' && !photo.role && photo.code === '公有领域')
      photo.src = new URL('./plates/' + local + '.jpg', import.meta.url).href
    if(photo && galleryPlate(entry))photo.src=galleryPlate(entry)
    return photo
  } catch {
    // A failed index request leaves the article's typeset cover intact.
  }
}

export function indexedPhoto(entry, index) {
  const row = index[entry.sub + '/' + entry.file]
  if (!Array.isArray(row) || row[0] !== entry.name) return
  const [, path, credit, code, subject, role, format] = row
  const match = /^(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)(?:\/[^/?#]+)?$/.exec(path)
  if (!match) return
  const host = path.startsWith('thumb/') ? 'thumb' : 'upload'
  const license = /^CC (BY(?:-SA)?) ([\d.]+)(?: ([a-z]+))?$/.exec(code)
  const url = license
    ? 'https://creativecommons.org/licenses/' +
      license[1].toLowerCase() +
      '/' +
      license[2] +
      '/' +
      (license[3] ? license[3] + '/' : '')
    : code === 'CC0'
      ? 'https://creativecommons.org/publicdomain/zero/1.0/'
      : null
  return {
    src: 'https://' + host + '.wikimedia.org/wikipedia/commons/' + path,
    source: 'https://commons.wikimedia.org/wiki/File:' + match[1],
    credit: credit || 'Wikimedia Commons',
    license: url,
    code: code === 'Public domain' ? '公有领域' : code,
    title: role ? role + ' · ' + subject : entry.name,
    role,
    subject,
    format,
  }
}

export function coverDesign(entry, markdown) {
  const { name, cat, sub, subName, file } = entry
  const music =
    (cat === 'entertainment' && sub === 'music' && !file.includes('singers')) || file.includes('piano-pieces')
  const film = /电影|影视|动漫|综艺/.test(subName) || sub === 'movies' || sub === 'film-tv'
  const book = cat === 'literature' || /书籍|童书|文学/.test(subName) || file.includes('scriptures')
  let kind = 'seal'
  if (music) kind = 'record'
  else if (film) kind = 'cinema'
  else if (book) kind = 'book'
  else if (sub === 'games') kind = 'console'
  else if (cat === 'education' || /商学院/.test(subName)) kind = 'school'
  else if (['geography', 'tourism', 'travel', 'accommodation'].includes(sub)) kind = 'compass'
  const title =
    name
      .replace(/^[^\p{L}\p{N}《]+/u, '')
      .replace(/^(?:\d{1,3}[._、]|0\d{1,2} )\s*/u, '')
      .trim() || name
  const split = title.match(/^(.+?)(?:[（(]|\s+)([A-Za-zÀ-ÿ].*?)[）)]?$/u)
  const bilingual = split && /\p{Script=Han}/u.test(split[1]) && !/\p{Script=Han}/u.test(split[2])
  const main = bilingual ? split[1] : title
  const latin = bilingual ? split[2] : ''
  const mark = main.match(/\p{Script=Han}/u)?.[0] || main.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() || '✦'
  const year = markdown.match(
    /(?:上映年份|首映年份|上映日期|发行时间|上线时间|发行日期|建校年份|创建年份|年份|\byear)[ *|:：]+((?:1\d|20)\d\d)/i,
  )?.[1]
  const maker = markdown
    .match(
      /(?:^|\||\*\*| )(?:artist|作曲家?|演唱者|director|导演|作者|诗人|艺术家|创作者|开发商|发行商|乐器|所在城市|地理位置|所在地|城市)[* |：:]+([^\n|*]{1,45})(?:\n|\||\*|$)/im,
    )?.[1]
    .trim()
  const detail = [maker, year]
    .filter((x) => x && !name.includes(x) && !/待补充|不详|未知|https?:|待定/.test(x))
    .join(' · ')
  let hue = 0
  for (const ch of file + name) hue = (hue * 31 + ch.codePointAt(0)) % 360
  return { kind, main, latin, mark, year, detail, hue }
}

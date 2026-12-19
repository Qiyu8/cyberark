// Names repeat across rankings. Check the ranking, file AND title before showing a photo.
const indexes = new Map()
export async function loadCover(entry, signal) {
  const { cat } = entry
  if (!/^[a-z]+$/.test(cat)) return
  try {
    if (!indexes.has(cat)) {
      const response = await fetch(new URL('./covers/' + cat + '.json', import.meta.url), { signal })
      if (!response.ok) return
      indexes.set(cat, await response.json())
    }
    return indexedPhoto(entry, indexes.get(cat))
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
  const music = cat === 'entertainment' && sub === 'music' && !file.includes('singers')
  const film = /电影|影视|动漫|综艺/.test(subName)
  const book = cat === 'literature' || /书籍|童书|文学/.test(subName)
  const kind = music ? 'record' : film ? 'cinema' : book ? 'book' : 'seal'
  const title = name.replace(/^(?:[^\p{L}\p{N}《]+|\d{1,3}[. _、-]+)+/u, '').trim() || name
  const split = title.match(/^(.+?)(?:[（(]|\s+)([A-Za-zÀ-ÿ].*?)[）)]?$/u)
  const bilingual = split && /\p{Script=Han}/u.test(split[1])
  const main = bilingual ? split[1] : title
  const latin = bilingual ? split[2] : ''
  const mark = main.match(/\p{Script=Han}/u)?.[0] || main.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() || '✦'
  const year = markdown.match(
    /(?:上映年份|首映年份|上映日期|年份|发行时间|year)[ *|:：]+((?:18|19|20)\d\d)/i,
  )?.[1]
  const maker = markdown
    .match(
      /(?:^|\||\*\*| )(?:artist|作曲|演唱者|director|导演|作者|艺术家|创作者)[* |：:]+([^\n|*]{1,45})(?:\n|\||\*|$)/im,
    )?.[1]
    .trim()
  const detail = [maker, year].filter((x) => x && !name.includes(x)).join(' · ')
  let hue = 0
  for (const ch of name) hue = (hue * 31 + ch.codePointAt(0)) % 360
  return { kind, main, latin, mark, year, detail, hue }
}

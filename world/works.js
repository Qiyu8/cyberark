import { directLinks } from './work-links.js'

function clean(value) {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~]/g, ' ')
    .replace(/^[^\p{L}\p{N}《]+/u, '')
    .replace(/^\d{1,3}[.、\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
}
function kindOf(cat, sub, file) {
  if (cat === 'entertainment') {
    if (/actors|actresses|^film-tv$|^movies$|Animation-Movies/i.test(sub)) return 'film'
    if (sub === 'music') return 'song'
    if (/Books/i.test(sub)) return 'book'
    if (sub === 'games') return 'game'
  }
  if (
    cat === 'literature' ||
    ['philosophy', 'psychology', 'literary-award-winners', 'World-Top100-Military-Leaders'].includes(sub)
  )
    return 'book'
  if (cat === 'culture' && sub === 'art') {
    if (file.startsWith('music/')) return 'song'
    if (file.startsWith('comics/')) return 'book'
    if (file.startsWith('painting/')) return 'art'
  }
  if (
    (cat === 'art' &&
      [
        'top-artistsTop100',
        'painting',
        'photography',
        'sculpture',
        'architectural-art',
        'auction-masterpieces',
        'classical-art',
      ].includes(sub)) ||
    sub === 'architectural-engineering'
  )
    return 'art'
}

export function worksFor({ cat, sub, file = '' }, markdown) {
  const kind =
    kindOf(cat, sub, file) ||
    (/^#{2,}\s*(?:代表作|主要作品|主要著作|代表著作)/m.test(markdown) && markdown.includes('《')
      ? 'book'
      : null)
  if (!kind) return []
  const lines = markdown.split(/\r?\n/)
  const heading = clean(lines.find((l) => /^#\s/.test(l)) || '')
  const field = (key) =>
    clean(
      markdown.match(
        new RegExp('^(?:\\|\\s*|[-* ]*)[*]*(?:' + key + ')[*]*\\s*(?:[:：]|\\|)[* ]*([^|\\n]+)', 'mi'),
      )?.[1] || '',
    )
  const self =
    (kind === 'film' &&
      (sub === 'movies' ||
        sub.includes('Animation-Movies') ||
        (sub === 'film-tv' && !file.startsWith('entities/')))) ||
    (kind === 'song' && !/^(top-latin-singersTop100|entities)\//.test(file)) ||
    (kind === 'book' &&
      (['novels', 'children-literature', 'poetry', 'top-50-brain-teaser-books'].includes(sub) ||
        file.startsWith('representative-works/') ||
        /Books/i.test(sub))) ||
    (kind === 'art' && ['painting', 'sculpture', 'auction-masterpieces'].includes(sub)) ||
    kind === 'game'
  const owner = self
    ? field('作者|原著作者|艺术家|画家|作曲家|歌手|artist|演唱者|开发商|导演')
    : heading.split(/[（(]/)[0].trim()
  const output = new Map()
  function add(raw, year = '') {
    let title = raw.trim().replace(/^《(.+)》$|^「(.+)」$|^“(.+)”$/, '$1$2$3')
    if (!self) title = title.replace(/\s*[（(]\d{3,4}年?[）)].*$/, '').trim()
    if (
      !title ||
      title.length > 110 ||
      /^(?:无$|不详$|未知$|暂无|无著作流传|待填写|作品名称|代表作|主要著作详见|众多标志性|国际建筑大奖|建筑理念影响|[-—\s]+$)/.test(
        title,
      )
    )
      return
    const key = title.toLowerCase().replace(/\s/g, '')
    const item = output.get(key) || { title, kind, owner, self, year: '' }
    if (year) item.year = year.match(/(?:1[0-9]|20)\d{2}/)?.[0] || item.year
    output.set(key, item)
  }
  if (self) {
    const title =
      field('中文名|中文名称|曲目名称|书名|歌曲名称|影片名称|title_cn') || field('title') || heading
    add(title, field('首映年份|上映年份|上映时间|年份|year'))
    return [...output.values()]
  }
  const quoted = (text) => Array.from(text.matchAll(/《([^》\n]+)》/g), (m) => m[1])
  function names(text, year) {
    const titles = quoted(text)
    if (titles.length) titles.forEach((t) => add(t, year))
    else for (const t of text.split(/、|，|；|;|,\s+/)) add(t.trim(), year)
  }
  let section = 0,
    col = -1,
    yearCol = -1
  for (const raw of lines) {
    const line = raw.trim().replace(/\*\*/g, '')
    if (/^#{2,}\s/.test(line)) {
      const level = line.indexOf(' ') > 0 ? line.indexOf(' ') : line.match(/^#+/)[0].length
      if (/^#{2,}\s*(?:代表作|主要作品|代表著作|主要著作|代表歌曲)/.test(line)) section = level
      else if (level <= section) section = 0
      else if (section) quoted(line).forEach((t) => add(t))
      col = yearCol = -1
      continue
    }
    if (line.startsWith('|')) {
      const cells = line
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((v) => v.trim())
      if (/^(?:代表作品?|主要作品|代表著作|主要著作|代表歌曲)$/.test(cells[0]) && cells[1]) names(cells[1])
      if (!section || /^\s*:?-+/.test(cells[0])) continue
      const index = cells.findIndex((v) =>
        /^(?:作品|作品名称|名称|著作名称|书名|电影|曲名|片名|著作)$/.test(v),
      )
      if (index >= 0) {
        col = index
        yearCol = cells.findIndex((v) => v.includes('年份'))
      } else if (col >= 0 && cells[col] && (cat !== 'military' || cells[col].includes('《')))
        names(cells[col], cells[yearCol])
    } else if (section && /^(?:>|[-+*]|\d+\.)\s*/.test(line)) {
      const value = line.replace(/^(?:>|[-+*]|\d+\.)\s*/, '')
      if (value.includes('《') || kind === 'song' || (kind === 'art' && /（\d{4}|、/.test(value)))
        names(value)
    } else if (/(?:代表作|主要作品|代表著作|主要著作)/.test(line)) {
      for (const sentence of line.split(/[。！？]/)) {
        if (/代表作|主要作品|代表著作|主要著作/.test(sentence)) quoted(sentence).forEach((t) => add(t))
      }
    }
  }
  return [...output.values()]
}

export function linksFor(work) {
  const { kind, title, owner, year } = work
  const query = encodeURIComponent([title, kind === 'film' ? year || owner : owner].filter(Boolean).join(' '))
  const direct = directLinks(work)
  const search = {
    film: ['腾讯视频搜片', 'https://v.qq.com/x/search/?q=' + query],
    song: ['网易云搜歌', 'https://music.163.com/#/search/m/?s=' + query + '&type=1'],
    book: ['微信读书搜书', 'https://weread.qq.com/web/search/books?keyword=' + query],
    art: ['Google 艺术搜索', 'https://artsandculture.google.com/search?q=' + query],
    game: ['Steam 搜索', 'https://store.steampowered.com/search/?term=' + encodeURIComponent(title)],
  }
  const links = direct.map(([label, url]) => ({ label, url, direct: true }))
  if (!links.length || kind === 'film' || kind === 'song' || kind === 'book') {
    const [label, url] = search[kind]
    links.push({ label, url, direct: false })
  }
  if (kind === 'book' && !links.some((l) => l.label.includes('购书')))
    links.push({ label: '京东搜纸书', url: 'https://search.jd.com/Search?keyword=' + query, direct: false })
  if (kind === 'film' && !direct.length)
    links.push({
      label: '京东搜影碟',
      url: 'https://search.jd.com/Search?keyword=' + encodeURIComponent(title + ' 电影 蓝光'),
      direct: false,
    })
  if (kind === 'song')
    links.push({
      label: '京东搜唱片',
      url: 'https://search.jd.com/Search?keyword=' + query + '%20CD',
      direct: false,
    })
  return links
}

export function workShelf(entry, markdown) {
  const works = worksFor(entry, markdown)
  if (!works.length) return null
  const node = (tag, text) => {
    const el = document.createElement(tag)
    if (text) el.textContent = text
    return el
  }
  const shelf = node('section')
  shelf.className = 'work-shelf'
  const heading = node('div', works[0].self ? '体验这部作品' : '探索代表作')
  heading.append(node('small', works.length + ' 项'))
  shelf.append(heading)
  const more = node('details')
  const limit = 5
  more.append(node('summary', '查看其余 ' + (works.length - limit) + ' 项'))
  works.forEach((work, i) => {
    const row = node('div')
    row.className = 'work-row'
    const title = node('strong', work.title)
    if (work.year) title.append(node('small', work.year))
    const actions = node('div')
    for (const { label, url, direct } of linksFor(work)) {
      const link = node('a', label + ' ↗')
      link.href = url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.title = new URL(url).hostname
      if (direct) link.className = 'work-direct'
      actions.append(link)
    }
    row.append(title, actions)
    ;(i < limit ? shelf : more).append(row)
  })
  if (works.length > limit) shelf.append(more)
  const hint = shelf.querySelector('.work-direct')
    ? '深色按钮直达作品页，其余为平台搜索。'
    : '仅提供平台搜索，未确认上架。'
  shelf.append(node('small', hint + '可用地区、版本及价格以平台为准。'))
  return shelf
}

import { exhibits } from './exhibits.js'
import { workShelf } from './works.js'
import { credits } from './credits.js'
import { coverDesign, siteForArticle } from './covers.js'

const expand =
  '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>'
const viewer = document.getElementById('viewer')
function el(tag, cls, text) {
  const item = document.createElement(tag)
  if (cls) item.className = cls
  if (text) item.textContent = text
  return item
}
function external(text, url) {
  const a = el('a', '', text)
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  return a
}
function attribution(key) {
  const [file, name, code] = credits[key]
  const row = el('div', 'photo-credit')
  row.append(external(name, 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(file)))
  if (code === 'pd') row.append(' · 公有领域')
  else if (code === 'cc0')
    row.append(' · ', external('CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'))
  else {
    const license = code.startsWith('sa') ? 'by-sa' : 'by'
    const version = Number(code.slice(2)).toFixed(1)
    row.append(
      ' · ',
      external(
        'CC ' + license.toUpperCase() + ' ' + version,
        'https://creativecommons.org/licenses/' + license + '/' + version + '/',
      ),
    )
  }
  return row
}
function photoCredit({ key, src, source, credit, license, code }) {
  if (key) return attribution(key)
  const row = el('div', 'photo-credit')
  row.append(external(credit || '原文图片来源', source || src))
  if (license) row.append(' · ', external(code, license))
  else if (code) row.append(' · ', code)
  return row
}
function preview(plates, index) {
  const picture = viewer.querySelector('img')
  const caption = viewer.querySelector('figcaption')
  const single = plates.length === 1
  function display(n) {
    index = (n + plates.length) % plates.length
    const { key, title, src } = plates[index]
    picture.referrerPolicy = 'no-referrer'
    picture.src = src || 'world/plates/' + key + '.jpg'
    picture.alt = title
    caption.replaceChildren(index + 1 + ' / ' + plates.length + '　' + title, photoCredit(plates[index]))
  }
  display(index)
  viewer.querySelectorAll('[data-step]').forEach((button) => {
    button.hidden = single
    button.onclick = () => display(index + Number(button.dataset.step))
  })
  viewer.onkeydown = (e) => {
    if (e.key === 'ArrowRight') display(index + 1)
    if (e.key === 'ArrowLeft') display(index - 1)
  }
  viewer.onclick = (e) => {
    if (e.target === viewer || e.target.closest('[data-dismiss]')) viewer.close()
  }
  viewer.showModal()
}
function photo(plates, index) {
  const { key, title, src } = plates[index]
  const button = el('button', 'plate')
  button.setAttribute('aria-label', '放大查看' + title)
  const img = el('img')
  if (src) {
    button.hidden = true
    img.onload = () => {
      if (img.naturalWidth < 200) return
      plates[index].loaded = true
      button.hidden = false
    }
  }
  if (plates[index].format === 'plate' && /\.svg|logo|seal[_\-.]|emblem/i.test(src)) img.classList.add('logo')
  img.referrerPolicy = 'no-referrer'
  img.src = src || 'world/plates/' + key + '.jpg'
  img.alt = title
  const symbol = el('span', 'enlarge')
  symbol.innerHTML = expand
  button.append(img, symbol)
  button.onclick = () => {
    const available = plates.filter((plate) => plate.key || plate.loaded)
    preview(available, available.indexOf(plates[index]))
  }
  return button
}

function entityCover(page, entry, media, cover, markdown) {
  const actor =
    entry.cat === 'entertainment' && ['World-Top100-Actresses', 'top-100-male-actors'].includes(entry.sub)
  const { kind, main, latin, mark, year, detail, hue } = coverDesign(entry, markdown)
  const hero = el('div', 'cover edition' + (actor ? ' actor' : ''))
  const label = el('div', 'cover-text')
  hero.style.setProperty('--hue', hue)
  label.append(
    el('span', 'folio', actor ? '光影档案　/　演员' : entry.catName + '卷　/　' + entry.subName),
    el('h1', '', main),
  )
  if (latin) label.append(el('div', 'latin', latin))
  if (detail && !actor && !cover?.role) label.append(el('div', 'byline', detail))

  // The designed cover remains visible until an image for this exact entry has loaded.
  const motif = el('div', 'motif ' + kind)
  motif.setAttribute('aria-hidden', 'true')
  motif.append(el('span', '', kind === 'cinema' && year ? year : mark))
  hero.append(motif)
  const plates = []
  const https = (url) => URL.canParse(url) && new URL(url).protocol === 'https:'
  if (!actor || media?.name !== main || !https(media.avatarSource)) media = null
  if (media?.avatar) {
    cover = {
      title: main,
      src: media.avatar,
      source: media.avatarSource,
      credit: media.avatarCredit,
      license: https(media.avatarLicense) ? media.avatarLicense : null,
      code: media.avatarLicense ? 'CC BY-SA 4.0' : null,
      format: 'portrait',
    }
  }
  if (cover) {
    plates.push(cover)
    hero.dataset.format = cover.format
    hero.append(photo(plates, 0))
    if (cover.role) label.append(el('div', 'byline', cover.title))
  }
  hero.append(label)
  page.append(hero)
  const stills = el('div', 'stills')
  for (const film of Array.isArray(media?.gallery) ? media.gallery : []) {
    if (!https(film?.url) || !https(film.source) || !film.caption) continue
    const info = [film.year, film.role].filter(Boolean).join(' · ')
    const title = '《' + film.caption + '》 ' + info
    plates.push({ title, src: film.url, source: film.source, credit: film.credit })
    const figure = el('figure', 'detail')
    const caption = el('figcaption')
    caption.append(el('strong', '', film.caption), el('span', '', info), external('　片方页面', film.source))
    figure.append(photo(plates, plates.length - 1), caption)
    stills.append(figure)
  }
  if (stills.childElementCount) {
    const section = el('section', 'filmography')
    section.append(el('div', 'section-rule', '代表作剧照'), stills)
    page.append(section)
  }
  return plates
}

export function exhibitPage(entry, body, media, cover, markdown) {
  const site = siteForArticle(entry)
  const page = document.createDocumentFragment()
  const plates = site ? exhibitCover(page, site) : entityCover(page, entry, media, cover, markdown)
  const copy = el('div', 'manuscript')
  body.querySelector('h1')?.remove()
  // Original lead images include placeholders and syndicated stock photos. Never promote them.
  const lead = body.querySelector('img')
  body.querySelectorAll('img').forEach((img) => {
    if (
      site ||
      img.src === lead.src ||
      /(?:example\.com|unsplash\.com|doubanio\.com|Wikipedia-logo)/i.test(img.src)
    )
      img.remove()
  })
  body.querySelectorAll('p').forEach((p) => {
    if (!p.textContent.trim() && !p.querySelector('img')) p.remove()
  })
  body.querySelectorAll('hr').forEach((hr) => hr.remove())
  body.querySelectorAll('h2').forEach((h) => {
    if (!h.nextElementSibling || h.nextElementSibling.matches('h2')) h.remove()
  })
  const shelf = workShelf(entry, markdown)
  if (shelf) copy.append(shelf)
  copy.append(el('div', 'section-rule', '方舟原文'), body)
  if (plates.length) {
    const foot = el('footer', 'sources')
    foot.append(el('div', 'section-rule', site ? '图片来源 · Wikimedia Commons' : '图片来源'))
    for (const plate of plates) foot.append(el('strong', '', plate.title), photoCredit(plate))
    copy.append(foot)
  }
  page.append(copy)
  return page
}

function exhibitCover(page, site) {
  const hero = el('div', 'cover')
  const label = el('div', 'cover-text')
  const [english, place, subject, guide, main, second] = exhibits[site.key]
  const plates = [
    { key: site.key, title: main },
    { key: site.key + '-detail', title: second },
  ]
  if (site.key === 'palace') plates.reverse()
  const front = plates[0].key
  hero.dataset.plate = front
  if (['mona', 'caesar', 'athena', 'rosetta', 'socrates', 'eiffel'].includes(front)) {
    hero.classList.add('portrait')
    hero.style.setProperty(
      '--cover',
      'url("' + new URL('./plates/' + front + '.jpg', import.meta.url).href + '")',
    )
  }
  label.append(
    el('span', 'folio', site.category + '　/　' + place),
    el('h1', '', site.title),
    el('div', 'latin', english),
  )
  hero.append(photo(plates, 0), label)
  const guideBox = el('aside', 'observation')
  const note = el('div', '')
  note.append(el('span', 'folio', '观察指南'), el('h2', '', subject), el('p', '', guide))
  const detail = el('figure', 'detail')
  detail.append(photo(plates, 1), el('figcaption', '', plates[1].title))
  guideBox.append(note, detail)
  page.append(hero, guideBox)
  return plates
}

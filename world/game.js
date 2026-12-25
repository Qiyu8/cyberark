import { entrances } from './rank-towns.js'
import { townGuide, chat } from './town-ui.js'
import { riverX } from './town-valleys.js'
import { createSound } from './sound.js?v=labs1'
import { islands, sites } from './atlas.js'
import { createScene } from './scene.js?v=halls1'
import { labs, labFor, labResults, labCaption, interactiveExhibit } from './labs.js?v=arcade1'
import { relatedSection } from './relations.js'
import { createCatalog, topics, SHORE, SIZE } from './districts.js?v=halls1'
import { exhibitPage } from './gallery.js?v=works1'
import { hasPortrait, loadCover } from './covers.js?v=labs1'

const $ = (id) => document.getElementById(id)
const icons = {
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  book: 'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14',
  muted: 'M11 4L5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',
  sound: 'M11 4L5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3.1 3.1 0 1 1 5 2.6Q12 13 12 14m0 3h.02',
  close: 'M5 5l14 14M19 5 5 19',
  arrow: 'M9 5l7 7-7 7',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  mouse: 'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',
  flag: 'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
  check: 'M4 12l5 5L20 6',
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  temple: 'M2 9l10-6 10 6zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  pyramid: 'M2 20 12 3l10 17zm10-17 3 17',
  palace: 'M4 10q5-1 8-7 3 6 8 7zM2 16l5-4m10 0 5 4H2m4 1v4h12v-4M12 3V1',
  arena: 'M3 21V8Q8 3 21 3v18zM3 14q10-5 18-5M7 20v-4m5 4v-5m5 5v-6',
  tower: 'M3 22Q11 12 12 2q1 10 9 20M7 22q5-9 10 0M6 16h12M9 10h6',
  share: 'M9 8l4-5 4 5m-4-5v12M8 10H4v11h16V10h-3',
  save: 'M6 3h12v18l-6-4-6 4z',
  link: 'M13 4h7v7m0-7L10 14M9 5H4v15h15v-5',
}
function icon(key, size = 22, fill = 'none') {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`
}
for (const id of ['map', 'book', 'help', 'close', 'mouse'])
  $(id).innerHTML = icon(id, id === 'mouse' ? 18 : 22)
const panel = $('panel'),
  content = $('content'),
  canvas = $('world')
let game
try {
  game = createScene(canvas)
} catch (err) {
  $('loading').innerHTML =
    '<div>当前无法启动 3D，可体验图文路线。<br><a href="index.html">返回赛博方舟 →</a></div>'
  $('loading').firstChild.prepend($('paris'))
  for (const el of document.querySelectorAll('body > :not(dialog,#loading)')) el.inert = true
  console.warn(err)
}
let catalog, region, currentCourt
try {
  const res = await fetch('data/world-catalog.json?v=quiz2')
  if (!res.ok) throw Error(res.status)
  catalog = createCatalog(await res.json())
} catch (err) {
  console.error('展区目录不可用', err)
  $('district').hidden = true
}
const storageKey = 'cyberark.world.v1'
let data = {}
let writable = true
try {
  const raw = localStorage.getItem(storageKey)
  const old = raw === null ? {} : JSON.parse(raw)
  if (
    !old ||
    typeof old !== 'object' ||
    Array.isArray(old) ||
    ['seals', 'stamps', 'favorites', 'finds'].some((k) => k in old && !Array.isArray(old[k]))
  )
    throw Error('旧档格式异常')
  data = old
} catch {
  writable = false
}
const met = new Set(Array.isArray(data.met) ? data.met : [])
const stamps = new Set(Array.isArray(data.stamps) ? data.stamps : [])
const seals = new Set(Array.isArray(data.seals) ? data.seals : [])
const favorites = new Set(Array.isArray(data.favorites) ? data.favorites : [])
const islandFor = (id) => islands.find((i) => i.id === id)
const siteFor = (key) => sites.find((s) => s.key === key)
const count = (i) => i.sites.filter((s) => stamps.has(s.key)).length
let island, near, guide, notice, labels, entries
const finds = Array.isArray(data.finds) ? data.finds : []
let treasure
const keys = new Set(),
  stick = { x: 0, y: 0 }
function toast(msg) {
  clearTimeout(notice)
  $('toast').textContent = msg
  $('toast').hidden = false
  notice = setTimeout(() => ($('toast').hidden = true), 2600)
}
function save() {
  if (!writable) return toast('原存档不可用，已暂停写入旧版印记和收藏')
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({
        finds,
        met: [...met],
        seals: [...seals],
        stamps: [...stamps],
        favorites: [...favorites],
        island: island.id,
      }),
    )
  } catch {
    toast('本地存储不可用，进度仅在本次游玩中有效')
  }
}
const tone = createSound($('sound'), icon, toast)
function progress() {
  const n = count(island)
  $('quest').innerHTML =
    `<div class="row">${icon('flag', 18)}<strong>${n === 3 ? '精品已集齐' : '精品任务'}</strong>${icon('arrow', 15)}</div>
    <p>${n === 3 ? '前往下一座岛' : '收集文明印记'}<em>${n} / 3</em></p><div class="track">${island.sites.map((_, i) => '<i class="' + (i < n ? 'filled' : '') + '"></i>').join('')}</div>`
  labels.forEach((el, i) => {
    const site = island.sites[i],
      done = stamps.has(site.key)
    el.innerHTML = icon(done ? 'check' : i === 0 ? island.model : i === 1 ? 'star' : 'book', 16) + site.title
    el.classList.toggle('done', done)
  })
}
function stop() {
  keys.clear()
  stick.x = stick.y = 0
  $('stick').firstElementChild.style.transform = ''
  game?.cancel()
  guide = null
}
function enter(i) {
  if (
    location.hash &&
    (siteFor(location.hash.slice(1)) || catalog?.byKey.get(location.hash.slice(1)))?.island !== i.id
  )
    history.replaceState(null, '', location.pathname + location.search)
  stop()
  island = i
  region = catalog?.regions[i.id]
  game.enter(i.model, region)
  currentCourt = null
  near = null
  $('location').innerHTML = `<small>${icon('pin', 17)}${i.era} · ${i.region}</small><b>${i.name}</b>`
  $('labels').replaceChildren()
  labels = i.sites.map((s) => {
    const el = document.createElement('button')
    el.className = 'tag'
    el.onclick = () => approach(s)
    $('labels').append(el)
    return el
  })
  refreshTreasure()
  if (region) updateDistrict()
  progress()
  save()
  tone([330, 440, 554])
}
let tour, panelEntry
function open(title, eyebrow, html) {
  stop()
  panel.classList.remove('directory', 'paris-panel', 'ocean-panel')
  panelEntry = null
  content.innerHTML = `<div class="eyebrow">${eyebrow}</div><h2 id="panelTitle">${title}</h2>${html}`
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
}
$('close').onclick = () => panel.close()
panel.onclick = (e) => {
  if (e.target === panel) panel.close()
}
function place(symbol, name, detail, right = '', done = false) {
  return `<button class="row place ${done ? 'complete' : ''}"><i class="icon">${icon(symbol)}</i><span>${name}<small>${detail}</small></span>${right}${icon('arrow', 16)}</button>`
}
function renderMap() {
  if (!panel.open || !panel.classList.contains('ocean-panel')) return
  const points = game.overview(islands, islands.indexOf(island))
  content.querySelectorAll('.isle').forEach((button, i) => {
    const { x, y, size } = points[i]
    button.style.left = x + 'px'
    button.style.top = y + 'px'
    button.style.setProperty('--size', size + 'px')
  })
}
window.addEventListener('resize', renderMap)
function map() {
  open(
    '群岛全景',
    '文明群岛　/　' + stamps.size + ' 枚印记',
    `
    <div class="sea-tools"><button id="seaList">岛屿列表</button>${catalog ? '<button id="seaSearch">搜索典藏</button>' : ''}</div>
    ${islands
      .map(
        (
          i,
        ) => `<button class="isle" aria-current="${i === island}" aria-label="${i === island ? '返回' : '前往'}${i.name}">
       <span><strong>${i === island ? '◆ ' : ''}${i.name}</strong><small>${topics[i.id]}　·　${count(i)}/3</small></span>
       ${i === island ? '<em>当前位置</em>' : ''}
    </button>`,
      )
      .join('')}
    <div class="sea-foot"><span>选择岛屿即可抵达</span><button id="seaBack">返回探索　↩</button></div>`,
  )
  panel.classList.add('ocean-panel')
  $('seaList').onclick = islandList
  if (catalog) $('seaSearch').onclick = () => directory()
  $('seaBack').onclick = () => panel.close()
  content.querySelectorAll('.isle').forEach((button, i) => {
    button.onclick = () => {
      panel.close()
      if (islands[i] !== island) {
        enter(islands[i])
        toast('已抵达 · ' + island.name)
      }
    }
  })
  renderMap()
}
function islandList() {
  open(
    '岛屿列表',
    '自由航行 · ' + stamps.size + ' / ' + sites.length + ' 枚印记',
    '<button id="backToSea" class="btn across">返回群岛全景</button>' +
      islands
        .map((i) =>
          place(
            i.model,
            i.name,
            (catalog
              ? topics[i.id] + ' · ' + catalog.regions[i.id].items.length.toLocaleString() + ' 展位'
              : i.era + ' · ' + i.region) +
              (i === island ? ' · 当前位置' : '') +
              (finds.some((f) => f.day === dayKey && f.id === i.id) ? ' · 晶石已取' : ''),
            count(i) + ' / 3',
            count(i) === 3,
          ),
        )
        .join('') +
      (catalog
        ? '<button class="btn across" id="directoryMap">全群岛典藏 · ' +
          catalog.all.length.toLocaleString() +
          ' 条</button><p>各岛按主题布展。穿过主岛南桥，或选择展位直接抵达。</p>'
        : ''),
  )
  $('backToSea').onclick = map
  if (catalog) $('directoryMap').onclick = () => directory()
  content.querySelectorAll('.place').forEach(
    (b, j) =>
      (b.onclick = () => {
        panel.close()
        enter(islands[j])
        toast('已抵达 · ' + island.name)
      }),
  )
}
$('map').onclick = $('radar').onclick = map
function list(mode = 'all') {
  const local = mode === 'local',
    fav = mode === 'fav'
  const items = local ? island.sites : sites.filter((s) => !fav || favorites.has(s.key))
  open(
    local ? island.name : '文明图鉴',
    local
      ? '探索任务 · ' + count(island) + ' / 3'
      : '已收集 ' + stamps.size + ' / ' + sites.length + ' 枚文明印记',
    (local
      ? '<p>' + island.description + '</p>'
      : `<div class="tabs"><button aria-pressed="${!fav}" id="all">全部印记</button><button aria-pressed="${fav}" id="fav">收藏 · ${favorites.size}</button><button id="daily">每日寻宝</button></div>`) +
      (items
        .map((s) =>
          place(
            stamps.has(s.key) ? 'check' : islandFor(s.island).model,
            s.title,
            islandFor(s.island).name +
              ' · ' +
              s.category +
              ' · ' +
              (stamps.has(s.key) ? '已收集' : '前往探索'),
            favorites.has(s.key) ? icon('save', 17, 'currentColor') : '',
            stamps.has(s.key),
          ),
        )
        .join('') || '<p>靠近地标，打开故事，点击「收藏」保存喜欢的展品。</p>') +
      (local ? '<button class="btn primary" style="width:100%" id="next">查看群岛地图</button>' : '') +
      (catalog
        ? '<button id="openCollection" class="btn across">' +
          (fav
            ? '查看展区收藏 · ' + [...favorites].filter((key) => catalog.byKey.has(key)).length
            : '展区印记 · ' + seals.size + ' / ' + catalog.all.length) +
          '</button>'
        : ''),
  )
  if (tour && !local) {
    const btn = document.createElement('button')
    btn.className = 'btn across trip-open'
    btn.textContent = '巴黎卡册 · 我的展览　›'
    btn.onclick = tour.album
    content.querySelector('.tabs').after(btn)
  }
  if (catalog) {
    $('openCollection').onclick = () => directory(fav ? 'fav' : seals.size ? 'won' : 'all')
    if (!local) {
      const button = document.createElement('button')
      button.className = 'btn primary across'
      button.textContent = '互动展馆　›'
      button.onclick = () => directory('labs')
      content.querySelector('.tabs').after(button)
    }
  }
  if (local) $('next').onclick = map
  else {
    $('all').onclick = () => list()
    $('fav').onclick = () => list('fav')
    $('daily').onclick = daily
  }
  content.querySelectorAll('.place').forEach(
    (b, j) =>
      (b.onclick = () => {
        const s = items[j]
        if (!local && (stamps.has(s.key) || favorites.has(s.key))) return detail(s)
        panel.close()
        if (island.id !== s.island) enter(islandFor(s.island))
        approach(s)
      }),
  )
}
$('quest').onclick = () =>
  currentCourt ? directory('all', currentCourt.group) : count(island) === 3 ? map() : list('local')
$('book').onclick = () => list()
function help() {
  open(
    '探险手册',
    '赛博方舟 · 文明群岛',
    `
    <h3>找到金色菱形</h3><p>点击地标名称自动走近，或自己走到附近按 E。观察建筑，读完故事后答题，即可获得印记。答错可以重试。</p>
    <h3>自由漫游</h3><p>用 WASD、方向键或左下摇杆移动，按住 Shift 奔跑。长按空格或触屏飞行键升空，拖动调整俯角，按 V 俯瞰全岛，松开飞行键自动降落。拖动画面转动视角，滚轮调整远近。也可以点地面行走。</p>
    <h3>走进榜单小镇</h3><p>穿过南桥或点击「进入城镇」。按 T 打开城镇名录，选择岛屿、榜单和街区。小地图上青色圆点是居民。点击绿色名字自动走近，或靠近按 E 交谈，听听他们推荐的词条。沿街找桥过河，到任一门前按 E 进馆，馆内可以切换展厅，按 Esc 返回街道，走近展台按 E 阅读、答题、收藏。按 F 搜索全部词条。</p>
    <h3>互动展馆</h3><p>按 J 打开图鉴，进入「互动展馆」。可以浏览历史、放大名画、试听乐曲、切换文学视角、做实验或试玩游戏。点「退出试玩」可回到原文，点「去展台」前往新地点。</p>
    <h3>每日寻宝</h3><p>每座岛每天有一颗蓝色晶石。跟随小地图上的蓝点走近晶石，拾取一条方舟典藏。在图鉴的「每日寻宝」中随时回顾。</p>
    <h3>启程与收藏</h3><p>按 M 或点击小地图俯瞰五座岛屿。选岛直接抵达，再按 M 返回原处。J 查看图鉴。进度保存在当前浏览器。</p>
    <a href="index.html" class="btn">返回赛博方舟 ${icon('link', 17)}</a>`,
  )
}
$('help').onclick = help

// Keep the underlying quiz or journal mounted while the reader owns focus.
const reader = $('reader')
const article = $('article')
function stopPreview() {
  article.querySelector('[data-exhibit]')?.stopPlayback?.()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopPreview()
})
let reading, currentEntry
const trail = []
function readerBar(entry) {
  currentEntry = entry
  const previous = trail.at(-1)
  $('readerTitle').textContent = previous ? entry.name : '方舟典藏　/　' + entry.subName
  $('readerBack').title = previous ? '回到' + previous.entry.name : '返回展品'
  $('readerClose').hidden = !previous
  $('readerVisit').hidden = (!previous && !panel.classList.contains('directory')) || !game || !entry.court
  $('readerLinks').hidden = !article.querySelector('[data-relations]')
}
function followRelation(target) {
  // Keep the live controls so going back also restores a visitor's experiment.
  trail.push({
    entry: currentEntry,
    top: article.scrollTop,
    focus: document.activeElement,
    nodes: [...article.childNodes],
  })
  // Bound retained media and controls on long journeys.
  if (trail.length > 8) {
    const older = trail.at(-9)
    older.nodes = older.focus = null
  }
  $('readerBack').focus()
  readArticle(target)
}
$('readerBack').onclick = () => {
  stopPreview()
  const previous = trail.pop()
  if (!previous) return reader.close()
  reading?.abort()
  if (!previous.nodes) return readArticle(previous.entry, previous.top)
  article.removeAttribute('aria-busy')
  article.replaceChildren(...previous.nodes)
  readerBar(previous.entry)
  article.scrollTop = previous.top
  previous.focus?.focus({ preventScroll: true })
}
$('readerClose').onclick = () => reader.close()
$('readerVisit').onclick = () => {
  const target = currentEntry
  reader.close()
  visit(target, true)
}
$('readerLinks').onclick = () => {
  const section = article.querySelector('[data-relations]')
  section?.scrollIntoView({ block: 'start' })
  section?.querySelector('button')?.focus({ preventScroll: true })
}
reader.onclick = (event) => {
  if (event.target === reader) reader.close()
}
reader.onclose = () => {
  if (reader.open) return
  stopPreview()
  reading?.abort()
  trail.length = 0
  currentEntry = null
  article.replaceChildren()
}

function articleBody(markdown, base, entry, media, cover) {
  const template = document.createElement('template')
  const body = markdown.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, '')
  template.innerHTML = marked.parse(body)
  // Only admit reading elements and safe URLs into the live game document.
  const allowed = new Set(
    'h1 h2 h3 h4 h5 h6 p br hr strong em b i del ul ol li table thead tbody tr th td blockquote pre code sup sub a img'.split(
      ' ',
    ),
  )
  for (const node of template.content.querySelectorAll('*')) {
    if (!allowed.has(node.localName) || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') {
      node.replaceWith(document.createTextNode(node.textContent))
      continue
    }
    const url = node.getAttribute(node.localName === 'img' ? 'src' : 'href')
    const alt = node.getAttribute('alt')
    for (const attr of [...node.attributes]) node.removeAttribute(attr.name)
    if (!url || !URL.canParse(url, base)) continue
    const target = new URL(url, base)
    if (!['http:', 'https:'].includes(target.protocol)) continue
    if (node.localName === 'img') {
      if (target.hostname === 'example.com') {
        node.remove()
        continue
      }
      if (target.hostname === 'upload.wikimedia.org' && target.pathname.includes('/thumb/')) {
        target.pathname = target.pathname.replace(/\/\d+px-([^/]+)$/, '/960px-$1')
      }
      node.alt = alt || ''
      node.loading = 'lazy'
      node.onerror = () => node.remove()
      node.src = target.href
    } else if (node.localName === 'a') {
      node.href = target.href
      node.target = '_blank'
      node.rel = 'noopener noreferrer'
    }
  }
  const page = exhibitPage(entry, template.content, media, cover, markdown)
  try {
    const exhibit = interactiveExhibit(entry, markdown, catalog, followRelation)
    if (exhibit) page.querySelector('.manuscript').before(exhibit)
  } catch (error) {
    console.warn('互动展品暂不可用', error)
  }
  const related = catalog && relatedSection(entry, catalog, followRelation)
  if (related) {
    related.dataset.relations = ''
    page.append(related)
  }
  return page
}

async function articleMedia(entry, url, signal) {
  if (!hasPortrait(entry)) return
  try {
    const response = await fetch(url.replace(/\.md$/, '_media.json'), { signal })
    if (!response.ok) return
    const media = await response.json()
    const avatar = new URL(media.avatar, url)
    if (avatar.protocol === 'https:' || avatar.origin === location.origin) {
      return { ...media, avatar: avatar.href }
    }
  } catch {
    // Optional metadata must never prevent reading the article.
  }
}

function sourcePath(entry) {
  return buildMdPath(entry.cat, entry.sub, entry.file).split('/').map(encodeURIComponent).join('/')
}

async function previewText(item, node, challenge) {
  try {
    const response = await fetch(sourcePath(item))
    if (!response.ok) return
    const text = await response.text()
    if (!node.isConnected) return
    const body = text.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, '')
    const lines = body.split(/\r?\n/).map((line) => line.trim())
    const intro = lines.find(
      (line) => line.length >= 18 && /^[\p{L}“「《]/u.test(line) && !/https?:|\|/.test(line),
    )
    if (intro && !challenge?.choices.some((choice) => intro.includes(choice)))
      node.textContent = intro.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  } catch {
    // The full reader offers retry. Leave the collection label in place.
  }
}
async function readArticle(entry, top = 0) {
  stopPreview()
  // Journal and treasure entries may come from the search index, which omits stable IDs.
  if (!entry.key && catalog) {
    entry =
      catalog.all.find(
        (item) =>
          item.cat === entry.cat &&
          item.sub === entry.sub &&
          item.file === entry.file &&
          item.name === entry.name,
      ) || entry
  }
  if (!reader.open) trail.length = 0
  reading?.abort()
  reading = new AbortController()
  const { signal } = reading
  article.setAttribute('aria-busy', 'true')
  article.textContent = '正在加载原文…'
  readerBar(entry)
  if (!reader.open) reader.showModal()
  article.scrollTop = 0
  try {
    const response = await fetch(sourcePath(entry), { signal })
    if (!response.ok) throw Error(response.status)
    const [text, media, cover] = await Promise.all([
      response.text(),
      articleMedia(entry, response.url, signal),
      loadCover(entry, signal),
    ])
    if (!signal.aborted && reader.open) {
      article.replaceChildren(articleBody(text, response.url, entry, media, cover))
      readerBar(entry)
      article.removeAttribute('aria-busy')
      article.scrollTop = top
      if (panelEntry === entry && $('claimReading')) $('claimReading').disabled = false
      if (entry.key) tour?.discover(entry.key)
    }
  } catch {
    if (signal.aborted) return
    article.textContent = '暂时无法加载原文。'
    const retry = document.createElement('button')
    retry.className = 'btn'
    retry.textContent = '重新加载'
    retry.onclick = () => readArticle(entry, top)
    article.append(retry)
  } finally {
    if (!signal.aborted) article.removeAttribute('aria-busy')
  }
}

// Resolve against the generated index on demand, keeping initial 3D load independent of it.
async function archive(s) {
  const link = $('archive')
  try {
    const entry = (await loadArchive()).find((e) => e.name === s.source)
    if (!entry) throw Error(s.source)
    link.onclick = () => readArticle(entry)
    link.hidden = false
  } catch {
    entries = null
    link.hidden = false
    link.textContent = '典藏暂不可用'
    link.disabled = true
  }
}
async function share(s) {
  const url = new URL(location.href)
  url.hash = s.key
  try {
    if (navigator.share) await navigator.share({ title: '文明群岛 · ' + s.title, url: url.href })
    else {
      await navigator.clipboard.writeText(url.href)
      $('share').textContent = '已复制链接'
    }
  } catch (e) {
    if (e.name === 'AbortError') return
    const input = document.createElement('input')
    input.value = url.href
    input.readOnly = true
    $('share').replaceWith(input)
    input.select()
  }
}
function detail(s) {
  const i = islandFor(s.island),
    done = stamps.has(s.key)
  open(
    s.title,
    i.name + '　/　' + s.category,
    `
    <p>${s.story}</p>
    <div class="row"><button id="save" class="btn"></button><button id="share" class="btn">${icon('share', 18)} 分享</button></div>
    <div class="divider"></div>
    <div id="quiz"></div>
    <button class="btn" id="archive" hidden>阅读方舟原文 ${icon('book', 17)}</button>`,
  )
  archive(s)
  bindCollection(s)
  siteQuiz(s, i, done)
}
function bindCollection(s) {
  panelEntry = s
  tour?.attach(s)
  function updateFav() {
    const fav = favorites.has(s.key)
    $('save').innerHTML = icon('save', 17, fav ? 'currentColor' : 'none') + (fav ? '已收藏' : '收藏')
    $('save').setAttribute('aria-pressed', fav)
  }
  updateFav()
  $('save').onclick = () => {
    if (favorites.has(s.key)) favorites.delete(s.key)
    else favorites.add(s.key)
    updateFav()
    save()
    tone([523, 784])
  }
  $('share').onclick = () => share(s)
}
function siteQuiz(s, i, done) {
  function reward(fresh) {
    const next = i.sites.find((site) => !stamps.has(site.key)),
      all = stamps.size === sites.length
    $('quiz').innerHTML = `<div class="prompt">${fresh ? '回答正确！获得' : '已获得'}「${s.title}」印记
    <br>${all ? '全部印记集齐，恭喜成为文明守护者！' : next ? i.name + ' · ' + count(i) + ' / 3 枚印记' : '本岛印记已集齐，可以启程了。'}</div>
    <div class="row" style="margin-bottom:16px"><button id="retry" class="btn">重温问题</button><button id="continue" class="btn primary">${all ? '查看图鉴' : next ? '下一处探索' : '前往其他岛屿'}</button></div>`
    $('retry').onclick = quiz
    $('continue').onclick = () => {
      if (all) return list()
      if (!next) return map()
      panel.close()
      if (i !== island) enter(i)
      approach(next)
    }
  }
  function quiz() {
    $('quiz').innerHTML =
      '<h3>' +
      s.question +
      '</h3>' +
      s.choices.map((c, j) => `<button class="btn choice"><b>${'ABC'[j]}</b>${c}</button>`).join('') +
      '<p class="feedback" role="status"></p>'
    content.querySelectorAll('.choice').forEach(
      (el, j) =>
        (el.onclick = () => {
          if (j !== s.answer) {
            el.disabled = true
            content.querySelector('.feedback').textContent = '再观察一下，故事里藏着答案。'
            tone([294, 220])
            return
          }
          stamps.add(s.key)
          save()
          progress()
          tone([523, 659, 784, 1046])
          reward(true)
        }),
    )
  }
  if (done) reward(false)
  else quiz()
}

function distance(s) {
  return Math.hypot(game.pos.x - s.x, game.pos.z - s.z)
}
function approach(s) {
  if (game.pos.z > 19) {
    game.arrive(0, 13.35, 0)
    currentCourt = null
    updateDistrict()
  }
  if (distance(s) < 3.6) return detail(s)
  guide = s
  game.navigate(s.x, s.z + (s.x ? 1.65 : 1.1))
}
$('action').onclick = () => {
  if (near) inspect(near)
}
function indicators() {
  document.body.classList.toggle('surveying', game.surveying)
  const airborne = game.altitude > 0
  $('survey').hidden = !airborne
  $('airStatus').hidden = !airborne
  $('neighbour').hidden = true
  if (airborne) {
    $('survey').textContent = game.surveying ? 'V · 返回飞行' : 'V · 俯瞰全岛'
    near = guide = null
    $('airStatus').textContent =
      '✦　' + Math.ceil(game.altitude) + ' m　·　' + (keys.has('Space') ? '松开降落' : '正在降落')
    $('hint').hidden = $('action').hidden = true
    for (const el of [...labels, ...standLabels]) el.hidden = true
    return
  }
  near = island.sites.filter((s) => distance(s) < 3.6).sort((a, b) => distance(a) - distance(b))[0]
  if (region) districtIndicators()
  $('action').hidden = !near
  $('hint').hidden = !!near
  if (near && $('action').dataset.key !== near.key) {
    $('action').dataset.key = near.key
    $('action').innerHTML = near.person
      ? '<kbd>E</kbd>交谈 · '
      : near.door
        ? '<kbd>E</kbd>进馆 · '
        : near.exit
          ? '<kbd>E</kbd>'
          : '<kbd>E</kbd>探索 · '
    $('action').append(near.title)
  }
  const rects = []
  const quest = (region ? $('district') : $('quest')).getBoundingClientRect()
  island.sites.forEach((s, i) => {
    const p = game.screen(s.x, i === 0 ? 2.82 : i === 1 ? 4.7 : 3.58, i === 0 ? -0.68 : 2.25)
    const el = labels[i],
      w = el.offsetWidth || 106
    el.hidden =
      !!game.room ||
      p.behind ||
      p.x < w / 2 ||
      p.x > innerWidth - w / 2 ||
      p.y < 84 ||
      p.y > innerHeight * 0.72 ||
      s === near ||
      (p.x - w / 2 < quest.right && p.y < quest.bottom + 31) ||
      rects.some((q) => Math.abs(q.x - p.x) < 115 && Math.abs(q.y - p.y) < 56)
    if (!el.hidden) {
      el.style.left = Math.round(p.x) + 'px'
      el.style.top = Math.round(p.y) + 'px'
      rects.push(p)
    }
  })
  if (guide?.person && distance(guide.person.position) < 3) inspect(guide)
  else if (guide?.person && !game.walking && game.residents.includes(guide.person)) {
    const pos = guide.person.position
    if (!game.navigate(pos.x, pos.z)) guide = null
  } else if (guide && near === guide) inspect(near)
  else if (guide && !game.walking) guide = null
  else if (!guide && treasure && distance(treasure) < 1.22) collect()
}
const ctx = $('radar').firstChild.getContext('2d')
function radar() {
  ctx.save()
  ctx.fillStyle = '#217b91'
  ctx.fillRect(0, 0, 288, 288)
  ctx.translate(144, 144)
  const dot = (x, y, r, c) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = c
    ctx.fill()
  }
  if (region && game.pos.z > 16) return districtRadar(dot)
  ctx.scale(6.5, 6.5)
  ctx.translate(0, -2)
  for (const [c, d] of [
    ['#5cb8af', 1.65],
    ['#f0ce8c', 0.65],
    ['#78a564', 0],
  ]) {
    if (region) ctx.fillRect(-2.5, 18, 5, 12)
    dot(0, -4, 15 + d, c)
    dot(0, 8, 7.7 + d, c)
    dot(0, 14, 6.6 + d, c)
  }
  for (let j = 0; j < 48; j++)
    dot(Math.cos(j * 2.4) * 11.5, Math.sin(j * 2.4) * 10 - 4, 0.6 + (j % 4) * 0.25, '#467954')
  ctx.fillStyle = '#dec292'
  ctx.fillRect(-2, 0, 4, 18)
  ctx.fillRect(-7, 1, 14, 3)
  ctx.fillStyle = '#cba97c'
  ctx.fillRect(-6, -12, 12, 11)
  ctx.fillStyle = '#fff0c5'
  ctx.fillRect(-5, -11, 10, 9)
  ctx.fillStyle = '#b89d72'
  ctx.fillRect(-4, -10, 8, 7)
  for (const s of island.sites) {
    ctx.save()
    ctx.translate(s.x, s.z)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = '#633d21'
    ctx.fillRect(-1.2, -1.2, 2.4, 2.4)
    ctx.fillStyle = stamps.has(s.key) ? '#76ffcc' : '#ffcc3f'
    ctx.fillRect(-0.92, -0.92, 1.84, 1.84)
    ctx.restore()
  }
  if (treasure) {
    dot(treasure.x, treasure.z, 1.25, '#113a72')
    dot(treasure.x, treasure.z, 0.92, '#34f8ff')
  }
  ctx.translate(game.pos.x, game.pos.z)
  ctx.rotate(-game.heading)
  ctx.beginPath()
  ctx.moveTo(0, -2)
  ctx.lineTo(-1.4, 1.25)
  ctx.lineTo(0, 0.67)
  ctx.lineTo(1.4, 1.25)
  ctx.closePath()
  ctx.lineWidth = 0.43
  ctx.strokeStyle = '#163c59'
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.font = 'bold 26px Georgia'
  ctx.fillText('N', 144, 30)
}
window.addEventListener('keydown', (e) => {
  if (
    panel.open &&
    panel.classList.contains('ocean-panel') &&
    !e.repeat &&
    e.code === 'KeyM' &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey
  ) {
    panel.close()
    return
  }
  if (!game || panel.open || reader.open || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.code === 'Space') {
    if (e.target.closest?.('button') && e.target.matches(':focus-visible')) return
    e.preventDefault()
  }
  keys.add(e.code)
  if (e.repeat) return
  if (e.code === 'KeyT' && catalog) towns()
  if (e.code === 'KeyF' && catalog) {
    e.preventDefault()
    directory()
  }
  if (e.code === 'KeyV') game.toggleSurvey()
  if (e.code === 'KeyM') map()
  if (e.code === 'KeyJ') list()
  if (e.code === 'KeyE' && near) inspect(near)
  if (e.code === 'Escape') game.room ? leaveHall() : stop()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', stop)
let drag
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, total: 0 }
}
canvas.onpointermove = (e) => {
  if (e.pointerId !== drag?.id) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  drag.total += Math.abs(dx) + Math.abs(dy)
  if (drag.total > 5) game.turn(dx, dy)
  drag.x = e.clientX
  drag.y = e.clientY
}
canvas.onpointerup = (e) => {
  if (e.pointerId !== drag?.id) return
  if (drag.total <= 5 && !game.altitude) {
    guide = null
    const point = treasure && game.screen(treasure.x, 1.12, treasure.z)
    const stand = game.pickStand(e.clientX, e.clientY)
    if (stand) approachStand(stand)
    else if (point && !point.behind && Math.hypot(point.x - e.clientX, point.y - e.clientY) < 42) {
      game.navigate(treasure.x, treasure.z)
    } else game.click(e.clientX, e.clientY)
  }
  drag = null
}
canvas.onpointercancel = () => (drag = null)
canvas.onwheel = (e) => game.zoomBy(e.deltaY * 0.0007)
canvas.oncontextmenu = (e) => e.preventDefault()
const pad = $('stick')
$('survey').onclick = () => game.toggleSurvey()
const flyButton = $('fly')
flyButton.onpointerdown = (event) => {
  event.preventDefault()
  flyButton.setPointerCapture(event.pointerId)
  keys.add('Space')
}
flyButton.onlostpointercapture = () => keys.delete('Space')
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId)
  pad.onpointermove(e)
}
pad.onpointermove = (e) => {
  if (!pad.hasPointerCapture(e.pointerId)) return
  const b = pad.getBoundingClientRect(),
    x = e.clientX - b.x - b.width / 2,
    y = e.clientY - b.y - b.height / 2
  const len = Math.max(30, Math.hypot(x, y))
  stick.x = x / len
  stick.y = y / len
  pad.firstElementChild.style.transform = `translate(${stick.x * 30}px,${stick.y * 30}px)`
}
pad.onlostpointercapture = () => {
  stick.x = stick.y = 0
  pad.firstElementChild.style.transform = ''
}
let dayKey,
  checkDay = 0
function localDay() {
  const d = new Date()
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}
function refreshTreasure() {
  dayKey = localDay()
  const seq = dayKey * islands.length + islands.indexOf(island)
  const points = [
    [-3, 8.5],
    [3, 11],
    [-2.8, 5.5],
    [2.9, 8.9],
    [-3.1, 11.5],
    [3, 6.3],
  ]
  const [x, z] = points[seq % points.length]
  treasure = finds.some((f) => f.seq === seq) ? null : { x, z, seq }
  game.treasure(treasure)
}
function loadArchive() {
  entries ??= fetch('data/search-index.json').then((r) => {
    if (!r.ok) throw Error(r.status)
    return r.json()
  })
  return entries
}
async function collect() {
  const { seq } = treasure,
    origin = island,
    day = dayKey
  treasure = null
  game.treasure(null)
  try {
    const pool = (await loadArchive()).filter((e) => ['science', 'art', 'culture', 'history'].includes(e.cat))
    const e = pool[(seq * 193) % pool.length]
    finds.unshift({
      seq,
      day,
      id: origin.id,
      name: e.name,
      cat: e.cat,
      sub: e.sub,
      file: e.file,
      subName: e.subName,
    })
    save()
    tone([494, 659, 988])
    if (panel.open || island !== origin) return toast('已收入每日寻宝记录')
    open(
      '拾获方舟典藏',
      origin.name + ' · 每日寻宝',
      '<div class="prompt" id="found"></div><p>今天的晶石已收入图鉴。其他岛屿也藏着晶石，明天还会出现新的典藏。</p><div class="row"><button id="history" class="btn">寻宝记录</button><button class="btn primary" id="read">阅读原文</button></div>',
    )
    $('found').textContent = e.subName + ' · ' + e.name
    $('read').onclick = () => readArticle(e)
    $('history').onclick = daily
  } catch {
    entries = null
    toast('暂时无法获取典藏，请重新登岛再试')
  }
}
function daily() {
  const today = finds.filter((f) => f.day === dayKey)
  open(
    '每日寻宝',
    '今日已拾取 ' + today.length + ' / ' + islands.length + ' 颗晶石',
    '<p>在小地图上找到蓝点，走近悬浮的蓝色晶石，即可获得一条典藏。每座岛每天刷新一次。</p>' +
      '<button class="btn primary" id="sail">查看群岛地图</button><h3>寻宝记录 · ' +
      finds.length +
      '</h3>',
  )
  $('sail').onclick = map
  for (const f of finds) {
    const link = document.createElement('button')
    link.className = 'place row'
    link.onclick = () => readArticle(f)
    link.innerHTML = '<span></span>' + icon('book', 18)
    const title = link.firstChild
    title.textContent = f.name
    const small = document.createElement('small')
    small.textContent =
      new Date(f.day * 86400000).toISOString().slice(0, 10) +
      ' · ' +
      islandFor(f.id)?.name +
      ' · ' +
      f.subName
    title.append(small)
    content.append(link)
  }
}
function directory(mode = 'all', group = null, activeLab = labs[0]) {
  if (!catalog) return
  open(
    '群岛典藏',
    '全境探索 · ' + catalog.all.length.toLocaleString() + ' 个展位',
    `
    <input type="search" id="keyword" placeholder="搜索名称、英文文件名或榜单…" aria-label="搜索全部展位">
    <div class="row filters"><select id="where" aria-label="选择岛屿"></select><select id="ranking" aria-label="选择榜单"></select></div>
    <div class="tabs"><button data-mode="all">全部</button><button data-mode="labs">互动展馆</button><button data-mode="won">已收集</button><button data-mode="fav">收藏</button><button id="surprise">随机前往</button></div>
    <div id="labChoices" role="group" aria-label="展馆主题" hidden></div>
    <div class="row pager"><strong id="matches" role="status"></strong><button id="prev" aria-label="上一页">‹</button><span id="page"></span><button id="nextPage" aria-label="下一页">›</button></div>
    <div id="records"></div>`,
  )
  panel.classList.add('directory')
  const where = $('where'),
    ranking = $('ranking'),
    keyword = $('keyword')
  const per = 10
  let page = 0,
    results = []
  for (const lab of labs) {
    const button = document.createElement('button')
    button.textContent = lab.name
    button.dataset.lab = lab.id
    button.onclick = () => {
      if (activeLab !== lab) keyword.value = ''
      activeLab = lab
      filter()
    }
    $('labChoices').append(button)
  }
  function choose(item) {
    if (mode !== 'labs') return visit(item, true)
    readArticle(item).then(() => {
      if (reader.open && currentEntry === item)
        article.querySelector('[data-exhibit]')?.scrollIntoView({ block: 'start' })
    })
  }
  where.add(new Option('全部岛屿', ''))
  for (const i of islands) where.add(new Option(i.name, i.id))
  where.value = group?.island || ''
  const groups = Object.values(catalog.regions).flatMap((r) => r.groups)
  function ranks() {
    ranking.replaceChildren(new Option('全部榜单', ''))
    groups.forEach((g, index) => {
      if (!where.value || where.value === g.island)
        ranking.add(new Option(g.catName + ' · ' + g.subName + ' (' + g.items.length + ')', index))
    })
  }
  ranks()
  if (group) ranking.value = String(groups.indexOf(group))
  function show() {
    const pages = Math.max(1, Math.ceil(results.length / per))
    $('matches').textContent = results.length.toLocaleString() + (mode === 'labs' ? ' 项体验' : ' 个展位')
    $('page').textContent = page + 1 + ' / ' + pages
    $('prev').disabled = page === 0
    $('nextPage').disabled = page + 1 >= pages
    $('surprise').disabled = !results.length
    const box = $('records')
    box.replaceChildren()
    box.scrollTop = 0
    if (!results.length) box.textContent = '暂无匹配展品，换个关键词或筛选条件试试。'
    for (const e of results.slice(page * per, (page + 1) * per)) {
      const button = document.createElement('button')
      button.className = 'place row' + (seals.has(e.key) ? ' complete' : '')
      button.innerHTML =
        '<i class="icon">' +
        icon(seals.has(e.key) ? 'check' : islandFor(e.island).model) +
        '</i><span></span>' +
        (favorites.has(e.key) ? icon('save', 16, 'currentColor') : '') +
        (mode === 'labs' ? '<small>体验</small>' : '<small>前往</small>') +
        icon('arrow', 16)
      const name = button.querySelector('span')
      name.textContent = e.name
      const sub = document.createElement('small')
      const feature = mode === 'labs' ? labCaption(activeLab, e, catalog) : labFor(e)?.labTitle(e)
      sub.textContent = (feature || islandFor(e.island).name) + ' · ' + e.subName + ' · #' + e.rank
      name.append(sub)
      button.onclick = () => choose(e)
      box.append(button)
    }
  }
  function filter() {
    page = 0
    $('labChoices').hidden = mode !== 'labs'
    $('surprise').textContent = mode === 'labs' ? '随机体验' : '随机前往'
    for (const btn of $('labChoices').children)
      btn.setAttribute('aria-pressed', btn.dataset.lab === activeLab.id)
    const query = keyword.value.trim().toLowerCase()
    const pool =
      ranking.value !== ''
        ? groups[Number(ranking.value)].items
        : catalog.regions[where.value]?.items || catalog.all
    results = pool.filter(
      (e) =>
        (mode === 'all' ||
          (mode === 'labs' ? activeLab.labTitle(e) : (mode === 'won' ? seals : favorites).has(e.key))) &&
        (!query || e.search.includes(query)),
    )
    if (mode === 'labs') results = labResults(activeLab, results, catalog)
    if (query)
      results.sort(
        (a, b) =>
          Number(b.name.toLowerCase().startsWith(query)) - Number(a.name.toLowerCase().startsWith(query)),
      )
    for (const btn of content.querySelectorAll('[data-mode]'))
      btn.setAttribute('aria-pressed', btn.dataset.mode === mode)
    show()
  }
  for (const btn of content.querySelectorAll('[data-mode]'))
    btn.onclick = () => {
      mode = btn.dataset.mode
      filter()
    }
  $('surprise').onclick = () => {
    if (results.length) choose(results[Math.floor(Math.random() * results.length)])
  }
  $('prev').onclick = () => {
    page--
    show()
  }
  $('nextPage').onclick = () => {
    page++
    show()
  }
  keyword.oninput = ranking.onchange = filter
  where.onchange = () => {
    ranks()
    filter()
  }
  filter()
  if (innerWidth > 740) keyword.focus()
}
const standLabels = Array.from({ length: 6 }, () => {
  const btn = document.createElement('button')
  btn.className = 'tag stand'
  btn.hidden = true
  $('stands').append(btn)
  return btn
})
function towns() {
  townGuide({
    open,
    icon,
    catalog,
    islands,
    here: island,
    met,
    seals,
    arrive(c, inside = false) {
      panel.close()
      stop()
      if (c.group.island !== island.id) enter(islandFor(c.group.island))
      if (inside) return enterHall(c)
      game.arrive(c.x, c.z - 9.45)
      if (location.hash) history.replaceState(null, '', location.pathname + location.search)
      currentCourt = c
      updateDistrict()
      toast(c.group.subName + ' · 走近居民按 E 交谈')
      tone([392, 523])
    },
  })
}
$('towns').innerHTML = icon('map', 18)
$('towns').onclick = towns
function speak(person) {
  const key = person.item.court.group.items[0].key
  if (!met.has(key)) {
    met.add(key)
    save()
  }
  tone([440, 554])
  chat(person, {
    open,
    icon,
    show: inspect,
    browse: (g) => directory('all', g),
    walk(item) {
      panel.close()
      stop()
      visit(item, true)
    },
  })
}
function residentTag(person, rects, hud) {
  const tag = $('neighbour'),
    pos = person.position
  const target = { person, key: 'person-' + person.item.key + '-' + person.name, title: person.name }
  const d = distance(pos)
  if (d < 2.85 && (!near || d < distance(near)) && (!guide || guide.person)) near = target
  const spot = game.screen(pos.x, 2.5, pos.z)
  if (
    spot.behind ||
    spot.x < 80 ||
    spot.x > innerWidth - 80 ||
    spot.y < 107 ||
    spot.y > innerHeight * 0.81 ||
    (spot.x < hud.right + 78 && spot.y < hud.bottom + 48)
  )
    return
  rects.push(spot)
  tag.hidden = false
  tag.style.left = Math.round(spot.x) + 'px'
  tag.style.top = Math.round(spot.y) + 'px'
  if (tag.person !== person) {
    tag.person = person
    tag.textContent = '✦ ' + person.name + ' · ' + person.role
    tag.onclick = () => {
      if (distance(pos) < 3.1) return speak(person)
      stop()
      if (game.navigate(pos.x, pos.z)) guide = target
      else toast('请沿街走近居民，按 E 交谈')
    }
  }
}
$('searchWorld').innerHTML = icon('search', 19)
$('searchWorld').onclick = () => directory()
let returnDoor
function enterHall(c, door = null, item = null) {
  stop()
  near = null
  if (!item && location.hash) history.replaceState(null, '', location.pathname + location.search)
  if (!game.room || game.room.group !== c.group || door) {
    returnDoor = door || entrances(c)[0]
  }
  game.arrive(item?.x ?? c.x, item ? item.z - 1.94 : c.z - 15.15, Math.PI, c)
  currentCourt = c
  updateDistrict()
  if (!item) tone([392, 494, 587])
}
function leaveHall() {
  stop()
  near = null
  const { x, z } = returnDoor
  const c = region.at(x, z)
  game.arrive(x, z, x < c.x ? Math.PI / 2 : -Math.PI / 2)
  currentCourt = c
  updateDistrict()
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
}
$('explore').onclick = () => {
  if (game.room) return leaveHall()
  stop()
  if (game.pos.z > 19) {
    game.arrive(0, 13.35, 0)
    toast('已返回主岛')
  } else {
    game.arrive(0, SHORE + 9.45)
    toast('进入' + topics[island.id] + '小镇')
  }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  tone([392, 523])
}
function updateDistrict() {
  const expanded = game.pos.z > 19
  const room = game.room
  document.body.classList.toggle('indoors', !!room)
  $('hallNav').hidden = !room
  if (room) {
    const halls = [...new Set(room.group.items.map((e) => e.court))]
    $('hallTitle').textContent =
      '第 ' +
      room.part +
      ' / ' +
      room.parts +
      ' 厅　·　' +
      room.items[0].rank +
      '–' +
      room.items.at(-1).rank +
      ' 名'
    $('hallTitle').onclick = () => directory('all', room.group)
    $('prevHall').disabled = room.part === 1
    $('nextHall').disabled = room.part === room.parts
    $('prevHall').onclick = () => enterHall(halls[room.part - 2])
    $('nextHall').onclick = () => enterHall(halls[room.part])
  }
  const group = currentCourt?.group
  $('explore').title = expanded ? '返回主岛' : '进入榜单城镇'
  $('explore').innerHTML =
    icon(expanded ? 'pin' : 'temple', 18) +
    (expanded ? '返回主岛' : '进入城镇') +
    '<small>' +
    region.groups.length +
    ' 镇</small>'
  if (room) {
    $('explore').title = '返回街道 (Esc)'
    $('explore').innerHTML = icon('pin', 18) + '返回街道'
  }
  $('location').innerHTML = '<small>' + icon('pin', 17) + '</small><b></b>'
  $('location').firstChild.append(
    expanded
      ? island.name +
          ' · ' +
          (group?.catName || topics[island.id]) +
          (room ? ' · 室内展馆' : currentCourt?.street ? ' · ' + currentCourt.street : '')
      : island.era + ' · ' + island.region,
  )
  const districtName = group ? group.subName : currentCourt === 'bridge' ? '南岸长桥' : '滨海花园'
  $('location').lastChild.textContent = expanded ? districtName : island.name
  if (expanded) {
    const records = group?.items || region.items
    const n = records.filter((e) => seals.has(e.key)).length
    $('quest').innerHTML =
      '<div class="row">' +
      icon('book', 18) +
      (room ? '<strong>展馆探索</strong>' : '<strong>城镇探索</strong>') +
      icon('arrow', 15) +
      '</div><p>' +
      (group ? '本榜印记' : '全岛印记') +
      '<em>' +
      n +
      ' / ' +
      records.length +
      '</em></p><div class="track"><i style="background:linear-gradient(to right,var(--gold) ' +
      (n / records.length) * 100 +
      '%,#acc6dc4a 0)"></i></div>'
  } else if (labels) progress()
}
function visit(e, show = false) {
  if (show !== 'silent') panel.close()
  stop()
  if (e.island !== island.id) enter(islandFor(e.island))
  if (location.hash && location.hash !== '#' + e.key)
    history.replaceState(null, '', location.pathname + location.search)
  enterHall(e.court, null, e)
  if (show === 'silent') {
    game.update(performance.now() / 1000, 0, { x: 0, y: 0, run: false })
    indicators()
    radar()
    return
  }
  if (show) requestAnimationFrame(() => inspect(e))
  else toast('已抵达 · ' + e.subName + ' 第 ' + e.rank + ' 位')
}
function approachStand(e) {
  if (distance(e) < 2.45) return inspect(e)
  const delta = Math.sign(game.pos.z - e.z) || -1
  if (game.navigate(e.x, e.z + delta * 1.65)) guide = e
  else visit(e, true)
}
function districtIndicators() {
  const p = game.pos
  const c = game.room || (p.z > 19 ? region.at(p.x, p.z) || 'bridge' : null)
  if (currentCourt !== c) {
    currentCourt = c
    updateDistrict()
  }
  if (p.z < SHORE - 17) {
    for (const b of standLabels) b.hidden = true
    return
  }
  const nearby = (game.room?.items || [])
    .filter((e) => distance(e) < 19)
    .sort((a, b) => distance(a) - distance(b))
  if (nearby[0] && distance(nearby[0]) <= 2.45) near = nearby[0]
  const rects = []
  const hud = $('district').getBoundingClientRect()
  const narrow = innerWidth < 720
  const locals = game.residents
    .filter((person) => distance(person.position) < 14)
    .sort((a, b) => distance(a.position) - distance(b.position))
  if (locals.length) residentTag(locals[0], rects, hud)
  if (!game.room && !guide && c.group) {
    const door = entrances(c).find((d) => distance(d) < 1.48)
    if (door) near = { door, c, key: 'enter-' + c.items[0].key, title: c.group.subName }
  }
  if (game.room && !guide && Math.abs(p.x - c.x) < 2 && p.z < c.z - 15.65)
    near = { exit: true, key: 'exit', title: '返回街道' }
  let n = 0
  for (const e of nearby) {
    if (e === near || n >= 1 || distance(e) > 6) continue
    const spot = game.screen(e.x, 2.9, e.z)
    const w = narrow ? 68 : 94
    if (
      spot.behind ||
      spot.x < w ||
      spot.x > innerWidth - w ||
      spot.y < 108 ||
      spot.y > innerHeight * 0.74 ||
      (spot.x < hud.right + w && spot.y < hud.bottom + 58) ||
      rects.some((other) => Math.abs(other.x - spot.x) < w * 2 && Math.abs(other.y - spot.y) < 57)
    )
      continue
    rects.push(spot)
    const b = standLabels[n++]
    b.hidden = false
    if (b.dataset.key !== e.key) {
      b.dataset.key = e.key
      const title = document.createElement('span')
      title.textContent = e.title
      b.replaceChildren(title)
      b.title = e.title
      b.onclick = () => approachStand(e)
    }
    b.classList.toggle('done', seals.has(e.key))
    b.style.left = Math.round(spot.x) + 'px'
    b.style.top = Math.round(spot.y) + 'px'
  }
  for (; n < standLabels.length; n++) standLabels[n].hidden = true
}
function districtRadar(dot) {
  const { x, z } = game.pos
  ctx.save()
  if (game.room) {
    ctx.fillStyle = '#182a37'
    ctx.fillRect(-144, -144, 288, 288)
    ctx.scale(5.45, 5.45)
    ctx.translate(-game.room.x, -game.room.z)
  } else {
    ctx.scale(4, 4)
    ctx.translate(-x, -z)
  }
  ctx.fillStyle = '#efbd7e'
  ctx.fillRect(-2.9, 17, 5.8, 22)
  dot(0, 12, 9, '#86ac57')
  for (const c of game.room ? [game.room] : region.near(x, z, 38)) {
    ctx.fillStyle = c === currentCourt ? '#a6c76e' : '#789757'
    ctx.fillRect(c.x - SIZE / 2, c.z - SIZE / 2, SIZE, SIZE)
    ctx.fillStyle = '#eed6a1'
    ctx.fillRect(c.x - 1.6, c.z - SIZE / 2, 3.2, SIZE)
    ctx.fillRect(c.x - SIZE / 2, c.z - 1.6, SIZE, 3.2)
    if (!game.room) {
      ctx.strokeStyle = '#3095b1'
      ctx.lineWidth = 1.35
      ctx.beginPath()
      for (let z = c.z - SIZE / 2; z <= c.z + SIZE / 2; z++) ctx.lineTo(riverX(c, z), z)
      ctx.stroke()
      for (const d of entrances(c)) dot(d.x, d.z, 0.83, '#f4cd75')
      continue
    }
    dot(c.x, c.z - 16, 1.4, '#146f75')
    for (const e of c.items) {
      dot(e.x, e.z, 1.31, '#334638')
      dot(e.x, e.z, 0.94, seals.has(e.key) ? '#69ffd3' : '#ffc348')
    }
  }
  for (const { position: v } of game.residents) {
    dot(v.x, v.z, 1.44, '#113f42')
    dot(v.x, v.z, 1.03, '#66ffd1')
  }
  ctx.restore()
  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.font = 'bold 26px Georgia'
  ctx.fillText('N', 144, 30)
  if (game.room) ctx.translate((x - game.room.x) * 5.45, (z - game.room.z) * 5.45)
  ctx.rotate(-game.heading)
  ctx.beginPath()
  ctx.moveTo(0, -18)
  ctx.lineTo(-12, 12)
  ctx.lineTo(0, 7)
  ctx.lineTo(12, 12)
  ctx.closePath()
  ctx.strokeStyle = '#163c59'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fill()
  ctx.restore()
}
function inspect(item) {
  if (item.door) return enterHall(item.c, item.door)
  if (item.exit) return leaveHall()
  if (item.person) return speak(item.person)
  if (!item.court) return detail(item)
  const owner = islandFor(item.island)
  const group = item.court.group
  open(
    '',
    owner.name + '　/　' + item.subName + '　/　第 ' + item.rank + ' 位',
    `
    <p id="itemIntro"></p>
    <button class="btn primary across" id="readItem">${icon('book', 19)}阅读方舟原文</button>
    <div class="row collection-tools"><button class="btn" id="save"></button><button class="btn" id="share">${icon('share', 18)}分享</button></div>
    <div class="divider"></div><section id="quiz"></section>
    <button class="btn across" id="browseGroup">浏览同榜展品 ${icon('arrow', 17)}</button>`,
  )
  $('panelTitle').textContent = item.name
  $('itemIntro').textContent = '收录于「' + item.subName + '」，阅读原文寻找线索。'
  const lab = labFor(item)
  $('readItem').onclick = async () => {
    await readArticle(item)
    if (lab?.id === 'games' && reader.open && currentEntry === item)
      article.querySelector('.arcade-card')?.scrollIntoView({ block: 'start' })
  }
  const experiment = lab?.labTitle(item)
  if (experiment) $('readItem').append(' · ' + experiment)
  $('browseGroup').onclick = () => directory('all', group)
  bindCollection(item)
  let round = 0
  function finish(explanation) {
    $('quiz').innerHTML =
      '<div class="prompt"></div><div class="row"><button id="retry" class="btn">重温问题</button><button class="btn primary" id="nextItem">下一件</button></div>'
    $('quiz').firstChild.textContent =
      '已收集印记 · ' +
      item.subName +
      ' ' +
      group.items.filter((i) => seals.has(i.key)).length +
      ' / ' +
      group.items.length
    if (explanation) {
      const note = document.createElement('p')
      note.textContent = explanation
      $('quiz').prepend(note)
    }
    if (!explanation && !catalog.challenge(item, round)) $('retry').remove()
    else
      $('retry').onclick = () => {
        if (explanation) round++
        quiz()
      }
    $('nextItem').onclick = () => {
      const index = region.items.indexOf(item)
      const after = [...region.items.slice(index + 1), ...region.items.slice(0, index + 1)]
      visit(after.find((i) => !seals.has(i.key)) || after[0], true)
    }
  }
  function quiz() {
    const challenge = catalog.challenge(item, round)
    if (!challenge) {
      $('quiz').innerHTML =
        '<p>阅读任务 · 打开原文，找出一个值得记住的细节，再回来领取印记。</p><button id="claimReading" class="btn across" disabled>读完了，领取印记</button>'
      $('claimReading').onclick = () => {
        seals.add(item.key)
        save()
        updateDistrict()
        finish()
      }
      return
    }
    $('itemIntro').textContent = challenge.scenario
      ? '情境挑战 · 将书中的思考方法用到一个新问题里。'
      : '阅读原文，寻找解题线索。'
    if (!round && !challenge.scenario) previewText(item, $('itemIntro'), challenge)
    $('quiz').innerHTML = '<h3></h3><p class="feedback" role="status"></p>'
    $('quiz').firstChild.textContent = challenge.question
    challenge.choices.forEach((text, i) => {
      const button = document.createElement('button')
      button.className = 'btn choice'
      button.innerHTML = '<b>' + 'ABC'[i] + '</b>'
      button.append(text)
      button.onclick = () => {
        if (i !== challenge.answer) {
          button.disabled = true
          $('quiz').lastChild.textContent = challenge.feedback?.[i] || challenge.hint
          tone([294, 220])
          return
        }
        seals.add(item.key)
        save()
        tone([523, 659, 784, 1046])
        updateDistrict()
        finish(challenge.explanation)
      }
      $('quiz').lastChild.before(button)
    })
  }
  if (seals.has(item.key)) finish()
  else quiz()
}

let launchTrip
function start() {
  const key = location.hash.slice(1)
  launchTrip = key === 'paris-art-01' || !game
  if (launchTrip && tour) return tour.home()
  if (!game) return
  if (key === 'overview') {
    history.replaceState(null, '', location.pathname + location.search)
    if (!island) enter(islandFor(data.island) || islands[0])
    $('loading').hidden = true
    return map()
  }
  const e = catalog?.byKey.get(key)
  const s = siteFor(key)
  enter(islandFor(e?.island || s?.island) || islandFor(data.island) || islands[0])
  if (catalog && (key === 'labs' || key.startsWith('labs-'))) {
    history.replaceState(null, '', location.pathname + location.search)
    return directory(
      'labs',
      null,
      labs.find((lab) => 'labs-' + lab.id === key),
    )
  }
  if (e) visit(e, true)
  else if (s) approach(s)
}
window.addEventListener('hashchange', () => {
  $('viewer').close()
  reader.close()
  panel.close()
  start()
})
start()
async function loadTrip() {
  const btn = $('paris')
  btn.disabled = true
  try {
    const { parisTour } = await import('./paris.js')
    tour = await parisTour({
      catalog,
      oldKeys: [...stamps, ...seals],
      open,
      move: (e) => game && visit(e, 'silent'),
      read: readArticle,
      tone,
    })
    if (panelEntry && panel.open) tour.attach(panelEntry)
    if (launchTrip && !panel.open) tour.home()
  } catch (err) {
    console.warn('巴黎路线暂不可用', err)
    btn.hidden = false
    btn.textContent = '重试巴黎路线'
    btn.onclick = loadTrip
  } finally {
    btn.disabled = false
  }
}
if (catalog) loadTrip()
const pressed = (a, b) => Number(keys.has(a) || keys.has(b))
let last = 0
function frame(now) {
  const dt = Math.min(0.085, (now - last) * 0.001)
  last = now
  if (!$('loading').hidden || (!panel.open && !reader.open)) {
    if (now > checkDay) {
      checkDay = now + 30000
      if (dayKey !== localDay()) refreshTreasure()
    }
    const move = {
      x: pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft') + stick.x,
      y: pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp') + stick.y,
      run: pressed('ShiftLeft', 'ShiftRight'),
      fly: !game.room && keys.has('Space'),
    }
    if (move.x || move.y) guide = null
    game.update(now * 0.001, dt, move)
    indicators()
    radar()
    $('loading').hidden = true
  }
  requestAnimationFrame(frame)
}
if (game) requestAnimationFrame(frame)

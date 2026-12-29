import { islands } from './atlas.js'
import { coverDesign, hasPortrait, loadCover, siteForArticle } from './covers.js'
import { galleryPlate } from './gallery-plates.js'

const names = new Map(islands.map((i) => [i.id, i.name]))
const storage = 'ark.collection.room.1'
const design = (e) => (e.sub ? coverDesign(e, '') : { hue: 225, main: e.title, mark: Array.from(e.title)[0] })
const title = (e) => design(e).main
const matches = (e, q) =>
  [e.name, e.title, e.subName, e.category, names.get(e.island)].join(' ').toLowerCase().includes(q)
export function collectionIndex({ catalog, sites = [], favorites, seals, stamps = new Set() }) {
  const sets = [],
    byKey = new Map(),
    all = new Map(catalog.byKey)
  const stamped = (e) => (e.sub ? seals : stamps).has(e.key)
  const owned = (e) => stamped(e) || favorites.has(e.key)
  function add(name, items) {
    const set = { name, items }
    sets.push(set)
    items.forEach((e) => byKey.set(e.key, set))
  }
  for (const i of islands) {
    const entries = sites.filter((s) => s.island === i.id)
    if (entries.length) add(i.name + ' · 地标巡礼', entries)
    entries.forEach((e) => all.set(e.key, e))
  }
  for (const r of Object.values(catalog.regions))
    for (const g of r.groups) {
      const n = g.items.length,
        parts = Math.ceil(n / 5)
      for (let p = 0; p < parts; p++) {
        const items = g.items.slice(Math.round((n * p) / parts), Math.round((n * (p + 1)) / parts))
        add(g.subName + (parts === 1 ? '' : ' · 第 ' + (p + 1) + ' 辑'), items)
      }
    }
  function progress(e) {
    const { items, name } = byKey.get(e.key)
    const count = items.filter(owned).length,
      total = items.length
    return { name, count, total, complete: count === total, owned: owned(e) }
  }
  function reward(e) {
    if (!e || !byKey.has(e.key) || stamped(e)) return ''
    const p = progress(e)
    if (!p.owned && p.count + 1 === p.total) return '套装集齐 · 典藏卡已点亮'
    return '获得印记卡'
  }
  return { all, sets, byKey, owned, stamped, progress, reward }
}

export function arrange(keys, slot, key) {
  const result = keys.slice()
  const before = result.indexOf(key)
  if (key && before >= 0) result[before] = result[slot]
  result[slot] = key
  return result
}
const node = (type, name, text) => {
  const el = document.createElement(type)
  if (name) el.className = 'cr-' + name
  if (text != null) el.textContent = text
  return el
}
const button = (text, fn, name = 'button') => {
  const b = node('button', name, text)
  b.onclick = fn
  return b
}
function localImage(e) {
  const site = e.sub ? siteForArticle(e) : e
  if (site) return new URL('./plates/' + site.key + '.jpg', import.meta.url).href
  return (
    galleryPlate(e) ||
    (hasPortrait(e) && e.file === '43_am_yds.md'
      ? new URL('./plates/amy-adams.jpg', import.meta.url).href
      : '')
  )
}
async function coverImage(e) {
  const local = localImage(e)
  if (local) return local
  const photo = await loadCover(e)
  if (photo && !photo.role && ['公有领域', 'CC0'].includes(photo.code)) return photo.src
}

async function posterImage(e) {
  let timer
  const img = new Image()
  try {
    const src = await coverImage(e)
    if (!src) return
    // Cross-origin images without CORS must fall back to the monogram for PNG export.
    img.crossOrigin = 'anonymous'
    img.src = src
    await Promise.race([
      img.decode(),
      new Promise((_, reject) => {
        timer = setTimeout(reject, 3000)
      }),
    ])
    return img
  } catch {
    img.src = ''
  } finally {
    clearTimeout(timer)
  }
}

function level(index, e) {
  if (!index.owned(e)) return '待发现'
  if (index.progress(e).complete) return '典藏'
  if (index.stamped(e)) return '印记'
  return '珍藏'
}
export function createCollectionRoom(opts) {
  const { onVisit } = opts,
    idx = collectionIndex(opts)
  const modal = node('dialog', 'modal')
  modal.setAttribute('aria-label', '私人陈列室')
  document.body.append(modal)
  const header = node('div', 'head'),
    body = node('div', 'body'),
    message = node('div', 'message')
  message.setAttribute('role', 'status')
  modal.append(header, body, message)
  let slots,
    active = -1,
    tab = 0,
    query = '',
    page = 0,
    timer,
    custom = false
  try {
    const data = JSON.parse(localStorage.getItem(storage))
    if (Array.isArray(data) && data.length === 3) {
      slots = data
      custom = true
    }
  } catch {}
  function tell(text) {
    clearTimeout(timer)
    message.textContent = text
    timer = setTimeout(() => (message.textContent = ''), 3100)
  }
  function save() {
    custom = true
    try {
      localStorage.setItem(storage, JSON.stringify(slots))
    } catch {
      tell('当前浏览器无法保存陈列，布局仅在本次游玩中有效。')
    }
  }
  function visit(e) {
    modal.close()
    onVisit(e)
  }
  function card(e, fn, large = false) {
    const earned = idx.owned(e)
    const b = button('', fn, 'card')
    b.title = title(e)
    b.dataset.level = level(idx, e)
    const { hue, mark } = design(e)
    b.style.setProperty('--h', hue)
    const frame = node('div', 'frame'),
      image = node('div', 'image')
    const monogram = node('strong', 'glyph', mark)
    image.append(monogram)
    monogram.setAttribute('aria-hidden', 'true')
    const badge = node('span', 'badge', b.dataset.level)
    const label = node('strong', 'title', title(e))
    const meta = node(
      'small',
      'meta',
      e.sub
        ? '№ ' + String(e.rank).padStart(3, '0') + '　·　' + e.catName
        : e.category + '　·　' + names.get(e.island),
    )
    frame.append(image, badge, label, meta)
    b.append(frame)
    if (!earned) b.classList.add('cr-locked')
    if (large) b.classList.add('cr-large')
    function picture(src) {
      const img = node('img')
      img.alt = ''
      img.loading = 'lazy'
      img.onerror = () => img.remove()
      img.src = src
      image.append(img)
    }
    coverImage(e).then((src) => {
      if (src && b.isConnected) picture(src)
    })
    if (earned)
      b.onpointermove = (ev) => {
        if (ev.pointerType === 'touch') return
        const rect = b.getBoundingClientRect(),
          x = (ev.clientX - rect.left) / rect.width,
          y = (ev.clientY - rect.top) / rect.height
        b.style.setProperty('--glow', x * 100 + '% ' + y * 100 + '%')
        frame.style.transform = 'rotateY(' + (x - 0.5) * 22 + 'deg) rotateX(' + (0.5 - y) * 18 + 'deg)'
      }
    b.onpointerleave = () => (frame.style.transform = '')
    return b
  }
  function chrome(sub, back) {
    header.replaceChildren()
    if (back) header.append(button('← 返回', back))
    const text = node('div', 'heading')
    text.append(node('strong', null, '文明典藏'), node('small', null, sub))
    const close = button('×', () => modal.close(), 'close')
    close.setAttribute('aria-label', '关闭陈列室')
    header.append(text, close)
    body.replaceChildren()
    body.scrollTop = 0
  }
  function home() {
    const owns = [...idx.all.values()].filter(idx.owned)
    const completed = idx.sets.filter((s) => s.items.every(idx.owned)).length
    chrome('已获得 ' + owns.length + ' 张　·　集齐 ' + completed + ' 套')
    if (!custom) slots = [0, 1, 2].map((i) => owns[i]?.key || null)
    slots = slots.map((k, i) =>
      slots.indexOf(k) === i && idx.all.has(k) && idx.owned(idx.all.get(k)) ? k : null,
    )
    const bar = node('div', 'bar')
    for (const [i, label] of ['私人陈列室', '卡牌册', '主题套装'].entries()) {
      const btn = button(label, () => {
        query = ''
        active = -1
        page = 0
        tab = i
        home()
      })
      btn.setAttribute('aria-pressed', String(i === tab))
      bar.append(btn)
    }
    body.append(bar)
    if (tab === 0) {
      const stage = node('section', 'stage')
      const examples = idx.sets.filter((s) => !s.items[0].sub).map((s) => s.items[0])
      slots.forEach((key, i) => {
        const shelf = node('div', 'shelf'),
          item = idx.all.get(key)
        const select = () => {
          active = i
          tab = 1
          page = 0
          query = ''
          home()
        }
        if (item) shelf.append(card(item, () => focus(item)))
        else if (!owns.length && examples[i]) shelf.append(card(examples[i], () => focus(examples[i])))
        else shelf.append(button('＋　选择藏品', select, 'empty'))
        const controls = node('div', 'actions')
        if (owns.length) controls.append(button(item ? '替换' : '布置', select))
        else if (examples[i]) controls.append(button('前往探索', () => visit(examples[i])))
        if (item)
          controls.append(
            button('撤下', () => {
              slots[i] = null
              save()
              home()
            }),
          )
        shelf.append(controls)
        stage.append(shelf)
      })
      body.append(stage)
      body.append(
        node(
          'p',
          'hint',
          owns.length
            ? '选择一张卡查看收藏故事。收齐同一辑，整套升级为典藏卡。'
            : '这里是展品预览。收藏词条或获得印记后，就能把卡牌摆上展架。',
        ),
      )
      if (slots.some(Boolean))
        body.append(
          button(
            '下载陈列海报',
            () => poster(slots.map((k) => idx.all.get(k)).filter(Boolean), true),
            'primary',
          ),
        )
      return
    }
    const filter = node('div', 'search')
    const input = node('input')
    input.type = 'search'
    input.placeholder = tab === 1 ? '搜索已获得的卡牌' : '搜索套装或展品'
    input.value = query
    input.setAttribute('aria-label', input.placeholder)
    filter.append(input)
    const results = node('section', 'grid'),
      nav = node('div', 'bar')
    if (active >= 0) body.append(node('p', 'hint', '选择要放在第 ' + (active + 1) + ' 个展位的卡牌'))
    if (tab === 2)
      body.append(node('p', 'hint', '收藏或获得印记均可点亮卡牌。集齐同一辑，解锁整套流光金边。'))
    body.append(filter, results, nav)
    const sets =
      tab === 2
        ? idx.sets
            .map((s) => ({ ...s, n: s.items.filter(idx.owned).length }))
            .sort((a, b) => b.n / b.items.length - a.n / a.items.length)
        : []
    function draw() {
      const q = query.trim().toLowerCase()
      const list =
        tab === 1
          ? owns.filter((e) => matches(e, q))
          : sets.filter((s) => !q || s.name.toLowerCase().includes(q) || s.items.some((e) => matches(e, q)))
      const size = tab === 1 ? 10 : 12
      const pages = Math.max(1, Math.ceil(list.length / size))
      page = Math.min(pages - 1, Math.max(page, 0))
      results.replaceChildren()
      results.classList.toggle('cr-sets', tab === 2)
      for (const item of list.slice(page * size, (page + 1) * size)) {
        if (tab === 1) results.append(card(item, () => (active < 0 ? focus(item) : place(item, active))))
        else {
          const btn = button('', () => setView(item), 'set')
          const count = item.n + '/' + item.items.length
          btn.append(
            node(
              'small',
              null,
              names.get(item.items[0].island) + '　·　' + (item.n === item.items.length ? '✦ 已集齐' : count),
            ),
            node('strong', null, item.name),
          )
          const meter = node('progress')
          meter.max = item.items.length
          meter.value = item.n
          btn.append(meter)
          results.append(btn)
        }
      }
      if (!list.length)
        results.append(node('p', 'hint', q ? '没有找到匹配项' : '还没有卡牌，先从主题套装中选一张去探索吧。'))
      const prev = button('上一页', () => {
          page--
          draw()
          body.scrollTop = 0
        }),
        next = button('下一页', () => {
          page++
          draw()
          body.scrollTop = 0
        })
      prev.disabled = page === 0
      next.disabled = page + 1 === pages
      nav.replaceChildren(prev, node('span', null, page + 1 + ' / ' + pages), next)
      nav.hidden = pages <= 1
    }
    input.oninput = () => {
      query = input.value
      page = 0
      draw()
    }
    draw()
  }
  function place(e, i) {
    slots = arrange(slots, i, e.key)
    active = -1
    tab = 0
    home()
    tell('已布置在第 ' + (i + 1) + ' 个展位')
    save()
  }
  function setView(s) {
    chrome('主题套装', home)
    const count = s.items.filter(idx.owned).length
    body.append(
      node('h2', null, s.name),
      node(
        'p',
        'hint',
        count === s.items.length
          ? '✦ 典藏已解锁'
          : '已收集 ' + count + ' / ' + s.items.length + '　·　选择未点亮的卡牌去探索',
      ),
    )
    const grid = node('div', 'grid')
    for (const e of s.items) grid.append(card(e, () => focus(e, () => setView(s))))
    body.append(grid)
  }
  function focus(e, back = home) {
    chrome('藏品档案', back)
    const s = idx.byKey.get(e.key),
      panel = node('section', 'detail'),
      info = node('div', 'info')
    const p = idx.progress(e)
    const big = card(e, () => setView(s), true)
    const desc = e.story || (Array.isArray(e.fact) ? e.fact.join(' · ') : e.fact)
    info.append(
      node('small', null, names.get(e.island) + '　／　' + level(idx, e)),
      node('h2', null, e.name || e.title),
    )
    if (desc) info.append(node('p', null, desc))
    info.append(button(s.name + '　' + p.count + '/' + p.total + '　›', () => setView(s)))
    if (p.owned) {
      const controls = node('div', 'actions')
      for (let i = 0; i < 3; i++)
        controls.append(button((slots?.[i] === e.key ? '✓ ' : '') + '展位 ' + (i + 1), () => place(e, i)))
      info.append(
        node('p', 'hint', '选择展位，替换或交换藏品'),
        controls,
        button('下载卡牌海报', () => poster([e]), 'primary'),
      )
    } else info.append(node('p', 'hint', '收藏该展品或取得印记，即可解锁这张卡。'))
    info.append(button('查看展品　→', () => visit(e)))
    panel.append(big, info)
    body.append(panel)
  }
  async function poster(items, room = false) {
    try {
      const blob = await renderPoster(items, idx, room)
      const a = node('a')
      a.download = '文明群岛 · ' + (room ? '我的陈列室' : title(items[0])) + '.png'
      a.href = URL.createObjectURL(blob)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60000)
      tell('已生成 PNG，可将海报分享给好友')
    } catch {
      tell('生成海报失败，请稍后重试')
    }
  }
  modal.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      modal.close()
    }
  })
  return {
    get visible() {
      return modal.open
    },
    close: () => modal.close(),
    progress: idx.progress,
    reward: idx.reward,
    open(item) {
      if (!modal.open) modal.showModal()
      tab = 0
      active = -1
      page = 0
      query = ''
      message.textContent = ''
      home()
      if (item && idx.byKey.has(item.key)) focus(item)
    },
  }
}

export async function renderPoster(items, idx, room = items.length > 1) {
  const canvas = document.createElement('canvas')
  const count = items.length,
    w = !room ? 1080 : 1800,
    h = !room ? 1440 : 1080
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  function fill(x, y, width, height, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, width, height)
  }
  function label(text, x, y, size, color = '#fff3d3', limit = w - 100) {
    ctx.textAlign = 'center'
    ctx.fillStyle = color
    ctx.font = 'bold ' + size + 'px SimSun, serif'
    ctx.fillText(text, x, y, limit)
  }
  const gold = '#efc276'
  const bg = ctx.createRadialGradient(w * 0.48, h * 0.35, 0, w * 0.5, h * 0.5, w * 0.73)
  bg.addColorStop(0, '#285d62')
  bg.addColorStop(1, '#08182a')
  fill(0, 0, w, h, bg)
  ctx.strokeStyle = gold
  ctx.lineWidth = 2
  ctx.strokeRect(26, 26, w - 52, h - 52)
  label('✦　文 明 群 岛　／　私 人 典 藏　✦', w / 2, 120, 40, gold)
  const cardW = !room ? 710 : 475,
    cardH = cardW * 1.37
  const images = await Promise.all(items.map(posterImage))
  for (const [i, e] of items.entries()) {
    const x = w / 2 + (i - (count - 1) / 2) * (cardW + 60),
      y = 196
    fill(x - cardW / 2, y, cardW, cardH, gold)
    fill(x - cardW / 2 + 6, y + 6, cardW - 12, cardH - 12, '#10293b')
    const size = cardW - 34
    const image = images[i]
    if (image) {
      const s = Math.min(image.width, image.height)
      ctx.drawImage(
        image,
        (image.width - s) / 2,
        (image.height - s) / 2,
        s,
        s,
        x - size / 2,
        y + 17,
        size,
        size,
      )
    } else {
      const { hue, mark } = design(e)
      fill(x - size / 2, y + 17, size, size, 'hsl(' + hue + ' 38% 32%)')
      ctx.strokeStyle = '#ffebc344'
      for (let j = 1; j < 19; j++) {
        ctx.beginPath()
        ctx.arc(x, y + 17 + size / 2, (size * j) / 39, 0, Math.PI * 2)
        ctx.stroke()
      }
      label(mark, x, y + size * 0.66, size * 0.44)
    }
    label(title(e), x, y + cardH * 0.857, cardW * 0.083, '#fff3d3', size * 0.95)
    label(names.get(e.island) + '　·　' + level(idx, e), x, y + cardH * 0.942, cardW * 0.055, gold)
  }
  label(!room ? idx.progress(items[0]).name : '我的文明陈列室', w / 2, h - 125, 42)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject()), 'image/png'))
}

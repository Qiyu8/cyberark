import { createRoute, localDay } from './progress.js'
import { posterData, drawPoster } from './poster.js'
import { routeStore } from './storage.js'
import { credits } from './credits.js'

const $ = (id) => document.getElementById(id)
const image = (step) => 'world/plates/' + step.image
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const button = (key, title, primary = false) =>
  `<button class="btn ${primary ? 'primary' : ''}" data-do="${key}">${title}</button>`
const no = (step) => String(step + 1).padStart(2, '0')

export async function parisTour({ catalog, oldKeys, open, move, read, tone }) {
  const response = await fetch('data/curation/paris.json')
  if (!response.ok) throw Error('巴黎内容包加载失败')
  const route = createRoute(await response.json())
  const { steps } = route
  if (steps.some((step) => !catalog.byKey.has(step.key))) throw Error('巴黎目录版本不一致')
  const store = await routeStore(route, oldKeys)
  $('panel').addEventListener(
    'error',
    (e) => {
      const img = e.target
      if (img.matches?.('#trip img')) {
        const label = document.createElement('span')
        label.className = 'trip-placeholder'
        label.textContent = img.alt
        img.replaceWith(label)
      }
    },
    true,
  )
  const stats = () => route.stats(store.state)
  const thumb = (step) => `<img src="${image(step)}" alt="${esc(step.name)}">`
  const owned = (step) => store.state.cards[step.id]
  const grade = (step) => (owned(step) === 'rare' ? '✦ 稀有' : owned(step) ? '普通' : '尚未发现')
  const earned = () => steps.filter(owned)
  const names = ['探索路线', '我的卡册', '私人展墙', '每日回顾']
  const schedule = () => route.schedule(store.state)
  const reminder = () => (store.state.muted ? 0 : schedule().due.length)
  function hud() {
    const s = stats()
    $('paris').innerHTML =
      `<img src="world/plates/mona.jpg" alt=""><span>${s.next ? (earned().length ? '继续巴黎之旅' : '巴黎艺术之旅') : '巴黎 · 我的展览'}<small>${s.count} / 4 站　·　${s.xp} XP</small></span><b>›</b>`
    $('paris').hidden = false
    const n = reminder()
    if (n) $('paris').querySelector('small').textContent = '今日回顾 · ' + n + ' 题'
    const tab = document.querySelector('#trip [data-do="tab-3"]')
    if (tab) tab.textContent = names[3] + (n ? ' · ' + n : '')
  }
  function screen(tab, title, body, handle) {
    hud()
    const { xp, level } = stats()
    open(
      esc(title),
      `巴黎艺术之旅　 /　 Lv.${level}　·　${xp} XP`,
      `
      <div id="trip">
        <div class="trip-tabs">${names.map((n, i) => `<button data-do="tab-${i}" aria-pressed="${i === tab}">${n}${i === 3 && reminder() ? ' · ' + reminder() : ''}</button>`).join('')}</div>
        <div class="trip-storage" role="status" ${store.persistent ? 'hidden' : ''}>存储不可用，进度仅在本次游玩有效。</div>
        ${body}
      </div>`,
    )
    $('panel').classList.add('paris-panel')
    $('panelTitle').tabIndex = -1
    $('panelTitle').focus({ preventScroll: true })
    $('trip').onclick = async (e) => {
      const b = e.target.closest('[data-do]')
      if (!b || b.disabled) return
      const key = b.dataset.do
      if (key.startsWith('tab-')) return [home, album, exhibit, review][Number(key.slice(4))]()
      b.disabled = true
      try {
        await handle(key, b)
      } finally {
        b.disabled = false
      }
    }
  }
  function home() {
    const { count, next } = stats()
    screen(
      0,
      route.title,
      `
      <div class="trip-hero"><div><small>PARIS　 /　01　　约 5 分钟</small>
      <strong>${next ? '从一抹微笑，走进文艺复兴' : '四站完成 · 史诗套装'}</strong>
      <span>${next ? '观察画作，找出作者与收藏地。收集三张卡，就能办一场自己的展览。' : '你已串起两件作品、一位画家和一座博物馆。挑出三件，为它们讲一个故事。'}</span></div></div>
      <div class="trip-row"><b>探索进度　${count} / 4</b><span>${earned().length} 张藏品卡</span></div>
      <div class="trip-cards">${steps.map((s, i) => `<button data-do="${s.id}" class="${next === s ? 'current' : ''}">${thumb(s)}<small>${no(i)} · ${s.kind}</small><b>${s.name}</b><em>${grade(s)}</em></button>`).join('')}</div>
      <div class="trip-actions">${button('close', '自由探索')}${button('go', next ? (earned().length ? '继续 · ' + next.name : '开始探索　→') : store.state.wall ? '参观我的展览' : '开始布展', true)}</div>`,
      (key) => {
        if (key === 'close') return $('panel').close()
        if (key === 'go') return next ? station(next) : store.state.wall ? preview() : edit()
        station(route.byId.get(key))
      },
    )
  }
  function credit(s) {
    const [file, name, code] = credits[s.id]
    const [label, url] = route.sources[s.source]
    return `<div class="trip-credit"><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}" target="_blank" rel="noreferrer">${esc(name)}</a> · ${code === 'pd' ? '公有领域' : '<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>'}　<a href="${esc(url)}" target="_blank" rel="noreferrer">${esc(label)} ↗</a></div>`
  }
  function links(s) {
    return `<div class="trip-links">${route
      .related(s.id)
      .map(({ label, step }) => button('link-' + step.id, label + ' · ' + step.name + ' ↗'))
      .join('')}</div>`
  }
  function station(s, feedback = '', history = []) {
    const entry = catalog.byKey.get(s.key)
    const i = steps.indexOf(s)
    const done = owned(s) === 'rare'
    const { next } = stats()
    move(entry)
    const follow = () => (next ? station(next, '', [...history, s].slice(-10)) : edit())
    screen(
      0,
      s.name,
      `
      <div class="trip-row"><button data-do="back">‹　${history.length ? '上一站' : '路线总览'}</button><span>第 ${i + 1} 站 / 4　·　${s.kind}</span></div>
      <div class="trip-study">
        <div><div class="trip-art art-${s.id}">${thumb(s)}
        ${s.id === 'supper' ? '<svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L50 22L100 0M0 43L50 22L100 43" fill="none" stroke="#ffe89b" stroke-width=".5" stroke-dasharray="2 1"/><circle cx="50" cy="22" r="1.8" fill="#ffe89b"/></svg>' : ''}</div>
        ${credit(s)}</div>
        <div class="trip-task"><p>${s.intro}</p>
        ${button('observe', s.action, !done)}
        <div id="observation" hidden><p>${s.clue}</p></div>
        <div id="challenge" hidden><h3>${s.question}</h3>
        ${s.options.map((value, j) => button('answer-' + j, 'ABC'[j] + '　' + value)).join('')}</div>
        <div id="trip-feedback" role="status">${esc(feedback)}</div>
        ${
          done
            ? `<div class="trip-result"><b>✦ 稀有卡　·　${s.name}</b><p>${s.fact}</p>${!next ? '<strong>四站集齐　·　史诗套装已解锁</strong>' : ''}</div>
        ${button('next', next ? '下一站 · ' + next.name : '挑选三件藏品，开始布展', true)}`
            : ''
        }
        ${button('read', '阅读方舟原文')}
        </div>
      </div>
      ${done ? links(s) : ''}`,
      async (key, b) => {
        if (key === 'back') return history.length ? station(history.at(-1), '', history.slice(0, -1)) : home()
        if (key === 'read') return read(entry)
        if (key === 'next') return follow()
        if (key.startsWith('link-'))
          return station(route.byId.get(key.slice(5)), '', [...history, s].slice(-10))
        const root = $('trip')
        if (key === 'observe') {
          if (!owned(s)) {
            await discover(s.key)
            if (!root.isConnected) return
          }
          const on = root.querySelector('.trip-art').classList.toggle('revealed')
          b.textContent = on ? '还原画面' : s.action
          $('observation').hidden = !on
          $('challenge').hidden = done
          if (on && !done) $('challenge').scrollIntoView({ block: 'nearest' })
        }
        if (key.startsWith('answer-')) {
          const choice = Number(key.slice(7))
          if (choice !== s.answer) {
            $('trip-feedback').textContent = '再试一次 · ' + s.hint
            tone([294, 220])
            $('trip-feedback').scrollIntoView({ block: 'nearest' })
            return
          }
          const before = stats().xp
          await store.commit({ type: 'answer', id: s.id, choice })
          hud()
          if (!root.isConnected || !$('panel').open) return
          tone([523, 659, 784, 1046])
          station(s, '回答正确　+' + (stats().xp - before) + ' XP', history)
        }
      },
    )
  }

  function album() {
    screen(
      1,
      '我的卡册',
      `
      <div class="trip-row"><b>巴黎系列　${earned().length} / 4</b><span>${stats().count} 张稀有卡</span></div>
      <div class="trip-cards">${steps.map((s) => `<button data-do="${s.id}">${thumb(s)}<small>${s.kind}</small><b>${s.name}</b><em>${grade(s)}</em></button>`).join('')}</div>
      <p>${stats().next ? '观察获得普通卡，答对升级为稀有卡。' : '✦ 已集齐史诗套装「一幅画的朋友圈」'}<br>${store.state.wall ? '✦ 已获得成就「首次策展」' : '集齐任意三张卡，解锁首次策展成就。'}</p>
      <div class="trip-actions">${button('wall', '我的展览', true)}</div>`,
      (key) => {
        if (key === 'wall') return exhibit()
        const s = route.byId.get(key)
        owned(s) ? card(s) : station(s)
      },
    )
  }
  function card(s) {
    screen(
      1,
      s.name,
      `<div class="trip-study"><div><div class="trip-art">${thumb(s)}</div>${credit(s)}</div>
    <div class="trip-task"><h3>${grade(s)}　·　${s.kind}</h3>
    <p>${owned(s) === 'rare' ? s.fact : s.clue}</p>
    ${button('go', owned(s) === 'rare' ? '重温本站' : '完成挑战', true)}
    ${button('read', '阅读方舟原文')}${button('wall', '去布展')}${button('back', '返回卡册')}</div></div>${links(s)}`,
      (key) => {
        if (key === 'read') return read(catalog.byKey.get(s.key))
        if (key === 'wall') return edit()
        if (key === 'back') return album()
        station(key === 'go' ? s : route.byId.get(key.slice(5)))
      },
    )
  }
  function exhibit() {
    store.state.wall ? preview() : edit()
  }
  function edit() {
    const draft = structuredClone(store.state.draft)
    const { items, notes } = draft
    screen(
      2,
      '策划一场展览',
      `
      <label class="trip-title">展览名称<input id="wallTitle" maxlength="30" placeholder="为你的展览起个名字" value="${esc(draft.title)}"></label>
      <div class="trip-row"><b>从卡册选择三件藏品</b><span id="wallCount"></span></div>
      <div class="trip-links" id="wallChoices"></div>
      <div id="wallSlots"></div>
      <div class="trip-actions">${store.state.wall ? button('preview', '查看上次展览') : button('more', '继续探索')}${button('save', '保存并参观', true)}</div>`,
      async (key) => {
        if (key === 'more') return home()
        if (key === 'preview') return preview()
        if (key === 'save') {
          const first = !store.state.wall
          await store.commit({ type: 'save', draft: structuredClone(draft) })
          hud()
          if (root.isConnected && $('panel').open) preview(first)
          return
        }
        const [action, id] = key.split('-')
        const i = items.indexOf(id)
        if (action === 'toggle') {
          if (i >= 0) items.splice(i, 1)
          else if (items.length < 3) items.push(id)
        } else {
          const j = i + (action === 'up' ? -1 : 1)
          if (j >= 0 && j < items.length) [items[i], items[j]] = [items[j], items[i]]
        }
        draw()
        persist()
      },
    )
    const root = $('trip'),
      save = root.querySelector('[data-do="save"]')
    function validate() {
      save.disabled = items.length !== 3 || !draft.title.trim()
    }
    function persist() {
      validate()
      store
        .commit({ type: 'edit', draft: structuredClone(draft) })
        .then(() => (root.querySelector('.trip-storage').hidden = store.persistent))
    }
    function draw() {
      $('wallCount').textContent = items.length + ' / 3'
      $('wallChoices').innerHTML =
        earned()
          .map(
            (s) =>
              `<button class="btn" data-do="toggle-${s.id}" aria-pressed="${items.includes(s.id)}" ${!items.includes(s.id) && items.length === 3 ? 'disabled' : ''}>${items.includes(s.id) ? '✓ ' : '＋ '}${s.name}</button>`,
          )
          .join('') || '先去观察一件作品，获得你的第一张卡。'
      $('wallSlots').innerHTML = Array.from({ length: 3 }, (_, i) => {
        const id = items[i],
          s = route.byId.get(id)
        if (!s) return `<div class="trip-slot">${no(i)}　待选藏品</div>`
        return `<div class="trip-slot">${thumb(s)}<label>${no(i)}　${s.name}<input maxlength="120" data-note="${id}" value="${esc(notes[id] || '')}" placeholder="写一句策展说明（选填）"></label>
        <div>${i ? button('up-' + id, '上移') : ''}${i < items.length - 1 ? button('down-' + id, '下移') : ''}${button('toggle-' + id, '移除')}</div></div>`
      }).join('')
      validate()
    }
    root.oninput = (e) => {
      if (e.target.id === 'wallTitle') draft.title = e.target.value
      else notes[e.target.dataset.note] = e.target.value
      persist()
    }
    draw()
  }
  function preview(first = false) {
    const { title, items, notes } = store.state.wall
    screen(
      2,
      title,
      `
      <div class="trip-row"><b>${first ? '✦ 首次策展　+20 XP' : '私人展览'}</b><span>${store.persistent ? '仅保存在此浏览器' : '仅本次有效'}</span></div>
      <div class="trip-wall">${items
        .map((id, i) => {
          const s = route.byId.get(id)
          return `<button data-do="${id}">${thumb(s)}<small>Nº ${no(i)}</small><b>${s.name}</b><span>${esc(notes[id])}</span></button>`
        })
        .join('')}</div>
      <div class="trip-actions">${button('edit', '编辑展墙')}${button('review', '每日回顾')}${button('poster', '分享海报', true)}</div>`,
      (key) => {
        if (key === 'edit') return edit()
        if (key === 'poster') return poster()
        if (key === 'review') return review()
        read(catalog.byKey.get(route.byId.get(key).key))
      },
    )
  }
  function poster() {
    const wall = store.state.wall
    screen(
      2,
      '制作展览海报',
      `
      <div class="trip-study"><img id="poster" alt="展览海报预览" width="1080" height="1440">
      <div class="trip-task">
      <h3>巴黎艺术之旅 · 纪念版</h3>
      <p>海报和文案只含三件展品、展名和来源。策展说明与学习记录始终保密。</p>
      <label><input type="checkbox" id="useTitle"> 使用我填写的展名</label>
      <textarea id="posterCopy" readonly rows="5" aria-label="分享文案"></textarea>
      <a class="btn primary" id="downloadPoster" download="cyberark-paris.png">下载 PNG · 1080 × 1440</a>
      <small>也可右键或长按海报保存图片。</small>
      ${button('copy', '复制文案')}${button('back', '返回展墙')}
      <div id="posterStatus" role="status"></div></div></div>`,
      async (key) => {
        if (key === 'back') return preview()
        const status = $('posterStatus'),
          copy = $('posterCopy')
        if (key === 'copy') {
          try {
            await navigator.clipboard.writeText(copy.value)
            status.textContent = '文案已复制'
          } catch {
            copy.select()
            status.textContent = '已选中文案，请手动复制。'
          }
          return
        }
      },
    )
    function render() {
      const data = posterData(route, wall, $('useTitle').checked)
      $('posterCopy').value = data.text
      $('posterStatus').textContent = ''
      const canvas = document.createElement('canvas')
      drawPoster(canvas, data)
      $('poster').src = canvas.toDataURL('image/png')
      $('downloadPoster').href = $('poster').src
    }
    $('useTitle').onchange = render
    render()
  }
  function review() {
    const { all, pending, due, answered } = schedule()
    const when = (r) =>
      r.round === 3
        ? '已完成'
        : r.due <= localDay()
          ? '今日回顾'
          : r.due === localDay() + 1
            ? '明天'
            : new Date(r.due * 86400000).toISOString().slice(5, 10).replace('-', '月') + '日'
    const headline = !all.length
      ? '先解锁一张稀有卡'
      : due.length
        ? '今天还有 ' + due.length + ' 道题'
        : pending.length
          ? '下一次回顾 · ' + when(pending[0])
          : '三轮回顾全部完成'
    screen(
      3,
      '每日回顾',
      `
      <div class="trip-hero"><div><small>PARIS　 /　今日已答 ${answered} 题</small>
      <strong>${headline}</strong><span>首次答对后，在第 1、3、7 天换个角度再问。答错明天再试，保留所有卡牌和经验。</span></div></div>
      ${all.map((r) => `<div class="trip-slot">${thumb(r.step)}<b>${r.step.name}</b><span class="review-rounds">${r.round} / 3 轮</span><span>${when(r)}</span></div>`).join('')}
      <div class="trip-actions">${button('mute', store.state.muted ? '开启提醒' : '关闭提醒')}${button('go', due.length ? '开始回顾' : all.length ? '自由练习' : '探索路线', true)}</div>`,
      async (key, b) => {
        if (key === 'mute') {
          await store.commit({ type: 'reminders', enabled: !!store.state.muted })
          hud()
          if (b.isConnected && $('panel').open) review()
          return
        }
        const plan = schedule()
        if (!plan.all.length) return home()
        question(plan.due.length ? plan.due : plan.all, !plan.due.length)
      },
    )
  }
  function question(queue, practice, index = 0) {
    const { step, round } = queue[index]
    const [prompt, options, answer] = step.reviews[round % 3]
    let locked = false
    screen(
      3,
      practice ? '自由练习' : '今日回顾',
      `
      <div class="trip-row"><b>第 ${index + 1} / ${queue.length} 题</b><span>${practice ? '不影响回顾安排' : '第 ' + (round + 1) + ' 轮'}</span></div>
      <div class="trip-study"><div><div class="trip-art"><img src="${image(step)}" alt="本题配图"></div></div>
      <div class="trip-task"><h3>${prompt}</h3>
      <div id="reviewChoices">${options.map((opt, i) => button('pick-' + i, 'ABC'[i] + '　' + opt)).join('')}</div>
      <div id="reviewResult" role="status"></div></div></div>`,
      async (key, b) => {
        if (key === 'finish') return review()
        if (key === 'next') return question(queue, practice, index + 1)
        if (locked) return
        locked = true
        const choice = Number(key.slice(5))
        if (!practice) await store.commit({ type: 'review', id: step.id, round, choice })
        hud()
        if (!b.isConnected || !$('panel').open) return
        $('trip').querySelector('.trip-storage').hidden = store.persistent
        const correct = choice === answer
        tone(correct ? [523, 659, 784] : [294, 220])
        $('reviewChoices').hidden = true
        const last = index + 1 === queue.length
        const result = $('reviewResult')
        result.innerHTML = `<div class="trip-result"><b>${correct ? '答对了' : practice ? '再看一看' : '明天再试'} · ${options[answer]}</b><p>${step.fact}</p></div>
          ${button(last ? 'finish' : 'next', last ? '查看回顾计划' : '下一题', true)}`
        result.querySelector('button').focus()
      },
    )
  }
  function attach(entry) {
    const s = route.byKey.get(entry.key)
    if (!s) return
    const btn = document.createElement('button')
    btn.className = 'btn across trip-open'
    btn.textContent = '巴黎艺术之旅 · ' + s.name + '　›'
    btn.onclick = () => station(s)
    $('quiz').before(btn)
  }
  hud()
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) hud()
  })
  setInterval(hudIfDayChanged, 60000)
  let day = localDay()
  function hudIfDayChanged() {
    if (day === localDay()) return
    day = localDay()
    hud()
  }
  $('paris').onclick = home
  async function discover(key) {
    const s = route.byKey.get(key)
    if (!s || owned(s)) return
    const root = $('trip')
    await store.commit({ type: 'observe', id: s.id })
    hud()
    if (root?.isConnected) {
      const { xp, level } = stats()
      $('content').querySelector('.eyebrow').textContent =
        '巴黎艺术之旅　 /　 Lv.' + level + '　·　' + xp + ' XP'
      root.querySelector('.trip-storage').hidden = store.persistent
      if ($('trip-feedback')) $('trip-feedback').textContent = '已获普通卡 · ' + s.name + '　+5 XP'
    }
  }
  return { home, album, attach, discover }
}

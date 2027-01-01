import { journalMenu, linkReefArticles } from './reef-life.js'
// Positions use the same cross-section and metre scale as the diver.
const courses = [
  [
    '珊瑚回旋',
    23,
    [
      [-3, -4],
      [-9, -6],
      [-12, -2],
      [-5, -3],
      [1, -7],
      [6, -3],
      [11, -9],
      [4, -8],
      [-3, -4],
    ],
  ],
  [
    '海沟折返',
    29,
    [
      [1, -5],
      [8, -9],
      [12, -4],
      [18, -14],
      [24, -18],
      [28, -10],
      [21, -4],
      [15, -10],
      [7, -6],
      [1, -5],
    ],
  ],
  [
    '沉城纵贯',
    36,
    [
      [-6, -3],
      [0, -6],
      [9, -3],
      [14, -13],
      [20, -7],
      [27, -17],
      [19, -18],
      [12, -6],
      [5, -9],
      [-2, -3],
      [-6, -6],
    ],
  ],
]
const finds = [
  '月白螺',
  '孔雀贝',
  '琥珀海星',
  '蔷薇珊瑚',
  '夜光鹦鹉螺',
  '鲸歌石',
  '蓝晶海马',
  '沉船银币',
  '潮汐罗盘',
  '人鱼泪',
  '海神冠',
  '远古龙骨',
]
const sites = [-12, -8, -4, 1, 5, 9, 12, 15, 18, 21, 24, 28]
const distance = (p, [x, y]) => Math.hypot(p.x - x, p.y - y, p.z ?? 0)
const rank = (book) => Math.min(5, 1 + Math.floor(book.xp / 10))
const arrow = (p, [x, y]) => '→↗↑↖←↙↓↘'[(8 + Math.round((Math.atan2(y - p.y, x - p.x) * 4) / Math.PI)) % 8]

export function logbook(raw = {}) {
  const number = (n) => (Number.isFinite(n) && n > 0 ? n : 0)
  return {
    xp: number(raw?.xp),
    streak: number(raw?.streak),
    times: courses.map((_, i) => number(raw?.times?.[i])),
    finds: finds.filter((f) => Array.isArray(raw?.finds) && raw.finds.includes(f)),
  }
}

export function trialEngine(book, floor, random = Math.random) {
  let run,
    cooldown = 0,
    boost = 0,
    ping = 0,
    pulse
  function start(mode, p, course = 0) {
    boost = cooldown = ping = 0
    run = { mode, course, count: 0, elapsed: 0, left: 18, hazards: [], shield: 0 }
    if (mode === 'race') run.goal = courses[course][2][0]
    if (mode === 'hunt') {
      const bag = sites.map((_, i) => i).filter((i) => !book.finds.includes(finds[i]))
      const i = bag.length ? bag[Math.floor(random() * bag.length)] : Math.floor(random() * sites.length)
      const x = sites[i] + random() * 1.4 - 0.7
      run.find = finds[i]
      run.goal = [x, floor(x) + 1.65]
    }
    if (mode === 'rush') nextPearl(p)
  }
  function nextPearl(p) {
    const dir = p.x < -4 ? 1 : p.x > 19 ? -1 : random() < 0.5 ? -1 : 1
    const x = p.x + dir * (6 + random() * 3)
    const y = Math.max(floor(x) + 2, Math.min(-2, p.y + random() * 10 - 5))
    run.goal = [x, y]
    run.hazards = Array.from({ length: Math.min(4, 1 + Math.floor(run.count / 3)) }, (_, i) => {
      const k = (i + 1) / (2 + Math.min(3, Math.floor(run.count / 3)))
      const u = p.x + (x - p.x) * k
      return { x: u, base: Math.max(floor(u) + 2, Math.min(-2, p.y + (y - p.y) * k)), phase: random() * 6.28 }
    })
  }
  function finish(reason) {
    const { mode, course, count, elapsed, find } = run
    run = null
    ping = boost = 0
    let xp = 0,
      reward = 0,
      title = reason
    if (mode === 'race' && !reason) {
      const record = !book.times[course] || elapsed < book.times[course]
      if (record) book.times[course] = elapsed
      title = (record ? '新纪录' : '完赛') + ' · ' + elapsed.toFixed(1) + ' 秒'
      xp = reward = 4 + Math.floor((courses[course][1] - elapsed) / 5)
    }
    if (mode === 'hunt' && !reason) {
      const fresh = !book.finds.includes(find)
      if (fresh) book.finds.push(find)
      title = (fresh ? '新藏品 · ' : '打捞成功 · ') + find
      xp = reward = fresh ? 4 : 2
    }
    if (mode === 'rush') {
      title = (count > book.streak ? '新纪录' : reason) + ' · 连收 ' + count + ' 颗'
      book.streak = Math.max(book.streak, count)
      xp = reward = Math.min(15, count)
    }
    book.xp += xp
    return { title, xp, reward }
  }
  function skill(p) {
    if (cooldown > 0 && !(run?.mode === 'hunt' && ping && distance(p, run.goal) <= 1.45)) return
    if (run?.mode !== 'hunt') {
      boost = 0.55
      cooldown = 4.2 - rank(book) * 0.4
    } else if (distance(p, run.goal) > 1.45) {
      ping = 3
      pulse = { ...p }
      cooldown = 2
    } else if (Math.abs(Math.sin(run.elapsed * 3)) < 0.45) return finish()
    else {
      ping = 0
      cooldown = 0.48
      return { message: '错过窗口 · 等指针进入金色区域再打捞' }
    }
  }
  function step(dt, p) {
    cooldown = Math.max(0, cooldown - dt)
    boost = Math.max(0, boost - dt)
    ping = Math.max(0, ping - dt)
    if (!run) return
    const r = run
    const d = distance(p, r.goal)
    if (r.mode === 'race') {
      const [, limit, path] = courses[r.course]
      if (r.count) r.elapsed += dt
      if (r.elapsed > limit) return finish('超时 · 试试在直道冲刺')
      if (d < 1) {
        if (++r.count === path.length) return finish()
        r.goal = path[r.count]
        cooldown = 0
        return { message: r.count === 1 ? '计时开始 · 每次穿环刷新冲刺' : '穿环成功 · 冲刺就绪' }
      }
    } else if (r.mode === 'hunt') r.elapsed += dt
    else {
      r.elapsed += dt
      r.left -= dt
      r.shield = Math.max(0, r.shield - dt)
      let hit = false
      for (const h of r.hazards) {
        h.y = h.base + 1.24 * Math.sin(r.elapsed * 2 + h.phase)
        if (!r.shield && Math.hypot(p.x - h.x, p.y - h.y, p.z ?? 0) < 0.85) {
          r.left -= 4
          r.shield = 1.3
          hit = true
        }
      }
      if (r.left <= 0) return finish('时间到')
      if (d < 0.9) {
        r.count++
        const bonus = Math.max(1, 4 - Math.floor(r.count / 4))
        r.left = Math.min(18, r.left + bonus)
        nextPearl(p)
        return { message: '连收 ' + r.count + ' 颗 · 续时 +' + bonus + ' 秒' }
      }
      if (hit) return { message: '碰到海胆 · 扣 4 秒' }
    }
  }
  return {
    start,
    skill,
    step,
    finish,
    get run() {
      return run
    },
    get boost() {
      return boost
    },
    get cooldown() {
      return cooldown
    },
    get ping() {
      return ping
    },
    get pulse() {
      return pulse
    },
  }
}

function drawTrial(engine, add, p, t) {
  const r = engine.run
  if (engine.boost) {
    add('halo', 0x51faff, p.x, p.y, p.z, 2.2, 0.92, 1)
    for (let j = -1; j <= 1; j++)
      add('glow', 0xbaffff, p.x - p.dir * (1.4 + j * 0.15), p.y + 0.16 * j, p.z, 0.54, 0.016, 0.02)
  }
  if (!r) return
  const [x, y] = r.goal
  if (r.mode === 'race') {
    const c = r.count ? 0x59ffec : 0xffdc76
    for (const radius of [0.93, 1.06]) add('wave', c, x, y, 0, radius, radius, 0.2, 0, Math.PI / 2)
    for (let j = 0; j < 8; j++) {
      const a = t + (j * Math.PI) / 4
      add('halo', c, x, y + Math.sin(a), Math.cos(a), 0.56, 0.56, 1)
    }
    const next = courses[r.course][2][r.count + 1]
    if (next) add('wave', 0x66bbcb, ...next, 0, 0.62, 0.62, 0.15, 0, Math.PI / 2)
  } else if (r.mode === 'hunt') {
    if (engine.ping > 2) {
      const size = (3 - engine.ping) * 7
      add('wave', 0x6bf9ff, engine.pulse.x, engine.pulse.y, engine.pulse.z, size, size, 0.08)
    }
    if (engine.ping || distance(p, r.goal) <= 2.4) {
      for (let j = -3; j <= 3; j++)
        add('ball', j % 2 ? 0xf19cab : 0xffd3bd, x + j * 0.112, y - 0.1, 0.4, 0.105, 0.34, 0.12, -j * 0.29)
      add('glow', 0xfff8cd, x, y + 0.12, 0.61, 0.16, 0.16, 0.16)
      add('halo', 0xffbe60, x, y + 0.1, 0.68, 1.35, 1.35, 1)
    }
  } else {
    add('ball', 0xffdf66, x, y, 0.25, 0.32, 0.32, 0.32)
    add('glow', 0xfffbd4, x - 0.09, y + 0.09, 0.55, 0.084, 0.084, 0.05)
    add('halo', 0xffc552, x, y, 0.61, 1.25, 1.25, 1)
    for (const h of r.hazards) {
      const v = h.y ?? h.base
      add('ball', 0x751748, h.x, v, 0.2, 0.38, 0.38, 0.38)
      add('halo', 0xff2974, h.x, v, 0.65, 1.27, 1.27, 1)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + t
        add(
          'peak',
          0xff4b77,
          h.x + 0.42 * Math.cos(a),
          v + 0.42 * Math.sin(a),
          0.28,
          0.09,
          0.46,
          0.09,
          a - Math.PI / 2,
        )
      }
    }
  }
}

export function mountTrials({ tracking, ui, state, p, floor, save, earn, tell, resume, ready, bearingTo }) {
  const book = (state.trials = logbook(state.trials))
  const engine = trialEngine(book, floor)
  ui.insertAdjacentHTML(
    'beforeend',
    `
    <button class="trialOpen"><kbd>Q</kbd>潜水挑战</button>
    <div class="trialBearing" hidden>➤</div>
    <div class="trialGauge" hidden><i></i></div>
    <section class="trialPanel" hidden role="dialog" aria-label="潜水挑战"></section>`,
  )
  const get = (sel) => ui.querySelector(sel)
  const panel = get('.trialPanel'),
    open = get('.trialOpen'),
    gauge = get('.trialGauge')
  const bearing = get('.trialBearing')
  const skill = get('.trialSkill')
  const label = get('.trialSkill span')
  const goal = get('.diveGoal')
  let course = book.times.findIndex((n) => !n)
  if (course < 0) course = 0
  let result = ''
  function close() {
    panel.hidden = true
    for (const button of ui.querySelectorAll(':scope > button, .diveActions button')) button.inert = false
    resume()
    open.blur()
  }
  function menu() {
    if (!ready()) return
    resume()
    for (const button of ui.querySelectorAll(':scope > button, .diveActions button')) button.inert = true
    panel.hidden = false
    panel.scrollTop = 0
    const best = book.times[course]
    const level = rank(book)
    panel.innerHTML = `<article>
      <header><div><small>潜水执照　Lv.${level}　·　${level === 5 ? '已满级' : '距升级 ' + (level * 10 - book.xp) + ' 经验'}　·　冲刺冷却 ${(4.2 - level * 0.4).toFixed(1)} 秒</small>
      <h2>潜水挑战</h2></div><button data-close>继续游泳 ×</button></header>
      ${result ? '<strong class="trialResult">' + result + '</strong>' : ''}
      ${engine.run ? '<div class="trialResult">挑战已暂停　<button data-end>结束本轮</button></div>' : ''}
      ${tracking && !engine.run ? journalMenu(state.species, tracking.current()) : ''}
      <div class="trialModes">
      <div><b>逐浪穿环</b><p>游进金环开始计时，沿箭头穿过青环。每过一环，冲刺立刻恢复。</p>
      <button class="trialCourse" data-course>路线 ${course + 1} / 3 · ${courses[course][0]}　›</button>
      <small>限时 ${courses[course][1]} 秒 · ${best ? '最佳 ' + best.toFixed(1) + ' 秒' : '尚未完赛'}</small>
      <button data-play="race">开始竞速</button></div>
      <div><b>声呐寻珍</b><p>发射声呐获取方位，靠近发光贝壳，指针进入金区时按打捞。优先发现未收录藏品。</p>
      <small>藏品 ${book.finds.length} / 12 · 新藏品 +4 海珠</small>
      <button data-play="hunt">出发寻珍</button></div>
      <div><b>海胆突围</b><p>追逐金珠续时，避开会移动的红刺海胆。碰撞扣 4 秒，越往后海胆越密。</p>
      <small>最高连收 ${book.streak} 颗 · 每轮最多 15 海珠</small>
      <button data-play="rush">挑战连收</button></div>
      </div>
      <details><summary>海藏图鉴　${book.finds.length} / 12</summary><div>${finds.map((f) => (book.finds.includes(f) ? '<b>✦ ' + f + '</b>' : '<span>◇ 未发现</span>')).join('')}</div></details>
      <a class="marineRanking" target="_blank" rel="noopener" href="entity-list.html?cat=science&amp;sub=biology%2Fmost-expensive-marine-lifeTop50">世界最贵海洋生物 Top50 · 查看介绍与价格 ↗</a>
      <footer>拖动转向 · WASD 游泳 · 空格上浮 · Shift 下潜 · F 使用技能 · Q 暂停或继续<br>挑战奖励自动存入三界集市，升级可缩短冲刺冷却。</footer>
    </article>`
    get('[data-close]').onclick = close
    const journal = panel.querySelector('.reefBook')
    if (journal) linkReefArticles(journal)
    const missing = panel.querySelector('[data-missing]')
    if (missing) {
      missing.onchange = () => {
        for (const button of panel.querySelectorAll('.reefBook .found')) button.parentElement.hidden = missing.checked
      }
      get('[data-auto]').onclick = () => {
        tracking.select('auto')
        close()
      }
    }
    for (const button of panel.querySelectorAll('[data-track]'))
      button.onclick = () => {
        tracking.select(Number(button.dataset.track))
        close()
      }
    get('[data-course]').onclick = () => {
      course = (course + 1) % courses.length
      menu()
    }
    if (engine.run) get('[data-end]').onclick = () => handle(engine.finish('本轮结束'))
    for (const button of panel.querySelectorAll('[data-play]')) {
      button.disabled = !!engine.run
      button.onclick = () => {
        result = ''
        engine.start(button.dataset.play, p, course)
        close()
        tell(
          {
            race: '游进金环开始 · F 冲刺',
            hunt: '按 F 发射声呐，沿回波寻找贝壳',
            rush: '追金珠续时 · 避开红色海胆',
          }[button.dataset.play],
          2.3,
        )
      }
    }
    get('[data-close]').focus({ preventScroll: true })
  }
  function handle(event, silent = false) {
    if (!event) return
    if (event.message) return tell(event.message, 1.2)
    const n = event.reward ? earn('sea', event.reward) : 0
    save()
    result = event.title + (event.xp ? '　经验 +' + event.xp + '　海珠 +' + (n ?? event.reward) : '')
    if (silent) return
    tell(result, 3)
    menu()
  }
  function toggle() {
    if (panel.hidden) {
      result = ''
      menu()
    } else close()
  }
  function activate() {
    if (ready() && panel.hidden) handle(engine.skill(p))
  }
  open.onclick = toggle
  skill.onclick = activate
  function draw(add, t) {
    const r = engine.run
    const hunt = r?.mode === 'hunt'
    const near = hunt && distance(p, r.goal) <= 1.45
    const waiting = engine.cooldown > 0 && !(near && engine.ping)
    const text = waiting ? engine.cooldown.toFixed(1) + 's' : near ? '打捞' : hunt ? '声呐' : '冲刺'
    if (label.textContent !== text) label.textContent = text
    skill.disabled = waiting
    gauge.hidden = !near
    if (near) gauge.firstChild.style.left = 50 + 50 * Math.sin(r.elapsed * 3) + '%'
    bearing.hidden = !r || distance(p, r.goal) < 2.1 || (hunt && !engine.ping)
    if (!bearing.hidden) {
      const [x, y] = r.goal
      bearing.style.transform =
        'translate(-50%,-50%) rotate(' +
        (bearingTo?.(r.goal).angle ?? Math.atan2(p.y - y, x - p.x)) +
        'rad) translateX(min(19vmin,128px))'
    }
    drawTrial(engine, add, p, t)
    if (!r) return
    const d = Math.ceil(distance(p, r.goal))
    const dir = bearingTo?.(r.goal).text ?? arrow(p, r.goal) + ' ' + d + 'm'
    let status
    if (hunt) status = near ? '金区按打捞' : engine.ping || d <= 3 ? '回波 ' + dir : '声呐寻珍 · ' + d + 'm'
    if (r.mode === 'race') {
      const [, limit, path] = courses[r.course]
      status =
        (r.count ? r.count + '/' + path.length + ' · ' + (limit - r.elapsed).toFixed(1) + 's' : '起点') +
        ' ' +
        dir
    }
    if (r.mode === 'rush') status = '×' + r.count + ' · ' + r.left.toFixed(1) + 's ' + dir
    goal.firstChild.textContent = status
    goal.lastChild.textContent = hunt
      ? '声呐定位 · 靠近后打捞'
      : r.mode === 'rush'
        ? '金珠续时 · 避开海胆'
        : courses[r.course][0] + ' · 穿环刷新冲刺'
  }
  return {
    toggle,
    activate,
    draw,
    dispose() {
      if (engine.run?.mode === 'rush') handle(engine.finish('本轮结束'), true)
    },
    step(dt) {
      handle(engine.step(dt, p))
    },
    fail() {
      if (engine.run) handle(engine.finish('氧气耗尽'))
    },
    get paused() {
      return !panel.hidden
    },
    get active() {
      return !!engine.run
    },
    get boosting() {
      return engine.boost > 0
    },
  }
}

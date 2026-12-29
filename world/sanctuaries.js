import { weatherPanel } from './weather-panel.js'
import { spirits } from './spirit-data.js'
import { skyAt, wrap, weatherNames, climateField, portal, chamber } from './sanctuary-world.js'

export const sanctuaries = {
  athens: {
    isle: '雅典卫城',
    name: '月桂回廊',
    ability: '洞察',
    block: '幻墙',
    treasure: '猫头鹰浮雕',
    x: -4.3,
    z: 10.7,
    hour: 6,
    stone: 0x276460,
    ground: 0x7ab7a1,
    glow: 0x6effc8,
    clue: '晨雾笼罩月桂树时，循书页的微光寻找被遮住的道路。',
    map: ['##.X.##', '*..#..*', '.##@##.', '..@..#.', '##.#.@.', '...#.#.', '.##S...'],
  },
  giza: {
    isle: '吉萨高地',
    name: '日轮地窟',
    ability: '掘沙',
    block: '流沙',
    treasure: '镀金日轮',
    x: 4.3,
    z: 11.2,
    hour: 12,
    stone: 0x97501e,
    ground: 0xe9ae65,
    glow: 0xffdc7f,
    clue: '太阳升至金字塔尖，石门后的风把道路埋进沙里。',
    map: ['...X###', '.#@..#*', '@#.##..', '*#...@#', '.##.#..', '..@.##.', '##.S...'],
  },
  beijing: {
    isle: '京华古都',
    name: '雪灯秘阁',
    ability: '解印',
    block: '朱印',
    treasure: '琉璃宫灯',
    x: -4.1,
    z: 11.5,
    hour: 18,
    stone: 0x85404a,
    ground: 0xb87166,
    glow: 0xffd5ab,
    clue: '暮雪落下，雪中两盏灯正等着你带回朱门之外。',
    map: ['*#.X.#*', '...#...', '##@#@##', '.......', '.#.#.#.', '...@...', '###S###'],
  },
  rome: {
    isle: '罗马古城',
    name: '雨神暗渠',
    ability: '碎岩',
    block: '断石',
    treasure: '青铜拱券',
    x: 4.2,
    z: 10.9,
    hour: 15,
    stone: 0x4a5071,
    ground: 0x8994b6,
    glow: 0x9bd8ff,
    clue: '午后的阵雨漫过石阶，破开堵住古代水道的碎石。',
    map: ['##.X..*', '...##@#', '.#@#...', '.#..@#.', '@##.##.', '*..#...', '##.S.##'],
  },
  paris: {
    isle: '艺术之都',
    name: '潮汐画室',
    ability: '入画',
    block: '画框',
    treasure: '星海珐琅盒',
    x: -4.4,
    z: 10.8,
    hour: 21,
    stone: 0x643d80,
    ground: 0xa986bd,
    glow: 0xe7acff,
    clue: '雨夜里水彩沿石阶流淌，走进画中找回两片星光。',
    map: ['...X...', '@##.##@', '..#.#..', '#*#@#*#', '..#.#..', '.#...#.', '...S...'],
  },
}
export function newChamber(id) {
  return { at: sanctuaries[id].map.join('').indexOf('S'), opened: [], taken: [], finished: false }
}
export function stepInto(id, run, next) {
  if (run.finished || !Number.isInteger(next) || next < 0 || next > 48) return 'wall'
  const dx = (next % 7) - (run.at % 7),
    dz = Math.floor(next / 7) - Math.floor(run.at / 7)
  if (Math.abs(dx) + Math.abs(dz) !== 1) return 'wall'
  const tile = sanctuaries[id].map[Math.floor(next / 7)][next % 7]
  if (tile === '#') return 'wall'
  if (tile === '@' && !run.opened.includes(next)) return 'sealed'
  if (tile === 'X' && run.taken.length < 2) return 'locked'
  run.at = next
  if (tile === 'X') {
    run.finished = true
    return 'finish'
  }
  if (tile === '*' && !run.taken.includes(next)) {
    run.taken.push(next)
    return 'gem'
  }
  return 'walk'
}
export function releaseSeals(id, run) {
  const unlocked = [1, -1, 7, -7]
    .map((d) => d + run.at)
    .filter((index) => stepIntoPreview(id, run, index) === 'sealed')
  run.opened.push(...unlocked)
  return unlocked.length
}
function stepIntoPreview(id, run, next) {
  return stepInto(id, { ...run, taken: [...run.taken] }, next)
}
// Preview the nearest unclaimed object. The route may include a seal, but
// neither auxiliary power alters the seal set or bypasses a local ability.
export function currentPath(id, run) {
  const queue = [[run.at]],
    seen = new Set([run.at])
  for (const path of queue) {
    const at = path.at(-1)
    for (const next of [at - 7, at - 1, at + 1, at + 7]) {
      if (seen.has(next)) continue
      const result = stepIntoPreview(id, { ...run, at }, next)
      if (result === 'wall' || result === 'locked') continue
      if (result === 'gem' || result === 'finish') return [...path.slice(1), next]
      queue.push([...path, next])
      seen.add(next)
    }
  }
  return []
}
export function glidePath(id, run) {
  const path = currentPath(id, run).slice(0, 3)
  const block = path.findIndex(
    (at, i) => stepIntoPreview(id, { ...run, at: i ? path[i - 1] : run.at }, at) === 'sealed',
  )
  return block < 0 ? path : path.slice(0, block)
}
const timeText = (h) =>
  String(Math.floor(wrap(h))).padStart(2, '0') +
  ':' +
  String(Math.floor(wrap(h) * 60 + 1e-8) % 60).padStart(2, '0')
const windows = (site) => timeText(site.hour) + '–' + timeText(site.hour + 3)
const ready = (id, h) => Math.floor(h / 3) === sanctuaries[id].hour / 3

export function createSanctuaries({
  game,
  state,
  save,
  tone,
  toast,
  progress,
  environment,
  stop: stopMotion,
}) {
  const dialog = document.createElement('dialog')
  dialog.id = 'sanctuaries'
  dialog.setAttribute('aria-label', '秘境手册')
  const clock = document.createElement('button')
  clock.id = 'sanctuaryClock'
  clock.title = '调整天气与时间 · H 打开秘境地图'
  const enter = document.createElement('button')
  enter.id = 'sanctuaryEnter'
  clock.hidden = enter.hidden = true
  document.body.append(dialog, clock, enter)
  const particles = climateField(game.scene)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const isle = () => {
    const here = game.currentIsland()
    return here?.id || here || 'athens'
  }
  state.secrets ??= []
  if (!Object.hasOwn(weatherNames, state.weatherMode)) state.weatherMode = 'auto'
  state.timePaused = state.timePaused === true
  const forecast = (id) => weatherNames[skyAt(id, sanctuaries[id].hour, state.weatherMode).weather]
  let hour = Number.isFinite(state.hour) ? wrap(state.hour) : 9
  let current,
    gate,
    view,
    stop,
    atGate = false,
    lastTick = -1
  const find = (selector) => dialog.querySelector(selector)
  const local = (id) => spirits.filter((s) => s.world === id)
  const companion = (id) =>
    local(id).find((s) => state.owned[s.id] && state.active === s.id) ||
    local(id).find((s) => state.owned[s.id])
  function tick(id) {
    const sky = skyAt(id, hour, state.weatherMode)
    environment.manualTime = state.timePaused
    Object.assign(environment, sky)
    state.hour = hour
    const stamp = Math.floor(hour * 60)
    if (lastTick !== stamp || current !== id) {
      clock.textContent =
        (sky.night > 0.5 ? '☾ ' : '☀ ') + timeText(hour) + ' · ' + weatherNames[sky.weather] + '　⌃'
      lastTick = stamp
      controls.refresh()
    }
  }
  const controls = weatherPanel(
    clock,
    state,
    (h, persist) => {
      hour = h
      lastTick = -1
      tick(isle())
      if (persist) save()
    },
    () => progress.open('sanctuaries'),
    stopMotion,
  )
  tick(isle())
  function update(ctx) {
    if (!ctx) {
      controls.hide()
      enter.hidden = clock.hidden = true
      gate?.dispose()
      gate = null
      atGate = false
      particles.update(null)
      return
    }
    const id = ctx.island
    const site = sanctuaries[id]
    if (!site) return
    if (!state.timePaused) hour = wrap(hour + Math.max(0, ctx.dt || 0) / 30)
    tick(id)
    clock.hidden = false
    if (id !== current) {
      gate?.dispose()
      gate = null
      current = id
    }
    const distance = Math.hypot(ctx.p.x - site.x, ctx.p.z - site.z)
    if (distance < 32) {
      gate ??= portal(game.scene, site, game.elevationAt(site.x, site.z))
      gate.update(ctx.time, ready(id, hour))
    } else if (gate) {
      gate.dispose()
      gate = null
    }
    particles.update(reduced ? null : ctx.p, ctx.time, environment.weather)
    atGate = distance < 2.28 && !ctx.altitude && !ctx.c
    enter.hidden = !atGate
    if (atGate) {
      const label =
        'L · ' + site.name + '　' + (state.secrets.includes(id) ? '重访' : ready(id, hour) ? '调查' : '扎营')
      if (enter.textContent !== label) enter.textContent = label
    }
  }
  function cleanup() {
    stop?.()
    stop = undefined
    view = null
  }
  function close() {
    cleanup()
    if (dialog.open) dialog.close()
  }
  function page(title, body) {
    cleanup()
    dialog.innerHTML =
      '<header><div><small>秘境手册　/　遗宝 ' +
      state.secrets.length +
      ' / 5</small><h2>' +
      title +
      '</h2></div><button aria-label="关闭秘境" class="scClose">×</button></header>' +
      body
    find('.scClose').onclick = close
    if (!dialog.open) dialog.showModal()
    find('.scClose').focus()
    dialog.scrollTop = 0
  }
  function open() {
    game.cancel()
    const id = isle()
    page(
      '五岛秘境',
      `<div class="scTime"><b>${timeText(hour)}　${weatherNames[skyAt(id, hour, state.weatherMode).weather]}</b><button id="scCamp">扎营至下个时段　+3 小时</button></div>
   <p>${state.timePaused ? '时间已暂停。' : '每 30 秒过去一小时。'}带上当地精灵，在指定时段进入秘境。抵达入口可直接扎营等候。</p>
   <div class="scList">${Object.entries(sanctuaries)
     .map(
       ([key, s]) => `<button data-isle="${key}" style="--sc-glow:#${s.glow.toString(16)}">
   <span class="scEmblem">${['☽', '☀', '❄', '♜', '✦'][Object.keys(sanctuaries).indexOf(key)]}</span>
   <span><b>${s.name}　<small>${s.isle}</small></b><small>${windows(s)} · ${forecast(key)}　${s.ability} ${companion(key) ? '✓' : '未习得'}</small></span>
   <span>${state.secrets.includes(key) ? '✓ ' + s.treasure : key === id && atGate ? '调查 ›' : '前往 ›'}</span></button>`,
     )
     .join('')}</div>`,
    )
    find('#scCamp').onclick = () => {
      hour = wrap(hour + 3)
      tick(id)
      save()
      tone([330, 494])
      open()
    }
    for (const button of dialog.querySelectorAll('[data-isle]'))
      button.onclick = () => {
        const key = button.dataset.isle,
          s = sanctuaries[key]
        if (key === id && atGate) return inspect(id)
        close()
        progress.travel(key)
        const sign = Math.sign(s.x)
        if (!game.arrive(s.x - sign * 1.44, s.z + 1.43, sign > 0 ? -Math.PI / 2 : Math.PI / 2))
          return toast('请在主岛花园寻找发光石门')
        atGate = true
        toast('抵达' + s.name + ' · 按 L 调查石门')
      }
  }
  function inspect(id) {
    game.cancel()
    const s = sanctuaries[id],
      helper = companion(id)
    const valid = ready(id, hour) || state.secrets.includes(id)
    const info = !helper
      ? '按 C 查看精灵图鉴，寻找 ' +
        local(id)
          .map((x) => x.name)
          .join('、') +
        ' 中的任意一只。靠近后按 Z 捕获。'
      : !valid
        ? '入口沉睡中。可以在此扎营，等候' + forecast(id) + '来临。'
        : '由' + progress.name(helper.id) + '施展「' + s.ability + '」，解除' + s.block + '。'
    page(
      s.name,
      `<div class="scTime"><b>${s.isle}　${timeText(hour)} · ${weatherNames[skyAt(id, hour, state.weatherMode).weather]}</b></div><p>${s.clue}</p>
   <div class="scLegend"><b>${s.ability}　·　${forecast(id)} ${windows(s)}</b><p>${info}</p></div>
   <button class="scGo">${!helper ? '查看精灵图鉴' : !valid ? '扎营至 ' + timeText(s.hour) : '进入秘境'}</button><button class="scBack">返回秘境地图</button>`,
    )
    find('.scBack').onclick = open
    find('.scGo').onclick = () => {
      if (!helper) {
        close()
        progress.open('spirits')
        return
      }
      if (!valid) {
        hour = s.hour + 0.02
        tick(id)
        save()
        tone([294, 392, 587])
        inspect(id)
        return
      }
      progress.follow(helper.id)
      explore(id, helper)
    }
  }
  function explore(id, helper) {
    const s = sanctuaries[id],
      run = newChamber(id)
    page(
      s.name,
      `<div class="scStats"><b>◆ 记忆碎片　0 / 2</b><span>${progress.name(helper.id)} · ${s.ability}</span></div>
   <div class="scStage"></div>
   <div class="scAssist" hidden></div>
   <p role="status" class="scHint">收集两枚金色晶体，抵达上方宝箱。靠近${s.block}使用能力。</p>
   <div class="scKeys"><button data-step="-1" aria-label="左">←</button><button data-step="-7" aria-label="上">↑</button><button data-step="7" aria-label="下">↓</button><button data-step="1" aria-label="右">→</button><button data-step="0">${s.ability} · L</button></div>
   <small>用方向键、WASD 或点亮圈移动 · 按 L 施展精灵能力</small>`,
    )
    const hint = find('.scHint')
    const assist = find('.scAssist')
    for (const world of ['dive', 'skies']) {
      const ally = companion(world)
      if (!ally) continue
      assist.hidden = false
      const b = document.createElement('button')
      const water = world === 'dive'
      b.textContent = water ? '潜流 · 照亮路线' : '御风 · 滑行三格'
      b.title =
        progress.name(ally.id) +
        (water ? '可照亮至下一个目标的最短路线。' : '可滑行到下一道障碍前，无法跨越封印。')
      b.onclick = () => {
        const path = water ? currentPath(id, run) : glidePath(id, run)
        if (water) {
          run.lights = new Set(path)
          hint.textContent = '沿蓝光前进。遇到' + s.block + '要靠近按 L。'
          tone([294, 440, 588])
        } else {
          if (!path.length) {
            hint.textContent = '前路受阻，先按 L 解除' + s.block + '。'
            return
          }
          tone([392, 587])
          for (const at of path) act(at - run.at)
        }
      }
      assist.append(b)
    }
    function act(d) {
      const target = run.at + d
      if (d === 0) {
        if (releaseSeals(id, run)) {
          tone([330, 494, 660])
          hint.textContent = '「' + s.ability + '」生效，附近的' + s.block + '已解除！'
        } else hint.textContent = '走到' + s.block + '旁边，再按 L。'
        return
      }
      const result = stepInto(id, run, target)
      run.lights?.delete(run.at)
      if (result === 'finish') {
        const fresh = !state.secrets.includes(id)
        let award = 0
        if (fresh) {
          state.secrets.push(id)
          award = progress.xp(helper.id, 45)
          save()
        }
        tone([392, 494, 587, 784, 988])
        page(
          s.treasure,
          `<div class="scLegend"><b>✦　${s.name} · 已探索</b><p>${fresh ? progress.name(helper.id) + (award ? ' 获得 ' + award + ' 点经验。' : ' 已满级。') + '遗宝已存入秘境手册。' : '你已收藏这件遗宝。重访不会重复发放经验。'}</p></div><button class="scGo">查看秘境收藏</button>`,
        )
        find('.scGo').onclick = open
        return
      }
      if (result === 'gem') {
        tone([523, 784])
        find('.scStats b').textContent = '◆ 记忆碎片　' + run.taken.length + ' / 2'
      }
      hint.textContent =
        result === 'wall'
          ? '只能向相邻的亮圈移动。'
          : result === 'locked'
            ? '宝箱还缺 ' + (2 - run.taken.length) + ' 枚碎片。'
            : result === 'sealed'
              ? '按 L 施展「' + s.ability + '」解除' + s.block + '。'
              : run.taken.length === 2
                ? '碎片齐了，前往上方的宝箱。'
                : '寻找金色晶体，靠近' + s.block + '按 L。'
    }
    view = act
    for (const button of dialog.querySelectorAll('[data-step]'))
      button.onclick = () => act(Number(button.dataset.step))
    stop = chamber(
      find('.scStage'),
      s,
      run,
      (index) => act(index - run.at),
      helper,
      state.owned[helper.id].evolved,
    )
  }
  function interact() {
    if (!atGate) return false
    inspect(isle())
    return true
  }
  dialog.addEventListener('keydown', (e) => {
    if (!view || e.altKey || e.ctrlKey || e.metaKey) return
    const d = {
      ArrowUp: -7,
      KeyW: -7,
      ArrowDown: 7,
      KeyS: 7,
      ArrowLeft: -1,
      KeyA: -1,
      ArrowRight: 1,
      KeyD: 1,
      KeyL: 0,
    }[e.code]
    if (d === undefined) return
    e.preventDefault()
    e.stopPropagation()
    if (!e.repeat) view(d)
  })
  dialog.onclose = () => {
    if (!dialog.open) cleanup()
  }
  dialog.onclick = (e) => {
    if (e.target === dialog) close()
  }
  enter.onclick = interact
  return {
    update,
    open,
    interact,
    close,
    get visible() {
      return dialog.open
    },
    dispose() {
      close()
      gate?.dispose()
      particles.dispose()
      dialog.remove()
      controls.dispose()
      clock.remove()
      enter.remove()
    },
  }
}

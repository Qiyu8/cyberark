import * as T from '../vendor/three.module.min.js'
import { islands } from './atlas.js'
import { spirits, spiritById } from './spirit-data.js'
import { buildSpirit } from './spirit-models.js'

const worlds = Object.fromEntries([
  ...islands.map((i) => [i.id, i.name]),
  ['dive', '海洋'],
  ['skies', '云海'],
])
const ids = islands.map((i) => i.id)
const order = (id) => spirits.findIndex((d) => d.id === id)
const hex = (d) => '#' + d.color.toString(16).padStart(6, '0')
const habitat = (d) =>
  ids.includes(d.world) ? d.world : ids[spirits.filter((v) => v.world === d.world).indexOf(d)]
const directions = ['主岛南径', '地标西侧', '地标东侧', '西岸潮池', '东岸高坡']

export function encounters(island, c, cycle = 0) {
  const home = spirits.filter((s) => s.world === island)
  if (!home.length) return []
  if (c?.group) {
    const seed = Number(c.address.slice(1))
    return [{ d: home[(seed + cycle) % 3], x: c.x + (seed % 2 ? 1.1 : -1.1), z: c.z - 6.8 }]
  }
  const other = ids.indexOf(island) % 3
  const species = [...home, ...['dive', 'skies'].map((w) => spirits.filter((d) => d.world === w)[other])]
  return [
    [1.94, 11.88],
    [-2.14, 5.18],
    [2.44, 2.25],
    [-5.05, 14.41],
    [5.21, 15.21],
  ].map(([x, z], i) => ({ d: species[i], x, z }))
}

export function beatWindow(rarity, misses, bonus = false) {
  return Math.min(0.5, 0.256 - (rarity - 1) * 0.057 + 0.064 * misses + (bonus ? 0.04 : 0))
}
export function captureCursor(t, rarity) {
  const f = (t / (2780 - 180 * rarity)) % 1
  return 1 - Math.abs(f * 2 - 1)
}

function preview(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 20)
  const key = new T.DirectionalLight(0xffefd1, 2.22)
  key.position.set(3, 5, 4)
  const edge = new T.DirectionalLight(0x99fcff, 2.17)
  edge.position.set(-4, 1, -2)
  scene.add(new T.HemisphereLight(0xfffcf1, 0xb5c6ed, 1.89), key, edge)
  let model,
    turn = 0,
    last
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!(w && h)) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.set(0, 1.21, Math.max(3.28, 3.52 / camera.aspect))
    camera.lookAt(0, 0.76, 0)
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  canvas.onpointerdown = (e) => {
    last = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (last != null) {
      turn += (e.clientX - last) * 0.014
      last = e.clientX
    }
  }
  canvas.onlostpointercapture = () => (last = null)
  return {
    show(d, evolved) {
      model?.dispose()
      turn = 0
      model = buildSpirit(d, evolved)
      scene.add(model.group)
      resize()
    },
    paint(t) {
      model.update(t)
      model.group.rotation.y = 0.23 * Math.sin(t * 1.28) + turn
      renderer.render(scene, camera)
    },
    dispose() {
      observer.disconnect()
      model?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

export function createSpirits({ game, state, progress, tone, toast, environment }) {
  const hud = document.createElement('button')
  hud.id = 'spiritMeet'
  hud.hidden = true
  document.body.append(hud)
  const dialog = document.createElement('dialog')
  dialog.id = 'spiritBook'
  dialog.setAttribute('aria-label', '文明精灵图鉴与结契')
  document.body.append(dialog)
  const $ = (s) => dialog.querySelector(s)
  let near = null,
    sites = [],
    area = '',
    follower,
    selected = null,
    stage,
    frame,
    lastContext
  let target = null,
    beat = null
  function close() {
    cancelAnimationFrame(frame)
    beat = null
    stage?.dispose()
    stage = null
    if (dialog.open) dialog.close()
    dialog.replaceChildren()
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dialog.onclick = (e) => {
    if (e.target === dialog) close()
  }
  dialog.onkeydown = (e) => {
    if (!e.repeat && beat && (e.code === 'KeyZ' || e.code === 'Space')) {
      e.preventDefault()
      pulse()
    }
  }
  function ensure() {
    if (dialog.open) return
    game.cancel()
    dialog.innerHTML = `<div class="spWrap">
    <div class="spHead"><strong></strong><button aria-label="关闭精灵图鉴">×</button></div>
    <div class="spBody"><div class="spIndex"></div><div class="spProfile">
      <div class="spField"><i></i><canvas aria-label="精灵模型，拖动旋转"></canvas><b></b></div>
      <div class="spInfo"></div></div></div></div>`
    $('.spHead button').onclick = close
    dialog.showModal()
    stage = preview($('canvas'))
    function draw(now) {
      if (!dialog.open) return
      stage.paint(now * 0.001)
      if (beat) {
        // Keep the visible timing window playable on slow GPUs and after tab switches.
        beat.elapsed += Math.max(0, Math.min(82, now - beat.last))
        beat.last = now
        beat.cursor = captureCursor(beat.elapsed, selected.rarity)
        $('.spPin').style.left = beat.cursor * 100 + '%'
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
  }
  function select(d) {
    selected = d
    const own = state.owned[d.id]
    dialog.style.setProperty('--sp', hex(d))
    stage.show(d, !!own?.evolved)
    $('.spField b').textContent = worlds[d.world] + ' · ' + d.element + '　' + '✦'.repeat(d.rarity)
    const info = $('.spInfo')
    info.innerHTML = `<h2></h2><p></p><div class="spAbility"></div><div class="spActions"></div>`
    $('h2').textContent = (own ? progress.name(d.id) : d.name) + (own ? '　Lv.' + progress.level(d.id) : '')
    $('.spInfo p').textContent = d.description
    $('.spAbility').textContent = '天赋 · ' + d.ability
    for (const b of dialog.querySelectorAll('[data-species]'))
      b.setAttribute('aria-pressed', String(d.id === b.dataset.species))
  }
  function profile(d) {
    select(d)
    const own = state.owned[d.id],
      isActive = state.active === d.id
    const home = habitat(d)
    const slot = encounters(home).findIndex((v) => v.d === d)
    const canCatch = near?.d === d
    const areaName = worlds[home] + ' · ' + directions[slot]
    $('.spActions').innerHTML = own
      ? `<div>${own.evolved ? '进化形态' : '可进化为 ' + d.form}　·　${own.xp} XP</div>
      <button class="spPrimary" ${isActive ? 'disabled' : ''}>${isActive ? '正在跟随' : '设为同行伙伴'}</button><button class="spTrain">前往道馆</button>`
      : `<div>出没地　${areaName}</div><button class="spPrimary">${canCatch ? '尝试结契' : '寻找这只精灵　→'}</button>`
    $('.spPrimary').onclick = () => {
      if (own) {
        progress.follow(d.id)
        tone([392, 523, 784])
        open(d.id)
      } else if (canCatch) capture(d)
      else {
        close()
        if (lastContext?.island !== home || lastContext?.c || game.pos.z >= 18 || game.altitude || game.room)
          progress.travel(home)
        const pt = encounters(home)[slot]
        if (Math.hypot(game.pos.x - pt.x, game.pos.z - pt.z) >= 2.85) game.navigate(pt.x, pt.z)
        target = d.id
        toast(areaName + ' · 走近按 Z 结契')
      }
    }
    if (own)
      $('.spTrain').onclick = () => {
        close()
        progress.open('arenas')
      }
  }
  function open(id) {
    ensure()
    beat = null
    dialog.classList.remove('spCapture')
    $('.spHead strong').textContent =
      '文明精灵　/　已结契 ' + spirits.filter((d) => state.owned[d.id]).length + ' / ' + spirits.length
    const index = $('.spIndex')
    index.replaceChildren()
    for (const d of spirits) {
      const b = document.createElement('button')
      const own = state.owned[d.id]
      b.dataset.species = d.id
      b.style.setProperty('--color', hex(d))
      b.innerHTML = '<i></i><b></b><small></small>'
      b.querySelector('i').textContent = String(order(d.id) + 1).padStart(2, '0')
      b.querySelector('b').textContent = own ? progress.name(d.id) : d.name
      b.querySelector('small').textContent =
        state.active === d.id ? '同行' : own ? 'Lv.' + progress.level(d.id) : worlds[d.world]
      b.onclick = () => profile(d)
      index.append(b)
    }
    const d =
      spiritById(id) ||
      near?.d ||
      spiritById(state.active) ||
      spirits.find((d) => d.world === game.currentIsland()) ||
      spirits[0]
    profile(d)
    $('.spIndex [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function pulse() {
    if (!beat) return
    const hit = Math.abs(beat.cursor - 0.5) <= beat.width
    if (hit) {
      beat.hits++
      tone([440, 587, 784])
      if (beat.hits >= selected.rarity) {
        beat = null
        const id = selected.id
        const fresh = progress.catch(id)
        target = null
        near = null
        hud.hidden = true
        $('.spHead strong').textContent = '✦　结契成功'
        $('.spActions').innerHTML =
          '<div role="status"></div><button class="spPrimary">一起出发</button><button class="spDetails">查看图鉴</button>'
        $('.spActions div').textContent =
          state.active === id ? '它会跟在你的身边。' : '已收入文明精灵图鉴，可更换同行伙伴。'
        $('.spPrimary').onclick = () => {
          if (state.active !== id) progress.follow(id)
          close()
        }
        $('.spDetails').onclick = () => open(id)
        if (fresh) tone([523, 659, 784, 1047])
        return
      }
    } else {
      tone([330, 247])
      beat.misses++
    }
    beat.elapsed = 0
    beat.last = performance.now()
    beat.cursor = 0
    paintWindow(hit ? '命中！下一拍继续' : '再试一次，金色区间会变宽')
  }
  function paintWindow(message) {
    beat.width = beatWindow(selected.rarity, beat.misses, beat.bonus)
    $('.spTrack').style.setProperty('--zone', beat.width * 200 + '%')
    $('.spMessage').textContent = message
    $('.spPrimary').textContent = 'Z　回应　' + beat.hits + ' / ' + selected.rarity
  }
  function capture(d) {
    if (state.owned[d.id]) return open(d.id)
    ensure()
    dialog.classList.add('spCapture')
    select(d)
    $('.spHead strong').textContent = '野外相遇　/　结契'
    const bonus = environment?.night > 0.6 || environment?.weather === 'rain'
    beat = { cursor: 0, hits: 0, misses: 0, elapsed: 0, last: performance.now(), bonus }
    $('.spActions').innerHTML =
      `<div class="spMessage" role="status"></div><div class="spTrack"><i class="spPin"></i></div><button class="spPrimary"></button>`
    $('.spPrimary').onclick = pulse
    paintWindow(
      '光点进入金色区间时回应' + (bonus ? (environment?.night > 0.6 ? ' · 夜间加成' : ' · 雨天加成') : ''),
    )
    tone([392, 494])
  }
  function interact() {
    if (beat) {
      pulse()
      return true
    }
    if (dialog.open || !near) return false
    capture(near.d)
    return true
  }
  hud.onclick = interact
  // Each visit brings a new chance to meet a wanderer on the town's central lane.
  const cycle = Math.floor(Math.random() * 3)
  const followPoint = new T.Vector3()
  function wild(ctx) {
    const { island, c, time, p, altitude } = ctx
    const key =
      island + (c?.address ?? (p.z < 18 ? 'main' : 'bridge')) + ':' + Object.keys(state.owned).length
    if (area !== key) {
      area = key
      sites.forEach((s) => s.model.dispose())
      sites = []
      if (c?.group || p.z < 18) {
        for (const s of encounters(island, c, cycle)) {
          if (state.owned[s.d.id]) continue
          sites.push({ ...s, model: buildSpirit(s.d) })
        }
      }
    }
    near = null
    let min = 2.96
    for (const s of sites) {
      const dx = p.x - s.x,
        dz = p.z - s.z
      const dist = Math.hypot(dx, dz)
      const g = s.model.group
      if (!g.parent) game.scene.add(g)
      g.visible = dist < 19 && altitude < 8
      if (!g.visible) continue
      const seed = order(s.d.id)
      const phase = seed + time * 0.9
      g.scale.setScalar(0.8)
      g.position.set(
        s.x + 0.19 * Math.sin(phase),
        game.elevationAt(s.x, s.z) + 0.21 + 0.085 * Math.cos(phase * 2),
        s.z + 0.23 * Math.cos(phase),
      )
      g.rotation.y = dist < 6 ? Math.atan2(dx, dz) : seed + Math.sin(phase)
      s.model.update(time + seed)
      if (altitude < 0.25 && dist < min) {
        near = s
        min = dist
      }
    }
    hud.hidden = !near
    if (near) {
      const screen = game.screen(near.x, 1.78, near.z)
      const fallback =
        screen.behind ||
        screen.x < 75 ||
        screen.x > innerWidth - 75 ||
        screen.y < 140 ||
        screen.y > innerHeight - 112
      hud.style.left = (fallback ? innerWidth * 0.5 : screen.x) + 'px'
      hud.style.top = (fallback ? innerHeight * 0.52 : screen.y) + 'px'
      if (hud.dataset.species !== near.d.id) {
        hud.dataset.species = near.d.id
        hud.textContent = 'Z · 结契 ' + near.d.name
        if (target === near.d.id) tone([523, 659])
      }
    }
  }
  function update(ctx) {
    if (!ctx || game.surveying) {
      for (const s of sites) s.model.group.visible = false
      if (follower) follower.group.visible = false
      near = null
      hud.hidden = true
      return
    }
    lastContext = ctx
    wild(ctx)
    const { p, time, dt, heading, altitude } = ctx
    const def = spiritById(state.active)
    const evolved = state.owned[state.active]?.evolved
    if (follower && (follower.id !== def?.id || follower.evolved !== evolved)) {
      follower.dispose()
      follower = null
    }
    if (!def) return
    if (!follower) {
      follower = { ...buildSpirit(def, evolved), id: def.id, evolved }
      game.scene.add(follower.group)
    }
    const g = follower.group
    g.visible = true
    const x = p.x - 1.03 * Math.cos(heading) + 0.43 * Math.sin(heading)
    const z = p.z + 1.03 * Math.sin(heading) + 0.43 * Math.cos(heading)
    const y = Math.max(p.y, game.elevationAt(x, z) + altitude) + 0.21
    const far = Math.hypot(x - g.position.x, z - g.position.z) > 5
    const a = far ? 1 : 1 - Math.exp(-Math.min(dt, 0.2) * 7)
    g.position.lerp(followPoint.set(x, y, z), a)
    g.rotation.y = heading + Math.sin(time * 0.7) * 0.22
    g.scale.setScalar(0.74)
    follower.update(time)
  }
  return {
    update,
    open,
    close,
    interact,
    get visible() {
      return dialog.open
    },
  }
}

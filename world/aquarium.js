import * as T from '../vendor/three.module.min.js'
import { marineLife, drawBottom } from './reef-life.js'
import { leviathans } from './ocean-life.js'

export const grades = [
  ['普通', 0.6, 0xe0f7ff],
  ['优良', 0.85, 0x79ffc2],
  ['稀有', 0.95, 0x69caff],
  ['史诗', 0.99, 0xdf99ff],
  ['传说', 0.999, 0xffce59],
  ['神话', 1, 0xff83bb],
]
const cmByForm = {
  tuna: 195,
  crab: 38,
  dragon: 31,
  eel: 91,
  puff: 44,
  clam: 27,
  anemone: 22,
  blade: 6,
  beak: 19,
}
const themes = [
  ['晨光浅湾', 0x064a69, 0x79f6d6, 0xff7661],
  ['蓝夜沉城', 0x101d49, 0x70beff, 0xc298ff],
  ['琥珀夕照', 0x462e50, 0xffce75, 0xff5587],
]

// Game measurements, independent of the prices in the reference catalog.
export function rollSpecimen(f, random = Math.random) {
  const chance = random()
  const grade = grades.findIndex(([, limit]) => chance < limit)
  const normal = cmByForm[f.profile?.form] ?? [11, 24, 17, 46, 31, 22][f.kind] ?? Math.round(18 * f.scale)
  const size = 0.78 + random() * 0.4 + grade * 0.081
  return { grade, cm: Math.round(normal * size * 10) / 10, size }
}

export function collection(raw, species, names) {
  const best = {}
  for (const name of names) {
    if (!species.includes(name)) continue
    const entry = raw?.best?.[name]
    best[name] =
      entry &&
      Number.isInteger(entry.grade) &&
      grades[entry.grade] &&
      Number.isFinite(entry.cm) &&
      entry.cm > 0 &&
      entry.size >= 0.7 &&
      entry.size <= 1.7
        ? { grade: entry.grade, cm: entry.cm, size: Number(entry.size) }
        : { grade: 0, cm: 0, size: 1 }
  }
  const log = {
    best,
    display: [],
    theme: Number.isInteger(raw?.theme) && themes[raw.theme] ? raw.theme : 0,
    seen: leviathans.filter((name) => Array.isArray(raw?.seen) && raw.seen.includes(name)),
  }
  const selection = Array.isArray(raw?.display) ? raw.display : Object.keys(best)
  log.display = [...new Set(selection)].filter((n) => Object.hasOwn(best, n)).slice(0, capacity(log))
  return log
}
export function capacity(log) {
  return Math.min(10, 4 + 2 * Math.floor(Object.keys(log.best).length / 5))
}
export function keepSpecimen(log, name, specimen) {
  const old = log.best[name]
  if (old?.cm && (old.grade > specimen.grade || (old.grade === specimen.grade && old.cm >= specimen.cm)))
    return false
  log.best[name] = { ...specimen }
  if (!old && log.display.length < capacity(log)) log.display.push(name)
  return true
}
export function toggleDisplay(log, name) {
  if (!Object.hasOwn(log.best, name)) return false
  const i = log.display.indexOf(name)
  if (i >= 0) log.display.splice(i, 1)
  else if (log.display.length < capacity(log)) log.display.push(name)
  else return false
  return true
}

function tankScene(batch, drawFish, names, log) {
  const originalCount = names.length - marineLife.length
  const scene = new T.Scene()
  const lens = new T.OrthographicCamera(-6, 6, 2.5, -2.5, 0.1, 35)
  lens.position.z = 9
  const sun = new T.DirectionalLight(0xfff7da, 2.5)
  sun.position.set(-3, 7, 4)
  const fill = new T.HemisphereLight(0xafffff, 0x99aadd, 2.3)
  scene.add(sun, fill)
  scene.fog = new T.FogExp2(0x125877, 0.045)
  scene.background = new T.Color()
  const { add, commit } = batch(true, scene, lens)
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, water: { value: new T.Color() }, light: { value: new T.Color() } },
      depthWrite: false,
      vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
      fragmentShader: `varying vec2 v;
      uniform vec3 water,light;
      uniform float time;
      void main(){
        float depth=1.-v.y;
        float u=v.x+.17*depth+.011*sin(6.*v.x+time*.4);
        float caustic=sin(61.*u+sin(22.*u+time))+sin(99.*u-time*.27)+sin(208.*u+time*.31);
        float rays=pow(clamp(.5+caustic/6.,0.,1.),4.);
        float glint=sin(v.x*44.+time)+sin(50.*log(depth+.1)+sin(v.x*82.-time));
        float rim=exp(-abs(glint)*3.-depth*14.);
        vec3 c=water*(.32+v.y*.85)+light*(.17+.62*rays)*exp(-depth*3.5)+light*.58*rim;
        c*=.94-.33*pow(abs(v.x*2.-1.),2.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -100
  scene.add(backdrop)
  const food = new T.Vector2()
  let fed = -20,
    width = 6
  function draw(renderer, view, t) {
    const w = view.clientWidth,
      h = view.clientHeight
    if (!w || !h) return
    const aspect = w / h
    width = 2.6 * aspect
    lens.left = -width
    lens.right = width
    lens.updateProjectionMatrix()
    const [, water, light, coral] = themes[log.theme]
    scene.background.setHex(water)
    scene.fog.color.copy(scene.background)
    fill.color.setHex(light)
    const uniforms = backdrop.material.uniforms
    uniforms.time.value = t
    uniforms.water.value.setHex(water)
    uniforms.light.value.setHex(light)
    if (log.theme === 1)
      for (const side of [-1, 1]) {
        const x = width * side * 0.75
        for (let k = 0; k < 5; k++) add('tube', 0x346678, x, -2.26 + k * 0.44, -2, 0.31, 0.42, 0.31)
        add('box', 0x548899, x, -0.22, -2, 1.05, 0.24, 0.91)
        add('glow', light, x, 0.08, -2, 0.14, 0.26, 0.14)
        add('halo', light, x, 0.08, -2, 0.9, 0.9, 1)
      }
    for (let j = 0; j < 36; j++) {
      const x = width * (j / 17 - 1)
      add('rock', 0x297598, x, -2.66 + 0.15 * Math.cos(j), -1, 0.8, 0.54, 0.56, j)
      for (let k = -1; k <= 1; k++)
        add(
          'leaf',
          j % 2 ? 0x27b699 : 0x3588a1,
          x + k * 0.16,
          -2.19,
          -1.5,
          0.087,
          0.43 + 0.38 * Math.sin(j * 7 + k),
          0.08,
          -k * 0.4,
        )
      if ((j * 7) % 17 < 4)
        for (let k = -2; k <= 2; k++) {
          const a = k * 0.46,
            l = 0.52 + 0.32 * Math.cos(j + k)
          const u = x + Math.sin(a) * l,
            v = -2.25 + Math.cos(a) * l
          add('tube', coral, (u + x) / 2, (v - 2.25) / 2, 0.1, 0.052, l, 0.052, -a)
          add('glow', light, u, v, 0.1, 0.065, 0.08, 0.065)
          add('halo', coral, u, v, 0.2, 0.3, 0.3, 1)
        }
    }
    for (let i = 0; i < 58; i++) {
      const x = width * (Math.sin(i * 8.23) * 0.95) + 0.08 * Math.sin(t + i)
      const y = -2.5 + ((i * 2.23 + t * (0.21 + (i % 3) * 0.05)) % 5.2)
      const r = 0.018 + 0.013 * (i % 4)
      add('bubble', light, x, y, -1, r, r, r)
    }
    const age = t - fed
    const attraction = T.MathUtils.smoothstep(age, 0, 1) * (1 - T.MathUtils.smoothstep(age, 2.4, 5))
    if (age < 4)
      for (let i = 0; i < 14; i++) {
        const x = food.x + 0.38 * Math.cos(i * 7 + age)
        const y = food.y + 0.72 - age * (0.24 + 0.028 * i)
        add('glow', 0xffd58a, x, y, 1, 0.035, 0.03, 0.03)
      }
    let floorIndex = 0
    const bottom = log.display.filter((n) => marineLife[names.indexOf(n) - originalCount]?.depth === 0).length
    log.display.forEach((name, i) => {
      const kind = names.indexOf(name),
        profile = marineLife[kind - originalCount],
        specimen = log.best[name]
      if (profile?.depth === 0) {
        const x = ((++floorIndex / (bottom + 1)) * 2 - 1) * width
        drawBottom(add, { x, y: -1.89, z: 1, profile, specimen }, t)
        return
      }
      const a = t * (0.28 + (kind % 5) * 0.04) + i * 2.4 + kind
      const x = T.MathUtils.lerp((width - 0.94) * Math.sin(a), food.x + 0.65 * Math.sin(i * 4), attraction)
      const y = T.MathUtils.lerp(
        1.27 * Math.cos(i * 2.23 + t * 0.38 + kind * 0.1) + 0.24,
        food.y + 0.47 * Math.cos(i * 4),
        attraction,
      )
      const scale = Math.min(1.62 / specimen.size, profile?.scale ?? 1)
      const heading = Math.atan2(-0.38 * Math.sin(a), Math.cos(a))
      drawFish(
        add,
        {
          x,
          y,
          z: Math.cos(a) * 0.65,
          kind,
          scale,
          heading,
          phase: i,
          vy: 0.18 * Math.sin(a),
          profile,
          specimen,
        },
        t,
        6,
      )
    })
    commit()
    renderer.render(scene, lens)
  }
  return {
    draw,
    dispose() {
      backdrop.geometry.dispose()
      backdrop.material.dispose()
    },
    feed(x, y, t) {
      food.set(x * width * 0.85, y * 1.45)
      fed = t
    },
  }
}

export function createAquarium({
  ui,
  renderer,
  batch,
  drawFish,
  names,
  log,
  save,
  resize,
  resume,
  ready,
  reduced,
  locate,
}) {
  ui.insertAdjacentHTML(
    'beforeend',
    `<button class="tankOpen"><kbd>H</kbd>水族馆</button>
    <section class="tankRoom" hidden aria-label="私人水族馆">
      <article>
        <header><div><small>海洋收藏</small><h2>私人水族馆</h2></div><button data-back>返回潜水 ×</button></header>
        <div class="tankView"></div>
        <div class="tankTools"><button data-feed>投喂</button><button data-light></button><strong></strong></div>
        <p class="tankHint" role="status"></p>
        <div class="tankList"></div>
        <details class="tankGrades"><summary>品质概率与额外海珠</summary>
          <p>普通 60%　优良 25%　稀有 10%（+1）　史诗 4%（+2）　传说 0.9%（+4）　神话 0.1%（+8）</p>
          <p>体长为游戏内模拟值。鱼获可用于补充体力，不影响水族馆收藏。</p>
        </details>
        <p class="tankNotes"></p>
        <div class="tankTracks"></div>
      </article>
    </section>`,
  )
  const room = ui.querySelector('.tankRoom')
  const get = (sel) => room.querySelector(sel)
  const view = get('.tankView'),
    canvas = renderer.domElement
  const hint = get('.tankHint')
  let tank,
    t = 0
  function refresh() {
    const count = Object.keys(log.best).length
    get('strong').textContent =
      '展出 ' + log.display.length + ' / ' + capacity(log) + '　收藏 ' + count + ' / ' + names.length
    get('[data-light]').textContent = '换景 · ' + themes[log.theme][0]
    hint.textContent = count
      ? '点击藏品放入或移出展缸，点击水面投喂。'
      : '先去海里捕获生物，第一只会自动入住。'
    const list = get('.tankList')
    const entries = Object.keys(log.best).sort((a, b) => log.best[b].grade - log.best[a].grade)
    list.innerHTML = entries
      .map((name) => {
        const specimen = log.best[name]
        const [title, c] = grades[specimen.grade]
        const selected = log.display.includes(name)
        return `<button data-kind="${names.indexOf(name)}" aria-pressed="${selected}">
        <b>${selected ? '✓ ' : '＋ '}${name}</b>
        <small style="color:#${c.toString(16).padStart(6, '0')}">${specimen.cm ? title + ' · ' + specimen.cm + ' cm' : '早期收藏'}</small></button>`
      })
      .join('')
    get('.tankTracks').innerHTML = leviathans
      .map((name, i) => `<button data-locate="${i}">追踪${name} ↗</button>`)
      .join(' ')
    get('.tankNotes').textContent =
      '巨兽目击 ' +
      log.seen.length +
      '/2　' +
      leviathans.map((n) => (log.seen.includes(n) ? '✓ ' : '◇ ') + n).join('　') +
      '。游到巨兽 8.5 米内并看向它，首次目击各得 5 海珠。每种保留最高品质，同品质保留最长个体。每集齐 5 种增加 2 个展位，最多 10 个。'
  }
  get('.tankTracks').onclick = (e) => {
    const button = e.target.closest('[data-locate]')
    if (!button) return
    toggle()
    locate(Number(button.dataset.locate))
  }
  get('.tankList').onclick = (e) => {
    const button = e.target.closest('[data-kind]')
    if (!button) return
    if (!toggleDisplay(log, names[Number(button.dataset.kind)])) {
      hint.textContent = '展缸已满，请先移出一只。移出后仍保留收藏。'
      return
    }
    save()
    refresh()
  }
  get('[data-light]').onclick = () => {
    log.theme = (log.theme + 1) % themes.length
    save()
    refresh()
  }
  function feed(x, y) {
    tank.feed(x, y, t)
    hint.textContent = log.display.length ? '饵料正在沉降 · 游鱼会靠近饵料' : '展缸里还没有生物'
  }
  get('[data-feed]').onclick = () => feed(0, 0.35)
  view.onclick = (e) => {
    const r = view.getBoundingClientRect()
    feed(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
  }
  function fit() {
    if (!room.hidden && view.clientWidth) renderer.setSize(view.clientWidth, view.clientHeight, false)
  }
  const observer = new ResizeObserver(fit)
  observer.observe(view)
  function toggle() {
    if (room.hidden && !ready()) return
    resume()
    room.hidden = !room.hidden
    ui.toggleAttribute('data-tank', !room.hidden)
    if (room.hidden) {
      ui.prepend(canvas)
      resize()
    } else {
      tank ??= tankScene(batch, drawFish, names, log)
      view.append(canvas)
      refresh()
      fit()
      room.scrollTop = 0
      get('[data-back]').focus({ preventScroll: true })
    }
  }
  ui.querySelector('.tankOpen').onclick = toggle
  get('[data-back]').onclick = toggle
  return {
    toggle,
    fit,
    get active() {
      return !room.hidden
    },
    draw(dt) {
      t += dt * (reduced ? 0.5 : 1)
      tank.draw(renderer, view, t)
    },
    dispose() {
      observer.disconnect()
      tank?.dispose()
    },
  }
}

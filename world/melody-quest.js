import * as T from '../vendor/three.module.min.js'

// Beethoven's Ode to Joy, opening four bars, transposed to C major.
const phrases = ['33455432', '1123322']
const frequencies = [261.63, 293.66, 329.63, 349.23, 392]
const pitches = ['Do', 'Re', 'Mi', 'Fa', 'Sol']
const colors = [0xff8465, 0xffbf4b, 0x74efbb, 0x63d6ff, 0xd999ff]

export function melodyProgress(raw) {
  const verse = raw?.verse === 1 ? 1 : 0
  const length = phrases[verse].length
  const position =
    Number.isInteger(raw?.position) && raw.position >= 0 && raw.position < length ? raw.position : 0
  return { verse, position, assist: raw?.assist === true }
}
export function playNote(raw, note) {
  const state = melodyProgress(raw)
  const phrase = phrases[state.verse]
  if (Number(phrase[state.position]) !== note) return { state, miss: true }
  if (++state.position < phrase.length) return { state }
  if (state.verse === 1) return { state, done: true }
  return { state: { verse: 1, position: 0, assist: state.assist }, next: true }
}

function build({ x, z }) {
  const group = new T.Group()
  group.name = 'Ode to Joy | chamber organ'
  group.position.set(x, 0, z)
  group.rotation.y = Math.PI
  const box = new T.BoxGeometry(1, 1, 1)
  const tube = new T.CylinderGeometry(1, 1, 1, 24)
  const cut = new T.OctahedronGeometry(1)
  const material = (color, metalness = 0.25) =>
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.34 })
  const brass = material(0xf4b852, 0.48),
    oak = material(0x692921),
    ebony = material(0x151831),
    jade = material(0x125454),
    pipe = material(0xffe7a5, 0.54)
  function part(g, m, x, y, z, w, h, d) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    group.add(o)
    return o
  }
  const block = (m, ...args) => part(box, m, ...args)
  const cylinder = (m, x, y, z, r, h) => part(tube, m, x, y, z, r, h, r)
  block(oak, 0, 0.57, 0, 2.18, 1.1, 0.95)
  block(jade, 0, 0.61, 0.49, 1.97, 0.82, 0.04)
  block(ebony, 0, 1.41, -0.26, 2.22, 1.75, 0.46)
  block(jade, 0, 2.02, -0.21, 1.92, 0.82, 0.26)
  for (const y of [0.1, 1.02]) block(brass, 0, y, 0, 2.31, 0.064, 1.07)
  block(ebony, 0, 1.055, 0.24, 2.32, 0.12, 1.14)
  block(oak, 0, 0.05, 0, 2.4, 0.1, 1.14)
  for (const side of [-1, 1]) {
    const sx = side * 1.08
    cylinder(oak, sx, 1.47, 0.08, 0.092, 2.58)
    for (const y of [0.21, 1.04, 1.43, 2.69]) cylinder(brass, sx, y, 0.08, 0.125, 0.076)
    part(cut, brass, sx, 2.87, 0.08, 0.108, 0.175, 0.108)
    block(brass, side * 0.47, 0.6, 0.525, 0.68, 0.032, 0.027)
    for (let i = 0; i < 3; i++) {
      const h = 0.43 - i * 0.12
      cylinder(brass, side * (0.36 + i * 0.23), 0.62, 0.54, 0.022, h)
    }
  }
  const gem = part(cut, material(0x64fcea), 0, 0.59, 0.56, 0.15, 0.23, 0.1)
  const banks = [],
    targets = []
  for (let i = 0; i < 5; i++) {
    const px = (i - 2) * 0.39,
      h = 1.76 - i * 0.16
    const keyMaterial = material(0xfff3d6, 0.04)
    const key = block(keyMaterial, px, 1.23, 0.48, 0.375, 0.127, 0.71)
    key.rotation.x = 0.22
    const beacon = material(colors[i], 0.08)
    const cap = cylinder(pipe, px, 1.4 + h / 2, 0.12, 0.141, h)
    const band = cylinder(beacon, px, 1.36, 0.15, 0.159, 0.108)
    block(ebony, px, 1.68, 0.252, 0.179, 0.092, 0.022)
    for (const y of [1.49, 1.59, 1.4 + h - 0.14, 1.4 + h]) cylinder(brass, px, y, 0.12, 0.155, 0.038)
    const jewel = part(cut, beacon, px, 1.4 + h + 0.112, 0.12, 0.081, 0.11, 0.081)
    const strip = block(beacon, px, 1.172, 0.836, 0.3, 0.049, 0.012)
    banks.push({ key, strip, jewel, beacon, pulse: 0 })
    for (const o of [key, cap, band, jewel, strip]) {
      o.userData.note = i + 1
      targets.push(o)
    }
  }
  for (const i of [-1.5, -0.5, 1.5]) {
    block(ebony, i * 0.39, 1.334, 0.45, 0.145, 0.116, 0.39).rotation.x = 0.22
  }
  const spark = new T.PointLight(0xffbf62, 0, 2.1)
  group.add(spark)
  let camera
  const ray = new T.Raycaster()
  return {
    group,
    view(cam, height) {
      camera = cam
      const slope = Math.tan((cam.fov * Math.PI) / 360)
      const space = Math.max(0.32, 1 - 190 / height)
      const dist = Math.max(1.45 / cam.aspect, 1.54 / space) / slope
      const cy = 1.95 - dist * slope * (1 - space)
      cam.position.set(x, cy, z - dist - 0.86)
      cam.lookAt(x, cy, z)
    },
    pick(clientX, clientY) {
      if (!camera) return
      ray.setFromCamera({ x: (clientX / innerWidth) * 2 - 1, y: 1 - (clientY / innerHeight) * 2 }, camera)
      return ray.intersectObjects(targets, false)[0]?.object.userData.note
    },
    strike(note) {
      banks[note - 1].pulse = 1
      spark.color.setHex(colors[note - 1])
      spark.position.set((note - 3) * 0.39, 1.74, 0.72)
    },
    update(time, dt, { opened } = {}) {
      let pulse = 0
      banks.forEach(({ key, strip, jewel, beacon }, i) => {
        const v = (banks[i].pulse = Math.max(0, banks[i].pulse - dt * 2.9))
        key.position.y = 1.23 - v * 0.068
        strip.position.y = 1.172 - v * 0.068
        beacon.emissive.copy(beacon.color).multiplyScalar(0.12 + v * 1.9 + (opened ? 0.5 : 0))
        key.material.emissive.copy(beacon.color).multiplyScalar(v * 0.96)
        jewel.rotation.y = time * 1.5 + i
        jewel.position.y = 3.272 - i * 0.16 + v * 0.09
        pulse = Math.max(pulse, v)
      })
      spark.intensity = 1.65 * pulse
      gem.material.emissive.setHex(opened ? 0x22dcb7 : 0x003b37)
      gem.rotation.y = time
    },
    dispose() {
      group.removeFromParent()
      const materials = new Set()
      group.traverse((o) => {
        if (o.material) materials.add(o.material)
      })
      for (const m of materials) m.dispose()
      box.dispose()
      tube.dispose()
      cut.dispose()
      group.clear()
    },
  }
}

function mount({ root, model, raw, save, win, tone }) {
  let state = melodyProgress(raw)
  let timer,
    playing = false,
    closed = false,
    preview = -1
  let lightTimer
  const dialog = root.closest('dialog')
  root.innerHTML = `<section class="organBox">
    <div class="organHead"><strong></strong><button class="organDemo">▶ 听示范</button><button class="organHint">显示简谱</button></div>
    <div class="organLine" aria-label="乐句进度"></div>
    <div class="organKeys">${pitches.map((name, i) => `<button data-note="${i + 1}" style="--note:#${colors[i].toString(16)}">${i + 1} · ${name}</button>`).join('')}</div>
    <div class="organStatus" role="status"></div>
  </section>`
  const find = (s) => root.querySelector(s)
  const demo = find('.organDemo'),
    hint = find('.organHint'),
    status = find('.organStatus'),
    keys = [...root.querySelectorAll('[data-note]')]
  function draw() {
    find('strong').textContent = '欢乐颂 · ' + (state.verse + 1) + '/2'
    hint.setAttribute('aria-pressed', String(state.assist))
    hint.textContent = state.assist ? '隐藏简谱' : '显示简谱'
    demo.textContent = playing ? '■ 停止示范' : '▶ 听示范'
    find('.organLine').innerHTML = [...phrases[state.verse]]
      .map((n, i) => {
        const type =
          i === preview ? 'hearing' : i < state.position ? 'played' : i === state.position ? 'next' : ''
        return `<span class="${type}">${i < state.position || i === preview || state.assist ? n : '·'}</span>`
      })
      .join('')
  }
  function sound(n) {
    model.strike(n)
    tone([frequencies[n - 1]])
    const btn = keys[n - 1]
    for (const b of keys) b.classList.remove('lit')
    btn.classList.add('lit')
    clearTimeout(lightTimer)
    lightTimer = setTimeout(() => btn.classList.remove('lit'), 245)
  }
  function silence() {
    clearTimeout(timer)
    playing = false
    preview = -1
    status.textContent = '按 1–5 或点琴键重奏，弹错可从当前音继续。'
    draw()
  }
  function listen() {
    if (playing) return silence()
    playing = true
    const phrase = phrases[state.verse]
    status.textContent = '跟着亮起的琴键记旋律，示范后轮到你。'
    function beat() {
      if (closed || document.hidden || ++preview >= phrase.length) return silence()
      sound(Number(phrase[preview]))
      draw()
      timer = setTimeout(beat, state.verse === 1 ? [430, 430, 430, 430, 645, 215, 860][preview] : 430)
    }
    beat()
  }
  function play(n) {
    if (playing || closed) return
    sound(n)
    const result = playNote(state, n)
    if (result.miss) {
      status.textContent = '这一音不同，再试一次。也可以打开简谱。'
      return
    }
    state = result.state
    if (result.done) {
      dispose()
      win()
      return
    }
    save({ ...state })
    status.textContent = result.next
      ? '第一句已合上。再听第二句，留意最后的长音。'
      : '已奏对 ' + state.position + ' / ' + phrases[state.verse].length + ' 个音。'
    draw()
  }
  function onkey(e) {
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && /^[1-5]$/.test(e.key)) {
      e.preventDefault()
      play(Number(e.key))
    }
  }
  function pick(e) {
    if (e.target !== dialog) return
    const note = model.pick(e.clientX, e.clientY)
    if (note) play(note)
  }
  function dispose() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    clearTimeout(lightTimer)
    window.removeEventListener('keydown', onkey)
    dialog?.removeEventListener('click', pick)
    document.removeEventListener('visibilitychange', silence)
  }
  hint.onclick = () => {
    state.assist = !state.assist
    save({ ...state })
    draw()
  }
  demo.onclick = listen
  keys.forEach((b, i) => (b.onclick = () => play(i + 1)))
  window.addEventListener('keydown', onkey)
  dialog?.addEventListener('click', pick)
  document.addEventListener('visibilitychange', silence)
  silence()
  return dispose
}

export default {
  id: 'melody',
  title: '沉默的序曲',
  npc: '乔音',
  role: '调律师',
  machine: '五音管风琴',
  clue: '欢乐颂残谱',
  prize: '共鸣簧片',
  badge: '旋律守护者',
  offer:
    '今晚合唱团要排练，五音管风琴却丢了开场的两句旋律。请去贝多芬《第九交响曲「合唱」》的展台找回残谱，帮我唤醒它。',
  hint: '先听一遍示范，再照亮起的顺序弹。五个键从低到高是 1 到 5。听不清时可以打开简谱，两句之间可以休息。',
  discovery:
    '乐谱背面写着「第四乐章，欢乐颂」。短短五个音就能唱出这段旋律。管风琴上的五根音管正好按音高依次排列。',
  success:
    '听，簧片终于又能共鸣了！贝多芬让低音弦乐先奏出这段主题，后来人声加入，像一个人轻轻哼唱，慢慢变成一群人的歌。',
  match: (e) => e.subName === '古典音乐 Top50' && e.name === '第九交响曲「合唱」',
  build,
  mount,
}

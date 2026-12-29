import * as T from '../vendor/three.module.min.js'

// The same voyages are featured in history-lab's explorer timeline.
const entries = [
  [1960, '深潜', '皮卡尔与沃尔什乘「的里雅斯特号」潜入海沟。次年，加加林飞向太空。', '#085561'],
  [1961, '绕地', '加加林乘「东方一号」绕地飞行。八年后，人类才踏上月球。', '#294685'],
  [1969, '登月', '阿姆斯特朗的靴印留在月球上时，距离发现那艘沉船还有十六年。', '#66396a'],
  [1985, '寻船', '「泰坦尼克号」于 1912 年沉没，七十三年后，团队在北大西洋找到残骸。', '#984931'],
]
const initial = [2, 3, 1, 0]
const correct = entries.map((_, i) => i)
export function orderOf(raw) {
  const order = raw?.order
  return Array.isArray(order) && order.length === 4 && correct.every((i) => order.includes(i))
    ? order.slice()
    : initial.slice()
}

function mount({ root, model, raw, save, win, tone }) {
  const order = orderOf(raw)
  let selected = -1,
    complete = false
  root.innerHTML = `<section class="voyage-chronicle">
    <strong>远征纪年仪　·　由早到晚</strong>
    <div>${entries.map(([year], i) => `<button data-expedition="${i}" aria-pressed="false"><small>${year}</small><b></b></button>`).join('')}</div>
    <p role="status">点两枚旅印交换位置。按下第一枚，可读到相应的远征日志。</p></section>`
  const buttons = Array.from(root.querySelectorAll('[data-expedition]'))
  const note = root.querySelector('p')
  function paint() {
    buttons.forEach((b, i) => {
      const [, name, , color] = entries[order[i]]
      b.style.setProperty('--seal', color)
      b.querySelector('b').textContent = name
      b.setAttribute('aria-pressed', String(i === selected))
    })
    model.highlight(selected < 0 ? -1 : order[selected])
  }
  function choose(i) {
    if (complete) return
    if (selected < 0) {
      selected = i
      note.textContent = entries[order[i]][2]
      tone([392])
    } else {
      const from = selected
      selected = -1
      if (from === i) note.textContent = '已放回原位。选择另一枚旅印查看日志。'
      else {
        ;[order[from], order[i]] = [order[i], order[from]]
        save({ order: order.slice() })
        const placed = order.filter((v, k) => k === v).length
        complete = placed === 4
        if (!complete) tone([494, 587])
        note.textContent = '已有 ' + placed + ' 枚旅印归位。点一枚旅印，重读它的日志。'
      }
    }
    paint()
    if (complete) win()
  }
  buttons.forEach((b, i) => (b.onclick = () => choose(i)))
  const dialog = root.closest?.('dialog')
  function tap(event) {
    if (event.target !== dialog || event.clientY >= dialog.getBoundingClientRect().top) return
    const stamp = model.stampAt(event.clientX, event.clientY, innerWidth, innerHeight)
    if (stamp >= 0) choose(order.indexOf(stamp))
  }
  dialog?.addEventListener('click', tap)
  paint()
  return () => {
    dialog?.removeEventListener('click', tap)
    model.highlight(-1)
    buttons.forEach((b) => (b.onclick = null))
  }
}

function build(point) {
  const group = new T.Group()
  group.name = 'Voyage chronology'
  group.position.set(point.x, 0, point.z)
  group.rotation.y = Math.PI
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set()
  const metal = (color) => new T.MeshStandardMaterial({ color, metalness: 0.37, roughness: 0.36 })
  const bronze = metal(0xb97e45),
    ink = metal(0x183847),
    gold = metal(0xffcc70),
    oak = metal(0x743d29)
  const shine = new T.MeshBasicMaterial({ color: 0xffeb97 })
  const sea = new T.MeshBasicMaterial({ color: 0x6cffdc })
  materials.add(sea)
  const mesh = (parent, geo, mat, x, y, z) => {
    geometries.add(geo)
    materials.add(mat)
    const obj = new T.Mesh(geo, mat)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  const box = (m, x, y, z, w, h, d) => mesh(group, new T.BoxGeometry(w, h, d), m, x, y, z)
  const disc = (parent, m, x, y, z, r, h) => {
    const obj = mesh(parent, new T.CylinderGeometry(r, r, h, 48), m, x, y, z)
    obj.rotation.x = Math.PI / 2
    return obj
  }
  const rim = (parent, m, x, y, z, r, d) => mesh(parent, new T.TorusGeometry(r, d, 8, 56), m, x, y, z)
  function decal(parent, x, y, z, w, h, paint) {
    if (!globalThis.document) return
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.round((512 * h) / w)
    const ctx = canvas.getContext('2d')
    ctx.scale(2, 2)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.fillStyle = ctx.strokeStyle = '#fff1bd'
    paint(ctx)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    textures.add(map)
    mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      x,
      y,
      z,
    )
  }
  for (const [a, b, h, y, m] of [
    [0.97, 1, 0.12, 0.08, ink],
    [0.91, 0.96, 0.1, 0.18, bronze],
    [0.6, 0.8, 0.12, 0.29, oak],
    [0.36, 0.51, 0.44, 0.56, ink],
    [0.52, 0.39, 0.09, 0.82, gold],
    [0.6, 0.54, 0.08, 0.9, bronze],
  ]) {
    mesh(group, new T.CylinderGeometry(a, b, h, 12), m, 0, y, 0)
  }
  box(oak, 0, 1.57, 0, 2.56, 1.23, 0.33)
  box(ink, 0, 1.57, 0.18, 2.44, 1.13, 0.09)
  for (const y of [0.96, 2.19]) {
    box(gold, 0, y, 0, 2.68, 0.055, 0.55)
    box(bronze, 0, y + 0.054, 0, 2.61, 0.055, 0.49)
  }
  for (const x of [-1.25, 1.25]) {
    box(bronze, x, 1.6, 0.19, 0.08, 1.16, 0.13)
    mesh(group, new T.OctahedronGeometry(0.1), gold, x, 2.34, 0)
  }
  // Suspended compass rose and moving needle.
  disc(group, ink, 0, 2.39, 0.02, 0.43, 0.21)
  rim(group, gold, 0, 2.39, 0.13, 0.417, 0.03)
  rim(group, bronze, 0, 2.39, 0.15, 0.321, 0.012)
  const hand = new T.Group()
  hand.position.set(0, 2.39, 0.18)
  group.add(hand)
  for (const sign of [1, -1]) {
    const blade = mesh(
      hand,
      new T.ConeGeometry(0.062, 0.36, 4),
      sign > 0 ? shine : bronze,
      0,
      sign * 0.177,
      0,
    )
    if (sign < 0) blade.rotation.z = Math.PI
  }
  disc(group, gold, 0, 2.39, 0.22, 0.05, 0.08)
  for (const side of [-1, 1]) {
    box(gold, side * 0.8, 2.02, 0.245, 0.68, 0.011, 0.02)
    box(bronze, side * 0.8, 1.985, 0.245, 0.43, 0.009, 0.02)
  }
  box(gold, 0, 1.37, 0.24, 2.13, 0.017, 0.03)
  const xOf = (i) => (i - 1.5) * 0.585
  const marks = [],
    lamps = []
  entries.forEach(([year, name, , color], i) => {
    const x = xOf(i)
    decal(group, x, 1.205, 0.25, 0.49, 0.19, (c) => {
      c.font = 'bold 89px Georgia,serif'
      c.fillText(String(year), 128, 54)
    })
    lamps.push(disc(group, bronze, x, 1.37, 0.273, 0.04, 0.06))
    const mark = new T.Group()
    mark.position.set(xOf(initial.indexOf(i)), 1.705, 0.285)
    group.add(mark)
    const border = rim(mark, gold, 0, 0, 0.05, 0.246, 0.017)
    disc(mark, metal(color), 0, 0, 0, 0.24, 0.095)
    decal(mark, 0, 0, 0.062, 0.47, 0.47, (c) => {
      c.lineWidth = 7
      c.beginPath()
      c.arc(128, 128, 120, 0, 2 * Math.PI)
      c.lineWidth = 2
      c.stroke()
      const path = [
        'M74 91 Q74 67 112 67 H154 Q190 67 190 91 Q190 113 154 113 H112 Q74 113 74 91 M121 67V47H140 M68 79V104 M101 88h4 M128 88h4 M154 88h4 M73 128Q86 119 100 128T128 128T156 128T184 128',
        'M160 83 A32 32 0 1 1 96 83 A32 32 0 1 1 160 83 M93 78 C29 132 109 121 155 94 S201 48 159 65 M168 62L179 59',
        'M78 121 Q129 104 177 121 M121 111V43 L167 58 L121 71 M82 68H95 M88 61V75 M166 87H176 M171 82V92',
        'M75 93 H187 L167 111H101Z M104 91V68H158V91 M114 66V48 M132 66V48 M150 66V48 M73 128Q86 119 100 128T128 128T156 128T184 128',
      ][i]
      c.lineWidth = 6
      c.stroke(new Path2D(path))
      c.font = 'bold 52px "Microsoft YaHei",sans-serif'
      c.fillText(name, 128, 177)
    })
    marks.push({ mark, border })
  })
  let lens
  let highlighted = -1,
    last,
    elapsed = 1,
    start = marks.map((m) => m.mark.position.x)
  return {
    group,
    highlight(i) {
      highlighted = i
    },
    update(time, dt, { opened, puzzle }) {
      const order = opened ? correct : orderOf(puzzle)
      if (!last || order.some((v, i) => last[i] !== v)) {
        start = marks.map((m) => m.mark.position.x)
        elapsed = last ? 0 : 1
        last = order
      }
      elapsed = Math.min(1, elapsed + dt * 2.65)
      const t = T.MathUtils.smoothstep(elapsed, 0, 1)
      hand.rotation.z = opened ? -time * 0.72 : 0.2 * Math.sin(time)
      marks.forEach(({ mark, border }, i) => {
        const target = xOf(order.indexOf(i))
        const lift = Math.abs(target - start[i]) > 0.01 ? Math.sin(t * Math.PI) : 0
        mark.position.x = T.MathUtils.lerp(start[i], target, t)
        mark.position.y = 1.705 + (highlighted === i ? 0.08 : 0) + lift * (target > start[i] ? 0.29 : -0.24)
        mark.position.z = 0.285 + lift * (target > start[i] ? 0.23 : 0.04)
        border.material = opened ? sea : highlighted === i ? shine : gold
        lamps[i].material = order[i] === i ? sea : bronze
      })
    },
    stampAt(x, y, width, height) {
      if (!lens) return -1
      const ray = new T.Raycaster()
      ray.setFromCamera(new T.Vector2((2 * x) / width - 1, 1 - (2 * y) / height), lens)
      const hit = ray.intersectObjects(
        marks.map((m) => m.mark),
        true,
      )[0]
      return marks.findIndex((m) => m.mark === hit?.object.parent)
    },
    view(camera, height) {
      lens = camera
      const space = Math.max(0.34, 1 - 190 / height)
      const slope = Math.tan((camera.fov * Math.PI) / 360)
      const distance = Math.max(1.52 / camera.aspect, 1.16 / space) / slope
      const y = 1.81 - distance * slope * (1 - space)
      camera.position.set(point.x, y, point.z - distance - 0.4)
      camera.lookAt(point.x, y, point.z)
    },
    dispose() {
      group.removeFromParent()
      group.clear()
      for (const set of [textures, geometries, materials]) for (const item of set) item.dispose()
    },
  }
}
export default {
  id: 'chronicle',
  title: '天涯纪年',
  npc: '纪遥',
  role: '档案员',
  machine: '远征纪年仪',
  clue: '远征日志',
  prize: '航时指针',
  badge: '时序校勘员',
  offer:
    '昨夜，四枚旅印从纪年仪上滚落。师父曾把远征日志夹进阿姆斯特朗的展牌，你愿意用它找回四段历史的顺序吗？',
  hint: '点一枚旅印就能读到一段日志，再点另一枚交换位置。先用登月的年份往前推，绿色灯亮起就说明这一枚归位了。',
  discovery: '扉页写着「1969 年，月面留下了人的足迹」。背后还有四段日志，分别对应四枚旅印。',
  success: '指针终于重新转动了！从海沟到太空，探险的脚步从未停下。这枚时序校勘员徽章就交给你。',
  match: (e) =>
    e.cat === 'history' && e.subName === '探险家' && e.name === '尼尔·阿姆斯特朗（Neil Armstrong）',
  build,
  mount,
}

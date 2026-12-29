import * as T from '../vendor/three.module.min.js'

const pi = Math.PI
const deg = pi / 180
const angles = [45, 67.5, 112.5, 157.5]
const initial = [2, 1, 1]
const final = [0, 0, 0]
const white = 0xfff8d2
const colors = [0xff342e, 0xff8020, 0xffdf20, 0x31ff69, 0x26ebff, 0x4f82ff, 0xc07aff]
// Exaggerated dispersion for visibility on a small screen. The same refraction law
// applies to both interfaces. These are illustrative indices, not measured glass data.
const indices = [1.46, 1.47, 1.48, 1.49, 1.5, 1.507, 1.515]
const a = [-0.55, -0.43],
  b = [-0.55, 0.38],
  prismX = 0.14,
  r = 0.3,
  screenX = 1.04
const center = 1.74
function state(raw) {
  return initial.map((v, i) =>
    Array.isArray(raw) && Number.isInteger(raw[i]) && raw[i] >= 0 && raw[i] < (i === 2 ? 2 : 4) ? raw[i] : v,
  )
}
function endpoint([x, y], dx, dy) {
  const t = Math.min(((dx > 0 ? 1.13 : -1.13) - x) / dx, ((dy > 0 ? 0.78 : -0.78) - y) / dy)
  return [x + dx * t, y + dy * t]
}
export function traceOptics(raw) {
  const [first, second, flipped] = state(raw)
  const rays = [[[-1.02, a[1]], a, white]]
  const reflect = (p, angle) => rays.push([p, endpoint(p, Math.cos(angle), Math.sin(angle)), white])
  if (first !== 0) {
    reflect(a, 2 * angles[first] * deg)
    return { rays, stage: 0 }
  }
  rays.push([a, b, white])
  if (second !== 0) {
    reflect(b, 2 * angles[second] * deg - pi / 2)
    return { rays, stage: 1 }
  }
  const left = -r / Math.sqrt(3)
  const entry = [prismX + left, b[1]]
  rays.push([b, entry, white])
  let received = 0
  indices.forEach((n, i) => {
    // Equilateral prism, horizontal incident ray. Mirror the path about its
    // horizontal axis when the apex is inverted.
    const t = Math.asin(0.5 / n)
    const m = Math.tan(t - pi / 6)
    const x = (r + m * left) / (Math.sqrt(3) + m)
    const sign = flipped ? -1 : 1
    const exit = [prismX + x, b[1] + sign * m * (x - left)]
    const slope = sign * Math.tan(pi / 6 - Math.asin(n * Math.sin(pi / 3 - t)))
    const y = exit[1] + slope * (screenX - exit[0])
    const hit = y >= -0.65 && y <= -0.19
    if (hit) received++
    rays.push([entry, exit, colors[i]], [exit, hit ? [screenX, y] : endpoint(exit, 1, slope), colors[i]])
  })
  return { rays, stage: received === colors.length ? 3 : 2 }
}

function build(point) {
  const group = new T.Group()
  group.position.set(point.x, 0, point.z)
  group.rotation.y = pi
  group.name = 'Newton optical bench'
  const mat = (color) => new T.MeshStandardMaterial({ color, metalness: 0.32, roughness: 0.36 })
  const gold = mat(0xe8af54),
    ink = mat(0x102637),
    teal = mat(0x17616d)
  const bright = (color) => new T.MeshBasicMaterial({ color })
  const cyan = bright(0x83eeff)
  function add(parent, geometry, material, x, y, z) {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const box = (p, m, x, y, z, w, h, d) => add(p, new T.BoxGeometry(w, h, d), m, x, y, z)
  const disc = (p, m, x, y, z, radius) => add(p, new T.CircleGeometry(radius, 40), m, x, y, z)
  const rim = (p, m, x, y, z, radius, width) => add(p, new T.TorusGeometry(radius, width, 6, 48), m, x, y, z)
  for (const [top, bottom, height, y, m] of [
    [0.96, 1.02, 0.15, 0.09, ink],
    [0.88, 0.96, 0.09, 0.21, gold],
    [0.42, 0.74, 0.19, 0.35, teal],
    [0.4, 0.44, 0.3, 0.57, ink],
    [0.65, 0.44, 0.12, 0.77, gold],
  ]) {
    add(group, new T.CylinderGeometry(top, bottom, height, 24), m, 0, y, 0)
  }
  const board = new T.Group()
  board.position.y = center
  group.add(board)
  box(board, gold, 0, 0, 0, 2.49, 1.85, 0.17)
  box(board, teal, 0, 0, 0.09, 2.43, 1.79, 0.07)
  box(board, ink, 0, 0, 0.13, 2.33, 1.69, 0.045)
  for (const sign of [-1, 1]) {
    box(board, gold, 0, sign * 0.82, 0.16, 2.31, 0.012, 0.01)
    box(board, gold, sign * 1.13, 0, 0.16, 0.012, 1.65, 0.01)
    for (const j of [-1, 1]) disc(board, gold, sign * 1.15, j * 0.84, 0.17, 0.039)
  }
  const grid = []
  for (let i = -5; i <= 5; i++) grid.push(i * 0.2, -0.8, 0.154, i * 0.2, 0.8, 0.154)
  for (let i = -4; i <= 4; i++) grid.push(-1.12, i * 0.2, 0.154, 1.12, i * 0.2, 0.154)
  const lines = new T.BufferGeometry()
  lines.setAttribute('position', new T.Float32BufferAttribute(grid, 3))
  board.add(new T.LineSegments(lines, new T.LineBasicMaterial({ color: 0x245569 })))
  box(board, gold, -1.04, a[1], 0.2, 0.18, 0.21, 0.12)
  box(board, teal, -1.045, a[1], 0.27, 0.14, 0.16, 0.04)
  box(board, bright(white), -0.962, a[1], 0.285, 0.037, 0.118, 0.05)
  box(board, gold, screenX + 0.04, -0.42, 0.21, 0.102, 0.54, 0.11)
  const screen = box(board, bright(0x87a6b5), screenX + 0.024, -0.42, 0.275, 0.06, 0.46, 0.06)
  const mirrors = [a, b].map(([x, y], i) => {
    disc(board, teal, x, y, 0.163, 0.224)
    rim(board, gold, x, y, 0.18, 0.224, 0.014)
    for (let j = 0; j <= i; j++) box(board, gold, x + (j - i / 2) * 0.05, y - 0.3, 0.175, 0.019, 0.086, 0.018)
    const g = new T.Group()
    board.add(g)
    g.position.set(x, y, 0.231)
    box(g, gold, 0, 0, 0, 0.424, 0.063, 0.06)
    box(g, cyan, 0, 0, 0.04, 0.38, 0.032, 0.035)
    for (const sign of [-1, 1]) disc(g, gold, sign * 0.196, 0, 0.045, 0.032)
    return g
  })
  const prism = new T.Group()
  board.add(prism)
  prism.position.set(prismX, b[1], 0.22)
  const tri = new T.Shape()
  tri.moveTo(0, r)
  tri.lineTo((-r * Math.sqrt(3)) / 2, -r / 2)
  tri.lineTo((r * Math.sqrt(3)) / 2, -r / 2)
  tri.closePath()
  const glass = new T.MeshBasicMaterial({
    color: 0x78ddff,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  })
  const geom = new T.ExtrudeGeometry(tri, { depth: 0.144, bevelEnabled: false })
  add(prism, geom, glass, 0, 0, -0.05)
  const edges = new T.LineSegments(new T.EdgesGeometry(geom), new T.LineBasicMaterial({ color: 0xb4f8ff }))
  edges.position.z = -0.05
  prism.add(edges)
  const beams = []
  function beam(i, color) {
    if (!beams[i]) {
      const core = box(board, bright(color), 0, 0, 0.32, 1, 0.013, 0.01)
      const haze = box(
        board,
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.29,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
        0,
        0,
        0.325,
        1,
        0.042,
        0.01,
      )
      const photon = disc(board, bright(color), 0, 0, 0.338, 0.017)
      beams[i] = { core, haze, photon }
    }
    return beams[i]
  }
  let key = '',
    path = []
  function paint(raw) {
    const next = state(raw)
    if (next.join() === key) return
    key = next.join()
    mirrors.forEach((g, i) => (g.rotation.z = angles[next[i]] * deg))
    prism.rotation.z = next[2] * pi
    const result = traceOptics(next)
    path = result.rays
    screen.material.color.set(result.stage === 3 ? 0xffffff : 0x87a6b5)
    path.forEach(([[x, y], [u, v], color], i) => {
      const { core, haze, photon } = beam(i, color)
      for (const part of [core, haze]) {
        part.scale.x = Math.hypot(u - x, v - y)
        part.rotation.z = Math.atan2(v - y, u - x)
        part.position.x = (u + x) / 2
        part.position.y = (v + y) / 2
        part.material.color.set(color)
      }
      photon.material.color.set(color)
    })
    beams.forEach(
      ({ core, haze, photon }, i) => (core.visible = haze.visible = photon.visible = i < path.length),
    )
  }
  paint(initial)
  let lens
  return {
    pick(x, y) {
      if (!lens) return -1
      const ray = new T.Raycaster()
      ray.setFromCamera({ x: (x * 2) / innerWidth - 1, y: 1 - (y * 2) / innerHeight }, lens)
      const local = board.worldToLocal(
        ray.ray.at((point.z - 0.23 - ray.ray.origin.z) / ray.ray.direction.z, new T.Vector3()),
      )
      return [a, b, [prismX, b[1]]].findIndex(([u, v]) => Math.hypot(local.x - u, local.y - v) < 0.26)
    },
    group,
    paint,
    update(time, dt, { opened, puzzle } = {}) {
      paint(opened ? final : puzzle)
      path.forEach(([[x, y], [u, v]], i) => {
        const t = (time * 1.45 + i * 0.24) % 1
        beams[i].photon.position.set(x + t * (u - x), y + t * (v - y), 0.338)
      })
    },
    view(camera, height) {
      lens = camera
      const free = Math.max(0.32, 1 - 190 / height)
      const slope = Math.tan((camera.fov * deg) / 2)
      const d = Math.max(1.36 / camera.aspect, 1.03 / free) / slope
      const y = center - d * slope * (1 - free)
      camera.position.set(point.x, y, point.z - d - 0.34)
      camera.lookAt(point.x, y, point.z)
    },
    dispose() {
      const materials = new Set()
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material) materials.add(o.material)
      })
      materials.forEach((m) => m.dispose())
      group.removeFromParent()
      group.clear()
    },
  }
}
function mount({ root, model, raw, save, win, tone }) {
  const values = state(raw)
  root.innerHTML =
    '<section class="opticalDesk"><strong>分光实验　·　让七色光落在右下光屏</strong><p aria-live="polite"></p><div>' +
    ['转镜 Ⅰ', '转镜 Ⅱ', '三棱镜']
      .map((name, i) => '<button data-optic="' + i + '">' + name + '<b></b></button>')
      .join('') +
    '</div></section>'
  const desk = root.querySelector('.opticalDesk')
  const hints = [
    '让左下的白光转向上方的 Ⅱ 号镜。',
    '白光已抵达上方，试着让它水平射进棱镜。',
    '光束分开了！观察棱镜底边，设法让彩光向下偏折。',
    '光屏已点亮。紫光比红光偏折得更远。',
  ]
  let finished = false
  function render() {
    const { stage } = traceOptics(values)
    desk.querySelector('p').textContent = hints[stage]
    desk
      .querySelectorAll('b')
      .forEach(
        (b, i) =>
          (b.textContent = i === 2 ? (values[i] ? '▽ 尖向下' : '△ 尖向上') : '↻ ' + angles[values[i]] + '°'),
      )
    model.paint(values)
    if (stage === 3) {
      finished = true
      win()
    }
  }
  desk.onclick = (e) => {
    const target = e.target.closest('[data-optic]')
    if (!target || finished) return
    const index = Number(target.dataset.optic)
    values[index] = (values[index] + 1) % (index === 2 ? 2 : 4)
    save(values.slice())
    tone([330 + index * 110])
    render()
  }
  const dialog = root.closest('dialog')
  const pick = (event) => {
    if (event.target !== dialog || finished || event.clientY >= dialog.getBoundingClientRect().top) return
    const i = model.pick(event.clientX, event.clientY)
    if (i >= 0) desk.querySelector('[data-optic="' + i + '"]').click()
  }
  dialog?.addEventListener('click', pick)
  render()
  return () => {
    dialog?.removeEventListener('click', pick)
    desk.onclick = null
  }
}

export default {
  id: 'optics',
  title: '失色的光谱',
  npc: '许澄',
  role: '光学研究员',
  machine: '分光实验台',
  clue: '牛顿分光笔记',
  prize: '七色光谱片',
  badge: '追光实验家',
  offer:
    '实验台搬进新馆后，光屏上就再没出现过彩虹。能去艾萨克·牛顿的展台取回分光笔记，帮我重新校准两面镜子和棱镜吗？',
  hint: '镜面反射时，入射角等于反射角。让白光先向上，再向右。棱镜会让光线偏向较宽的底边。',
  discovery: '笔记的页边画着两道直角弯。先让白光从 Ⅰ 号镜抵达 Ⅱ 号镜，再把光送进三棱镜。光屏装在右下角。',
  success:
    '看光谱片，紫光偏折得比红光更远！白光本来就包含这些颜色，棱镜把它们分开了。送你一枚「追光实验家」徽章。',
  match: (e) => e.key === 'item-629324a41d317423',
  build,
  mount,
}

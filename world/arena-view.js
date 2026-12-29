import * as T from '../vendor/three.module.min.js'
import { buildSpirit } from './spirit-models.js'

const gold = 0xffca62,
  cream = 0xffe8b8
function kit(root) {
  const mats = new Map(),
    geos = new Set()
  function add(geo, color, x, y, z) {
    if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, flatShading: true }))
    geos.add(geo)
    const m = new T.Mesh(geo, mats.get(color))
    root.add(m)
    m.position.set(x, y, z)
    return m
  }
  return {
    add,
    dispose() {
      for (const g of geos) g.dispose()
      for (const m of mats.values()) m.dispose()
    },
  }
}

export function gymFlag(scene) {
  const node = new T.Group()
  const { add } = kit(node)
  const pole = 0x673426
  add(new T.CylinderGeometry(0.055, 0.071, 2.4, 8), pole, 0, 1.2, 0)
  add(new T.CylinderGeometry(0.23, 0.32, 0.24, 8), 0xe5d4b4, 0, 0.12, 0)
  add(new T.BoxGeometry(1.07, 0.068, 0.068), gold, 0.36, 2.32, 0)
  add(new T.OctahedronGeometry(0.135), gold, 0, 2.55, 0)
  const fabric = add(new T.BoxGeometry(0.76, 1.1, 0.035), 0x123c64, 0.45, 1.72, 0)
  const sigil = add(new T.OctahedronGeometry(0.23), gold, 0.45, 1.77, 0.05)
  sigil.scale.set(0.88, 1.33, 0.42)
  for (const a of [-1, 1]) add(new T.BoxGeometry(0.77, 0.042, 0.055), gold, 0.45, 1.72 + a * 0.46, 0)
  scene.add(node)
  node.visible = false
  return {
    node,
    update(g, t, won) {
      fabric.material.color.setHex(g.color)
      sigil.material.color.setHex(won ? 0xffd45b : 0xfff1cd)
      sigil.rotation.y = t * 1.5
      node.rotation.y = 0.07 * Math.sin(t * 2)
    },
  }
}
export function arenaView(container) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-4, 4, 1.5, -1.5, 0.01, 55)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio))
  renderer.domElement.setAttribute('aria-hidden', 'true')
  container.prepend(renderer.domElement)
  const { add, dispose } = kit(scene)
  scene.add(new T.HemisphereLight(0xfff7d4, 0xb7d9ff, 2))
  const sun = new T.DirectionalLight(0xffefd9, 2.4)
  sun.position.set(-5, 8, 5)
  scene.add(sun)
  cam.position.set(0, 3.8, 12)
  cam.lookAt(0, 0.8, 0)
  const disc = (x, z, r, y, h, col, n = 24) => add(new T.CylinderGeometry(r, r + 0.02, h, n), col, x, y, z)
  for (const side of [-1, 1]) {
    const x = side * 2.15
    disc(x, 0, 1.42, -0.27, 0.25, 0x495879)
    disc(x, 0, 1.39, -0.14, 0.04, gold)
    disc(x, 0, 1.33, -0.07, 0.1, 0xf2c896)
    disc(x, 0, 1.24, -0.02, 0.04, 0xfff0c5)
    disc(x, 0, 0.77, 0.002, 0.007, 0xcfab90)
    for (let i = 0; i < 7; i++) {
      const a = i * 0.23 + 0.13,
        u = 5.65 * Math.sin(a) * side,
        z = -5 * Math.cos(a)
      const h = 2.5 + 0.5 * Math.sin(5 * i)
      disc(u, z, 0.16, h / 2, h, cream, 10)
      disc(u, z, 0.26, h, 0.15, 0xdca454, 10)
      add(new T.OctahedronGeometry(0.18), gold, u, h + 0.25, z)
      const tree = add(
        new T.DodecahedronGeometry(0.87),
        i % 2 ? 0x638f95 : 0x8abaa0,
        u + side * 0.49,
        1,
        z - 1,
      )
      tree.scale.y = 2.6
    }
  }
  const banner = disc(0, 0, 6, -0.61, 0.94, 0x2d7082, 32)
  for (const r of [1, 1.08, 3.96, 4.05, 4.77, 5.4]) {
    const arc = add(new T.TorusGeometry(r, 0.022, 5, 64), r > 4.2 ? 0xc29c5f : 0xffdf96, 0, -0.125, 0)
    arc.rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const inlay = add(new T.OctahedronGeometry(0.13), cream, 4.4 * Math.sin(a), -0.117, 4.4 * Math.cos(a))
    inlay.scale.set(0.72, 0.1, 2)
    inlay.rotation.y = a
  }
  for (const a of [0, Math.PI / 4]) {
    const rose = add(new T.OctahedronGeometry(0.73), cream, 0, -0.115, 0)
    rose.scale.set(1, 0.02, 1)
    rose.rotation.y = a
  }
  const jewel = add(new T.OctahedronGeometry(0.29), gold, 0, 1.22, -3.6)
  const disk = add(new T.TorusGeometry(0.47, 0.032, 7, 40), gold, 0, 1.22, -3.6)
  const effects = new T.Group()
  scene.add(effects)
  const spark = add(new T.IcosahedronGeometry(0.19, 1), 0xffd778, 0, 0, 0)
  spark.material.emissive.setHex(0x885520)
  effects.add(spark)
  const bits = []
  for (let i = 0; i < 20; i++) {
    const m = add(new T.OctahedronGeometry(0.064), i % 2 ? 0xffdd74 : 0xfff4bc, 0, 0, 0)
    bits.push(m)
    effects.add(m)
  }
  effects.visible = false
  let models = [],
    half = 4,
    frame = 0,
    last = 0,
    hit = null
  function resize() {
    const w = container.clientWidth,
      h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    const aspect = w / h
    half = Math.max(3.2, 1.41 * aspect)
    cam.left = -half
    cam.right = half
    cam.top = half / aspect
    cam.bottom = -half / aspect
    cam.updateProjectionMatrix()
  }
  const ob = new ResizeObserver(resize)
  ob.observe(container)
  function clear() {
    for (const m of models) m.dispose()
    models = []
  }
  function change(hero, evolved, enemy, advanced, g) {
    clear()
    banner.material.color.setHex(g.color)
    models = [buildSpirit(hero, evolved), buildSpirit(enemy, advanced)]
    for (const [i, m] of models.entries()) {
      const v = new T.Box3().setFromObject(m.group).getSize(new T.Vector3())
      m.group.scale.setScalar(Math.min(1.78 / v.y, 2 / v.x, 1.8))
      m.group.rotation.y = i ? -0.85 : 0.85
      scene.add(m.group)
    }
    resize()
    hit = null
    container.style.setProperty('--gym-hue', '#' + g.color.toString(16).padStart(6, '0'))
    draw(performance.now())
  }
  function draw(now) {
    const t = now / 1000
    const p = hit ? (now - last) / 480 : 2
    const loc = Math.min(2.15, half * 0.53)
    const swing = p < 1 ? Math.sin(Math.PI * p) : 0
    for (const [i, m] of models.entries()) {
      const dir = i ? 1 : -1
      const push = i ? (hit?.hit ? Math.sin(Math.max(0, p - 0.42) * 5.4) * 0.2 : 0) : -0.65
      m.group.position.set(dir * (loc + swing * push), swing * 0.22, 0)
      m.update(t)
    }
    jewel.rotation.y = t * 1.7
    disk.rotation.y = Math.sin(t) * 0.58
    effects.visible = !!swing
    if (swing) {
      const goal = hit.hit ? loc : -loc
      spark.position.set(T.MathUtils.lerp(-loc, goal, Math.min(1, p * 2)), 0.8 + 0.32 * swing, 0.63)
      spark.scale.setScalar(swing * 1.36)
      bits.forEach((m, i) => {
        const a = i * 2.4,
          r = Math.max(0, p - 0.36) * (1.68 + 0.6 * Math.sin(i))
        m.position.set(goal + Math.sin(a) * r, 0.85 + Math.cos(a) * r, 0.53 + 0.14 * Math.sin(i))
        m.scale.setScalar(p < 0.36 ? 0 : swing * 1.65)
      })
    }
    renderer.render(scene, cam)
  }
  function loop(now) {
    draw(now)
    frame = requestAnimationFrame(loop)
  }
  frame = requestAnimationFrame(loop)
  return {
    change,
    attack(outcome) {
      last = performance.now()
      hit = outcome
    },
    dispose() {
      cancelAnimationFrame(frame)
      ob.disconnect()
      clear()
      dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}

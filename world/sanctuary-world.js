import { buildSpirit } from './spirit-models.js'
import * as T from '../vendor/three.module.min.js'

export const weatherNames = { clear: '晴朗', mist: '薄雾', petals: '花雨', rain: '阵雨', snow: '飘雪' }
const clear = 'clear',
  mist = 'mist',
  petals = 'petals',
  rain = 'rain',
  snow = 'snow'
const fronts = {
  athens: [mist, clear, mist, clear, clear, rain, petals, clear],
  giza: [clear, mist, clear, clear, clear, clear, clear, mist],
  beijing: [snow, clear, mist, clear, petals, rain, snow, snow],
  rome: [mist, rain, mist, clear, clear, rain, clear, mist],
  paris: [clear, rain, mist, clear, rain, petals, clear, rain],
}
export const wrap = (h) => ((h % 24) + 24) % 24
export function skyAt(id, h, override) {
  const hour = wrap(h),
    slot = Math.floor(hour / 3),
    w = fronts[id] || fronts.athens
  const manual = Object.hasOwn(weatherNames, override)
  const weather = manual ? override : w[slot],
    sm = T.MathUtils.smoothstep
  const cover = { clear: 0, petals: 0.14, mist: 0.54, snow: 0.65, rain: 0.85 }
  const overcast = manual ? cover[weather] : T.MathUtils.lerp(cover[w[(slot + 7) % 8]], cover[weather], sm(hour % 3, 0, 0.28))
  return { hour, weather, night: 1 - sm(hour, 4.5, 7.7) + sm(hour, 17.3, 20.2), overcast }
}

// One instanced batch, wrapped around the player as the camera moves.
export function climateField(scene) {
  const ball = new T.IcosahedronGeometry(1, 0)
  const paint = new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
  const pool = new T.InstancedMesh(ball, paint, 460)
  pool.frustumCulled = false
  pool.visible = false
  scene.add(pool)
  const m = new T.Object3D()
  const seed = (i) => (((Math.sin(i * 43.1) * 32854.9) % 1) + 1) % 1
  const seeds = Array.from({ length: 460 }, (_, i) => [
    seed(i + 15),
    seed(i + 800),
    seed(i + 1300),
    seed(i + 730),
  ])
  const modulo = (v, n) => ((v % n) + n) % n
  let old
  return {
    update(p, t, weather) {
      pool.visible = !!p && weather !== 'clear'
      if (!pool.visible) return
      const rainy = weather === 'rain',
        misty = weather === 'mist',
        bloom = weather === 'petals'
      if (weather !== old) {
        old = weather
        pool.count = rainy ? 460 : misty ? 68 : bloom ? 95 : 280
        paint.color.setHex(rainy ? 0x96ddff : misty ? 0xc1e5f1 : bloom ? 0xffafc5 : 0xf7fdff)
        paint.opacity = rainy ? 0.5 : misty ? 0.057 : bloom ? 0.9 : 0.87
      }
      for (let i = 0; i < pool.count; i++) {
        const [u, v, w, k] = seeds[i],
          a = i + t * (0.4 + v),
          s = 0.65 + k
        const x = p.x + modulo(u * 30 - p.x + t * (rainy ? 2.8 : 0.6) + Math.sin(a) * 0.55, 30) - 15
        const z = p.z + modulo(v * 30 - p.z + Math.cos(a * 0.55) * 0.7, 30) - 15
        const y = misty
          ? p.y + 2.5 * w - 0.7
          : p.y + modulo(w * 16 - t * (rainy ? 15 : bloom ? 0.65 : 1.24) * s - p.y, 16) - 3
        m.position.set(x, y, z)
        if (rainy) {
          m.scale.set(0.012, 0.28, 0.012)
          m.rotation.set(0, 0, 0.18)
        } else if (misty) {
          m.scale.set(4 * s, 0.6 * s, 2.7 * s)
          m.rotation.set(0, i, 0)
        } else if (bloom) {
          m.scale.set(0.055 * s, 0.012, 0.029 * s)
          m.rotation.set(a, a * 0.6, a)
        } else {
          m.scale.setScalar(0.022 * s)
          m.rotation.set(0, 0, 0)
        }
        m.updateMatrix()
        pool.setMatrixAt(i, m.matrix)
      }
      pool.instanceMatrix.needsUpdate = true
    },
    dispose() {
      pool.removeFromParent()
      pool.dispose()
      paint.dispose()
      ball.dispose()
    },
  }
}

function sculptures() {
  const shapes = new Map()
  const surfaces = new Map()
  function make(parent, type, color, x, y, z, a, b = a, c = a, lit = false) {
    if (!shapes.has(type))
      shapes.set(
        type,
        type === 'round'
          ? new T.CylinderGeometry(0.5, 0.5, 1, 12)
          : type === 'gem'
            ? new T.OctahedronGeometry(0.5)
            : type === 'spire'
              ? new T.ConeGeometry(0.55, 1, 5)
              : type === 'ring'
                ? new T.TorusGeometry(0.48, 0.024, 6, 36)
                : new T.BoxGeometry(),
      )
    const key = String(color) + lit
    if (!surfaces.has(key))
      surfaces.set(
        key,
        lit ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color, flatShading: true }),
      )
    const obj = new T.Mesh(shapes.get(type), surfaces.get(key))
    obj.scale.set(a, b, c)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  return {
    make,
    dispose() {
      for (const o of [...shapes.values(), ...surfaces.values()]) o.dispose()
    },
  }
}
const gold = 0xffc56a

export function portal(scene, site, ground) {
  const g = new T.Group(),
    { make, dispose } = sculptures()
  g.position.set(site.x, ground, site.z)
  g.rotation.y = -Math.sign(site.x) * 1.03
  const { stone, glow } = site
  const ring = new T.Group()
  g.add(ring)
  ring.position.y = 1.39
  g.scale.setScalar(1.11)
  make(g, 'round', stone, 0, 0.09, 0, 1.52, 0.25, 1.52)
  make(g, 'round', gold, 0, 0.22, 0, 1.36, 0.05, 1.36)
  make(g, 'round', stone, 0, 0.28, 0, 1.22, 0.09, 1.22)
  for (const j of [-1, 1]) {
    make(g, 'box', stone, j * 0.72, 0.79, 0, 0.24, 1.08, 0.32)
    make(g, 'box', gold, j * 0.72, 1.32, 0, 0.33, 0.09, 0.37)
    if (site.ability === '洞察') {
      make(g, 'round', stone, j * 0.72, 1.96, 0, 0.25, 1.22, 0.25)
      make(g, 'box', gold, j * 0.72, 2.57, 0, 0.36, 0.11, 0.4)
    } else if (site.ability === '解印') {
      make(g, 'box', stone, j * 0.72, 1.99, 0, 0.2, 1.27, 0.24)
      make(g, 'round', 0xff7331, j * 1.06, 2.18, 0, 0.23, 0.34, 0.23, true)
      make(g, 'box', stone, j * 0.62, 2.55, 0, 1.32, 0.16, 0.53).rotation.z = j * 0.14
    } else if (site.ability === '入画') {
      make(g, 'box', gold, j * 0.81, 1.38, 0, 0.08, 2.15, 0.14)
      make(g, 'box', stone, j * 0.39, 2.36, 0, 0.93, 0.19, 0.17).rotation.z = -j * 0.41
    } else {
      make(g, 'spire', stone, j * 0.72, 1.69, 0, 0.35, 0.68, 0.35)
      make(g, 'gem', gold, j * 0.72, 2.05, 0, 0.13, 0.22, 0.15)
    }
  }
  if (site.ability === '洞察') {
    make(g, 'box', stone, 0, 2.72, 0, 2.13, 0.19, 0.5)
    for (const j of [-1, 1]) make(g, 'box', gold, j * 0.49, 2.97, 0, 1.2, 0.11, 0.52).rotation.z = -j * 0.33
  }
  make(ring, 'ring', gold, 0, 0, 0, 1.56)
  const ripple = make(ring, 'ring', glow, 0, 0, 0, 1.33, 1.33, 1.33, true)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    make(ring, 'gem', glow, 0.75 * Math.cos(a), 0.75 * Math.sin(a), 0, 0.13, 0.24, 0.13, true).rotation.z =
      a - Math.PI * 0.5
  }
  const core = make(g, 'gem', glow, 0, 1.32, 0, 0.57, 0.91, 0.57, true)
  scene.add(g)
  return {
    update(t, active) {
      ripple.visible = active
      core.position.y = 1.32 + 0.1 * Math.sin(2.5 * t)
      core.rotation.y = t * 1.4
      ring.rotation.z = t * 0.44
      core.material.color.setHex(active ? glow : 0x9aafbb)
    },
    dispose() {
      g.removeFromParent()
      dispose()
    },
  }
}

// A miniature walkable sanctuary, drawn on demand only while the chamber is open.
export function chamber(host, site, run, onTile, helper, evolved) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  const canvas = renderer.domElement
  host.append(canvas)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4.4, 4.4, 4, -4, 0.1, 100)
  camera.position.set(0, 10, 6)
  camera.lookAt(0, 0, 0)
  const sunlight = new T.DirectionalLight(0xffe3bc, 2.8)
  sunlight.position.set(4, 9, 4)
  scene.add(new T.HemisphereLight(0xd2f0ff, 0x705697, 1.75), sunlight)
  const { make, dispose } = sculptures(),
    buttons = [],
    locks = [],
    crystals = [],
    runes = []
  const { stone, glow, ground } = site
  for (let z = 0; z < 7; z++)
    for (let x = 0; x < 7; x++) {
      const tile = site.map[z][x],
        id = z * 7 + x,
        u = x - 3,
        v = z - 3
      if (tile === '#') {
        const h = 0.4 + 0.6 * Math.sin(id * 4) ** 2
        make(scene, 'spire', stone, u, h / 2 - 0.15, v, 0.92, h, 0.92)
        if (id % 3 === 0) make(scene, 'gem', glow, u + 0.32, h * 0.53, v + 0.16, 0.18, 0.44, 0.22, true)
        continue
      }
      const b = make(scene, 'box', ground, u, -0.27, v, 0.965, 0.51, 0.965)
      b.userData.id = id
      buttons.push(b)
      const line = make(scene, 'ring', glow, u, 0.015, v, 0.52, 0.52, 0.52, true)
      line.rotation.x = Math.PI / 2
      runes.push([id, line])
      if (tile === '@') {
        const seal = new T.Group()
        seal.position.set(u, 0, v)
        scene.add(seal)
        make(seal, 'box', stone, 0, 0.46, 0, 0.78, 0.9, 0.67)
        make(seal, 'box', gold, 0, 0.74, 0, 0.83, 0.1, 0.74)
        make(seal, 'gem', glow, 0, 0.91, 0.087, 0.43, 0.73, 0.43, true)
        locks.push([id, seal])
      }
      if (tile === '*') {
        make(scene, 'round', stone, u, 0.06, v, 0.54, 0.15, 0.54)
        crystals.push([id, make(scene, 'gem', gold, u, 0.66, v, 0.51, 0.9, 0.51, true)])
      }
      if (tile === 'X') {
        make(scene, 'box', 0xb85626, u, 0.28, v, 0.76, 0.52, 0.55)
        make(scene, 'box', gold, u, 0.44, v, 0.8, 0.12, 0.58)
        make(scene, 'box', gold, u, 0.54, v, 0.13, 0.19, 0.58)
      }
    }
  const halo = make(scene, 'ring', gold, 0, 0, -3, 0.92, 0.92, 0.92, true)
  halo.rotation.x = Math.PI / 2
  const hero = new T.Group()
  scene.add(hero)
  const [ux, uz] = [(run.at % 7) - 3, Math.floor(run.at / 7) - 3]
  hero.position.set(ux, 0.35, uz)
  make(hero, 'round', 0x115b76, 0, -0.04, 0, 0.43, 0.42, 0.43)
  make(hero, 'box', 0xf6af68, 0, 0.23, 0, 0.42, 0.36, 0.41)
  for (const s of [-1, 1]) make(hero, 'box', 0x18384e, s * 0.1, 0.23, 0.21, 0.05, 0.075, 0.04)
  make(hero, 'round', 0xf1a13b, 0, 0.42, 0, 0.76, 0.11, 0.76)
  make(hero, 'round', 0xffd166, 0, 0.56, 0, 0.53, 0.21, 0.53)
  make(hero, 'round', 0x933827, 0, 0.51, 0, 0.56, 0.07, 0.56)
  make(hero, 'gem', 0xdf5241, 0.18, 0.71, 0, 0.15, 0.48, 0.15).rotation.z = -0.4
  const pet = buildSpirit(helper, evolved)
  const wisp = pet.group
  wisp.scale.setScalar(0.49)
  wisp.rotation.x = -0.44
  scene.add(wisp)
  const pathLight = new T.MeshBasicMaterial({ color: 0x24dcff })
  const normalLight = runes[0][1].material
  const ray = new T.Raycaster()
  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
      },
      camera,
    )
    const hit = ray.intersectObjects(buttons, false)[0]
    if (hit) onTile(hit.object.userData.id)
  }
  function resize() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight)
    renderer.setSize(w, h, false)
    camera.left = -Math.max(4.25, (3.8 * w) / h)
    camera.right = -camera.left
    camera.top = (camera.right * h) / w
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
  }
  const obs = new ResizeObserver(resize)
  obs.observe(host)
  resize()
  let frame
  function draw(ms) {
    const t = ms * 0.001
    halo.visible = run.taken.length === 2
    halo.position.y = 0.15 + 0.12 * Math.sin(t * 3)
    for (const [id, obj] of locks) {
      if (run.opened.includes(id)) obj.scale.y = Math.max(0.001, obj.scale.y * 0.78)
      obj.visible = obj.scale.y > 0.01
    }
    for (const [id, obj] of crystals) {
      obj.visible = !run.taken.includes(id)
      obj.position.y = 0.64 + 0.09 * Math.cos(t * 3 + id)
      obj.rotation.y = t * 1.88
    }
    for (const [id, line] of runes) {
      const lit = run.lights?.has(id)
      line.visible =
        lit || Math.abs((id % 7) - (run.at % 7)) + Math.abs(Math.floor(id / 7) - Math.floor(run.at / 7)) === 1
      line.material = lit ? pathLight : normalLight
      line.scale.setScalar(lit ? 0.83 + 0.055 * Math.sin(5 * t) : 0.56)
    }
    pet.update(t)
    hero.position.x += ((run.at % 7) - 3 - hero.position.x) * 0.3
    hero.position.z += (Math.floor(run.at / 7) - 3 - hero.position.z) * 0.3
    hero.position.y = 0.35 + Math.abs(Math.sin(t * 4)) * 0.036
    wisp.position.set(
      hero.position.x + 0.51 + Math.sin(t) * 0.06,
      0.82 + 0.1 * Math.cos(3 * t),
      hero.position.z + 0.25 * Math.cos(t),
    )
    renderer.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(frame)
    obs.disconnect()
    pet.dispose()
    pathLight.dispose()
    dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}

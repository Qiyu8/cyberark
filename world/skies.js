import { palace, ground, court, dock, covered } from './sky-palace.js'
import { creatures, weather } from './sky-life.js'
import { createAtmosphere } from './sky-atmosphere.js'
import { buildCitadels, skyFragment, waterfalls } from './sky-city.js'
import * as T from '../vendor/three.module.min.js'

const TAU = Math.PI * 2
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const clamp = T.MathUtils.clamp
const sites = [
  { id: 'dawn', name: '朝霞庭', color: 0xffb344, xyz: [0, 19, 5], code: [0, 1, 2] },
  { id: 'tide', name: '垂瀑林', color: 0x4dffee, xyz: [-39, 24, -26], code: [2, 0, 1, 2] },
  { id: 'star', name: '星轨台', color: 0xee98ff, xyz: [38, 17, -28], code: [1, 2, 0, 2, 1] },
  { id: 'ship', name: '星舟使者', color: 0xffec8a, xyz: [0, 27, -64] },
]
const tones = ['日', '月', '星']

export function skyQuest(state) {
  const beacons = sites
    .slice(0, 3)
    .filter((s) => Array.isArray(state.beacons) && state.beacons.includes(s.id))
    .map((s) => s.id)
  state.beacons = beacons
  state.crown = beacons.length === 3 && state.crown === true
  let notes = 0
  const goal = () => (state.crown ? null : sites.find((s) => !beacons.includes(s.id)))
  return {
    goal,
    count: () => notes,
    reset() {
      notes = 0
    },
    play(i) {
      const site = goal()
      if (!site) return 'done'
      if (!site.code) {
        state.crown = true
        return 'crown'
      }
      if (site.code[notes] !== i) {
        notes = 0
        return 'miss'
      }
      if (++notes === site.code.length) {
        notes = 0
        beacons.push(site.id)
        return 'lit'
      }
      return 'note'
    },
  }
}

const gold = 0xffc451,
  ivory = 0xfff1cd,
  navy = 0x162950,
  aqua = 0x31dfd8,
  rose = 0xfc5953
function createKit(hd) {
  const geometries = new Set()
  const materials = new Set()
  const geom = (g) => {
    geometries.add(g)
    return g
  }
  const mat = (m) => {
    materials.add(m)
    return m
  }
  const ball = geom(new T.SphereGeometry(1, 14, 10)),
    stone = geom(new T.DodecahedronGeometry()),
    box = geom(new T.BoxGeometry()),
    gem = geom(new T.OctahedronGeometry()),
    cone = geom(new T.ConeGeometry(1, 1, 9)),
    rod = geom(new T.CylinderGeometry(1, 1, 1, 12)),
    ring = geom(new T.TorusGeometry(1, 0.035, 8, 52))
  const lit = mat(new T.MeshBasicMaterial({ color: new T.Color().setScalar(hd ? 4 : 1) })),
    paint = mat(new T.MeshStandardMaterial({ roughness: 0.75 })),
    tmp = new T.Object3D(),
    up = V(0, 1, 0)
  function node(parent, x = 0, y = 0, z = 0) {
    const o = new T.Group()
    parent.add(o)
    o.position.set(x, y, z)
    return o
  }
  // Every articulated section and the static scenery use their own instance batches.
  function batch(parent) {
    const byMesh = new Map()
    function shape(g, c, x, y, z, a, b = a, d = a, bright = false, rotation = null) {
      const key = g.id + ':' + bright
      if (!byMesh.has(key)) byMesh.set(key, { g, bright, list: [] })
      tmp.position.set(x, y, z)
      tmp.scale.set(a, b, d)
      if (rotation?.isQuaternion) tmp.quaternion.copy(rotation)
      else tmp.rotation.set(...(rotation || [0, 0, 0]))
      tmp.updateMatrix()
      byMesh.get(key).list.push([new T.Color(c), tmp.matrix.clone()])
    }
    function line(c, a, b, r, taper = false, bright = false) {
      const mid = a.clone().lerp(b, 0.5),
        v = b.clone().sub(a)
      shape(
        taper ? cone : rod,
        c,
        mid.x,
        mid.y,
        mid.z,
        r,
        v.length(),
        r,
        bright,
        new T.Quaternion().setFromUnitVectors(up, v.normalize()),
      )
    }
    function flush() {
      for (const { g, bright, list } of byMesh.values()) {
        const inst = new T.InstancedMesh(g, bright ? lit : paint, list.length)
        list.forEach(([c, m], i) => {
          inst.setMatrixAt(i, m)
          inst.setColorAt(i, c)
        })
        parent.add(inst)
      }
      byMesh.clear()
    }
    return { shape, line, flush }
  }
  return {
    mat,
    geom,
    ball,
    stone,
    box,
    gem,
    cone,
    rod,
    ring,
    node,
    batch,
    dispose(scene) {
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
      })
      for (const g of geometries) g.dispose()
      for (const m of materials) m.dispose()
    },
  }
}

function wyvern(scene, k, wild = false) {
  const { node, batch, ball, cone, rod, gem, mat, geom } = k
  const body = node(scene),
    { shape: f, line, flush } = batch(body)
  const jade = wild ? 0xb42b36 : 0x087480,
    deep = wild ? 0x72223c : 0x123858,
    scale = wild ? 0xff8141 : 0x21b8ae
  f(ball, jade, 0, 0, 0, 0.58, 0.52, 1.52)
  f(ball, ivory, 0, -0.22, -0.2, 0.47, 0.36, 1.22)
  for (let i = 0; i < 5; i++) {
    f(
      ball,
      i % 2 ? scale : jade,
      0,
      0.17 + i * 0.16,
      -0.9 - i * 0.22,
      0.39 - i * 0.024,
      0.42 - i * 0.02,
      0.59,
    )
    f(cone, gold, 0, 0.59 + i * 0.14, -0.81 - i * 0.22, 0.11, 0.35, 0.13, false, [0.45, 0, 0])
  }
  f(ball, jade, 0, 1.13, -2.15, 0.51, 0.43, 0.59)
  f(ball, scale, 0, 1.05, -2.62, 0.39, 0.24, 0.49)
  f(ball, ivory, 0, 0.91, -2.65, 0.35, 0.16, 0.45)
  for (const s of [-1, 1]) {
    f(ball, ivory, 0.38 * s, 1.27, -2.34, 0.13, 0.145, 0.19)
    f(ball, navy, 0.45 * s, 1.28, -2.41, 0.08, 0.1, 0.105)
    line(gold, V(0.29 * s, 1.34, -2.07), V(0.62 * s, 1.94, -1.43), 0.148, true)
    line(aqua, V(0.39 * s, 1.02, -2.03), V(0.84 * s, 1.36, -1.52), 0.16, true)
    line(deep, V(0.35 * s, -0.14, 0.52), V(0.54 * s, -0.49, 1.19), 0.165)
    for (let d = -1; d <= 1; d++)
      line(ivory, V(0.53 * s, -0.49, 1.15), V((0.54 + d * 0.12) * s, -0.59, 1.52), 0.055, true)
    for (let i = 0; i < 5; i++) f(gem, scale, 0.5 * s, 0.12, -0.66 + i * 0.31, 0.12, 0.21, 0.28)
  }
  if (!wild) {
    // Traveller with a scarlet scarf and the home island's straw hat.
    f(ball, 0x7e4235, 0, 0.41, 0.06, 0.55, 0.23, 0.63)
    f(ball, navy, 0, 0.74, 0.04, 0.28, 0.39, 0.24)
    f(ball, 0x4d2a2a, 0, 1.16, -0.03, 0.28, 0.3, 0.28)
    f(rod, 0xffcb74, 0, 1.34, -0.03, 0.47, 0.055, 0.47)
    f(rod, 0xcb7131, 0, 1.42, -0.03, 0.29, 0.15, 0.29)
    f(ball, 0xffc777, 0, 1.5, -0.03, 0.28, 0.08, 0.28)
    f(rod, rose, 0, 0.96, 0, 0.31, 0.135, 0.27)
    line(rose, V(0, 0.97, 0.17), V(-0.56, 0.82, 0.94), 0.09, true)
    for (const s of [-1, 1]) {
      line(navy, V(s * 0.18, 0.85, 0), V(s * 0.35, 0.62, -0.42), 0.113)
      line(0x583e33, V(s * 0.15, 0.6, 0.07), V(s * 0.56, 0.14, 0.13), 0.14)
    }
  }
  flush()
  const crown = node(body, 0, 1.55, -0.03),
    reward = batch(crown)
  reward.shape(rod, gold, 0, 0, 0, 0.24, 0.1, 0.24)
  for (let i = 0; i < 7; i++)
    reward.shape(
      cone,
      gold,
      0.19 * Math.cos((TAU * i) / 7),
      0.13,
      0.19 * Math.sin((TAU * i) / 7),
      0.082,
      0.24,
      0.082,
      true,
    )
  reward.flush()
  const wings = []
  const silk = mat(new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, flatShading: true }))
  for (const s of [-1, 1]) {
    const wing = node(body, s * 0.3, 0.16, -0.44)
    wings.push(wing)
    const arm = batch(wing),
      joint = V(s * 1.88, 0.73, -0.52)
    const ribs = [
      [4.58, 0.12, 0.28],
      [3.91, -0.08, 1.22],
      [3.09, -0.19, 1.92],
      [2.03, -0.17, 2.15],
      [0.92, -0.09, 2.08],
      [0, 0, 1.49],
    ].map(([x, y, z]) => V(x * s, y, z))
    const vertices = [],
      colors = []
    const tri = (a, b, c, col) => {
      vertices.push(...a, ...b, ...c)
      colors.push(...new T.Color(deep), ...new T.Color(col), ...new T.Color(col))
    }
    tri(joint, V(), ribs.at(-1), jade)
    arm.line(jade, V(), joint, 0.14)
    arm.line(gold, joint, V(s * 2.14, 1.07, -0.92), 0.11, true)
    ribs.forEach((r, i) => {
      arm.line(i === 0 ? gold : jade, joint, r, i === 0 ? 0.09 : 0.048, true)
      if (!i) return
      const last = ribs[i - 1],
        m = r.clone().lerp(last, 0.5).lerp(joint, 0.135)
      m.y += 0.07
      tri(joint, last, m, wild ? 0xffab4e : 0x17bdba)
      tri(joint, m, r, wild ? 0xff5341 : 0x0a92a6)
      arm.line(gold, last, m, 0.026)
      arm.line(gold, m, r, 0.026)
    })
    const geometry = geom(new T.BufferGeometry())
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    wing.add(new T.Mesh(geometry, silk))
    arm.flush()
  }
  const tails = []
  let parent = body
  for (let i = 0; i < 6; i++) {
    const tail = node(parent, 0, i ? -0.066 : -0.07, i ? 0.38 : 1)
    const b = batch(tail),
      r = 0.325 - i * 0.043
    b.shape(ball, i % 2 ? jade : scale, 0, 0, 0.19, r, r, 0.385)
    b.shape(cone, gold, 0, r, 0.21, r * 0.43, r, r * 0.43, false, [0.6, 0, 0])
    if (i === 5) b.shape(gem, aqua, 0, 0, 0.72, 0.31, 0.108, 0.54)
    b.flush()
    tails.push(tail)
    parent = tail
  }
  return {
    body,
    crown,
    animate(t) {
      wings[0].rotation.z = -0.41 * Math.sin(t * 3.45) - 0.04
      wings[1].rotation.z = -wings[0].rotation.z
      tails.forEach((o, i) => (o.rotation.y = 0.115 * Math.sin(t * 2 - i * 0.63)))
    },
  }
}
function skyWorld(scene, k, hd) {
  const { node, batch, ball, stone, cone, gem, rod, ring, box, mat, geom } = k
  const scenery = batch(scene)
  const { shape: f, flush } = scenery
  const tower = buildCitadels(k, scenery)
  const updateStreams = hd ? null : waterfalls(scene, k, sites)
  const eye = V()
  const dome = new T.Mesh(
    geom(new T.SphereGeometry(260, 40, 30)),
    mat(
      new T.ShaderMaterial({
        uniforms: { eye: { value: eye }, weather: { value: V() } },
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader:
          'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: skyFragment,
      }),
    ),
  )
  if (!hd) scene.add(dome)
  let seed = 1979
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const clouds = node(scene)
  const mist = batch(clouds)
  for (let i = 0; i < (hd ? 0 : 75); i++) {
    const a = rand() * TAU,
      r = rand() * 85 + 75,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r - 20,
      y = rand() * 12 - 6
    for (let j = 0; j < 7; j++) {
      const w = 3 + rand() * 7
      mist.shape(ball, 0xffdfd6, x + j * 3, y + rand() * 2, z + rand() * 3, w, w * 0.63, w)
    }
  }
  mist.flush()
  const shade = new T.Color()
  function island(x, y, z, r, index) {
    f(cone, 0x726388, x, y - r * 0.82, z, r, r * 1.68, r, false, [Math.PI, 0, 0])
    f(rod, 0x65ad7d, x, y, z, r, 0.7, r)
    for (let i = 0; i < 18; i++) {
      const a = (i * TAU) / 18,
        u = x + Math.cos(a) * r * 0.82,
        w = z + Math.sin(a) * r * 0.82
      f(
        stone,
        i % 2 ? 0x837292 : 0x967e8e,
        u,
        y - r * 0.31,
        w,
        r * 0.23,
        r * (0.31 + rand() * 0.06),
        r * 0.23,
      )
      f(stone, 0x83c777, u, y - 0.1, w, r * 0.25, 0.94, r * 0.25)
      if (i % 2 && (index === 3 || Math.sin(a) < 0.5)) {
        const h = r * (0.15 + rand() * 0.39)
        f(rod, 0x8e5c4c, u, y + h * 0.4, w, 0.16, h, 0.16)
        const color = [0xfa8898, 0x19b7a4, 0xa278df, 0x64aa93][index]
        for (let j = 0; j < 3; j++) {
          const width = r * (0.16 - 0.029 * j)
          shade.set(color).lerp(new T.Color(0xffecd7), j * 0.17)
          if (index === 0 || index === 2) {
            for (let n = 0; n < 5; n++) {
              const az = (n * TAU) / 5 + j
              f(
                stone,
                shade,
                u + Math.cos(az) * width * 0.69,
                y + h * (0.74 + j * 0.24) + Math.sin(az * 3) * 0.26,
                w + Math.sin(az) * width * 0.69,
                width * 0.67,
                width * 0.61,
                width * 0.67,
              )
            }
          }
          f(
            index === 1 ? cone : stone,
            shade,
            u,
            y + h * (0.71 + j * 0.24),
            w,
            width,
            index === 1 ? h * 0.71 : width * 0.85,
            width,
          )
        }
      }
      if (i % 3 === 0) f(gem, aqua, u, y - r * 0.66, w, 0.52, r * 0.26, 0.5, true)
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    island(Math.sin(a) * 92, rand() * 17 - 2, Math.cos(a) * (i === 0 ? 117 : 86) - 18, 4 + rand() * 5, 3)
  }
  const glowPlane = geom(new T.PlaneGeometry(8, 8))
  const glows = []
  const moving = [],
    totems = []
  sites.forEach(({ xyz, color }, i) => {
    const [x, y, z] = xyz
    if (i === 3) {
      f(ball, navy, x, y - 4.9, z - 3, 11, 2, 10)
      f(ball, 0x8e87ca, x, y - 3.8, z - 3, 7, 2.4, 6.5)
      f(ring, aqua, x, y - 5, z - 3, 11, 11, 11, true, [Math.PI / 2, 0, 0])
      for (let j = 0; j < 18; j++) {
        const a = (TAU * j) / 18
        f(ball, gold, x + 10 * Math.cos(a), y - 4.1, z - 3 + 9.1 * Math.sin(a), 0.29, 0.29, 0.29, true)
      }
      return
    }
    if (!hd) island(x, y - 5, z, 9, i)
    const roofColor = [0xb74762, 0x107879, 0x6344aa][i]
    for (const side of [-1, 1]) {
      if (hd) f(rod, navy, x + side * 4.25, y - 5.67, z - 5.9, 1.22, 2.1, 1.22)
      tower(x + side * 4.25, y - 4.7, z - 5.9, 1.07, side === 1 ? 7 : 5, roofColor)
    }
    for (let j = 0; j < 32; j++) {
      const a = (TAU * j) / 32
      const u = Math.cos(a),
        v = Math.sin(a)
      f(
        gem,
        j % 4 ? gold : color,
        x + u * 3.5,
        y - 3.89,
        z + v * 3.5,
        0.1,
        0.055,
        j % 4 ? 0.24 : 0.57,
        true,
        [0, -a, 0],
      )
      if (!hd && j % 2) {
        const height = 0.45 + 0.35 * Math.sin(j * 7)
        f(stone, 0x218779, x + u * 7.6, y - 4.44, z + v * 7.6, 1.12, height, 0.88)
        for (let n = 0; n < 4; n++) {
          f(
            stone,
            n % 2 ? ivory : color,
            x + u * 7.6 + 0.36 * Math.cos(n * 2),
            y - 4.46 + height,
            z + v * 7.6 + 0.44 * Math.sin(n * 2),
            0.115,
          )
        }
      }
    }
    for (const radius of [1.5, 3.15, 4.47]) {
      f(ring, gold, x, y - (radius > 4 ? 4.28 : 3.93), z, radius, radius, radius, true, [Math.PI / 2, 0, 0])
    }
    f(rod, ivory, x, y - 4.45, z, 4.6, 0.48, 4.6)
    f(rod, 0x464b7e, x, y - 4.1, z, 3.85, 0.37, 3.85)
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6,
        h = 3.5 + Math.cos(a) * 1.4,
        u = x + 4.2 * Math.cos(a),
        v = z + 4.2 * Math.sin(a)
      f(rod, ivory, u, y - 4 + h * 0.5, v, 0.39, h, 0.39)
      f(rod, gold, u, y - 4 + h, v, 0.53, 0.34, 0.53)
      f(gem, color, u, y - 3 + h, v, 0.46, 0.91, 0.46, true)
    }
    const rotor = node(scene, x, y, z),
      b = batch(rotor)
    b.shape(gem, color, 0, 0, 0, 0.93, 1.69, 0.93, true)
    for (let j = 0; j < 2; j++)
      b.shape(ring, j ? gold : ivory, 0, 0, 0, 2.48 + j * 0.37, 2.48 + j * 0.37, 2.48 + j * 0.37, true, [
        j * 0.58,
        0,
        j * 0.5,
      ])
    for (let j = 0; j < 8; j++)
      b.shape(
        gem,
        gold,
        2.87 * Math.sin((TAU * j) / 8),
        2.87 * Math.cos((TAU * j) / 8),
        0,
        0.24,
        0.24,
        0.24,
        true,
      )
    b.flush()
    totems.push(rotor)
    const glow = new T.Mesh(
      glowPlane,
      mat(
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          uniforms: { tint: { value: new T.Color(color) } },
          vertexShader: `varying vec2 v;
        void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
          fragmentShader: `varying vec2 v;
        uniform vec3 tint;
        void main(){
          float r=length(v);
          float flare=exp(-80.*abs(v.y)-9.*abs(v.x));
          gl_FragColor=vec4(tint,.58*exp(-24.*r*r)+flare);
          #include <colorspace_fragment>
        }`,
        }),
      ),
    )
    glow.position.set(x, y, z)
    scene.add(glow)
    glows.push(glow)
  })
  function visitor(x, y, z, s) {
    const alien = node(scene, x, y, z),
      b = batch(alien)
    alien.scale.setScalar(s)
    b.shape(ball, 0xc287ff, 0, 0, 0, 1.22, 0.97, 1.01)
    b.shape(ball, navy, 0, -0.075, 0.52, 1.06, 0.68, 0.66)
    for (const side of [-1, 1]) {
      b.shape(ball, aqua, 0.42 * side, -0.02, 1.12, 0.115, 0.212, 0.075, true)
      b.line(gold, V(side * 0.41, 0.6, 0), V(side * 0.95, 1.37, 0), 0.034)
      b.shape(ball, gold, side * 0.95, 1.37, 0, 0.15, 0.15, 0.15, true)
      b.shape(gem, 0xfbb4ff, side * 1.35, 0, 0, 0.65, 0.42, 0.29)
    }
    b.shape(ring, aqua, 0, -0.52, 0, 1.4, 1.4, 1.4, true, [Math.PI / 2, 0, 0])
    for (let j = 0; j < 6; j++) {
      const u = Math.cos((TAU * j) / 6),
        w = Math.sin((TAU * j) / 6)
      b.line(0xd5adf7, V(u * 0.64, -0.45, w * 0.64), V(u * 1.07, -1.77, w * 1.07), 0.125, true)
      b.shape(ball, aqua, u * 1.07, -1.77, w * 1.07, 0.102, 0.102, 0.102, true)
    }
    b.flush()
    moving.push({ alien, x, y, z })
  }
  visitor(...sites[3].xyz, 1.8)
  visitor(-6, 21, 38, 0.55)
  visitor(8, 20, 17, 0.76)
  visitor(-24, 23, -15, 0.85)
  visitor(30, 19, -13, 0.8)
  flush()
  const dust = geom(new T.BufferGeometry())
  const points = Array.from({ length: 1400 }, () => [
    rand() * 164 - 82,
    rand() * 45,
    rand() * 160 - 96,
  ]).flat()
  dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const dustCloud = new T.Points(dust, mat(new T.PointsMaterial({ color: 0xfff8c1, size: 0.103 })))
  scene.add(dustCloud)
  return (time, camera, state, w) => {
    dome.material.uniforms.weather.value.set(w.night, w.noon, w.rain)
    updateStreams?.(time)
    eye.copy(camera.position)
    eye.x += time * 0.38
    dome.position.copy(camera.position)
    clouds.position.x = 4 * Math.sin(time * 0.052)
    dustCloud.position.y = Math.sin(time * 0.32) * 1.3
    moving.forEach(({ alien, x, y, z }, i) => {
      alien.position.set(
        x + Math.sin(time * 0.62 + i),
        y + 0.52 * Math.sin(time * 1.7 + i),
        z + (i ? 1.86 : 0) * Math.sin(time + i),
      )
      alien.rotation.y = Math.atan2(
        camera.position.x - alien.position.x,
        camera.position.z - alien.position.z,
      )
      alien.rotation.z = 0.1 * Math.sin(time * 1.65 + i)
    })
    totems.forEach((o, i) => {
      glows[i].quaternion.copy(camera.quaternion)
      glows[i].scale.setScalar(1 + 0.12 * Math.sin(time * 2.6 + i))
      o.rotation.y = time * 0.58
      o.rotation.z = time * 0.31
      o.scale.setScalar(state.beacons.includes(sites[i].id) ? 0.5 : 1 + 0.054 * Math.sin(time * 2.6))
    })
  }
}

// Keep the descent latch separate from movement so pausing, releasing X or
// crossing above an island always cancels an uncommitted return.
export function skyPassage(entering, reduced = false) {
  let phase = entering ? 'rise' : 'free',
    elapsed = 0,
    hold = 0
  return {
    get phase() {
      return phase
    },
    advance(dt, downAtClouds = false) {
      if (phase === 'free') {
        hold = downAtClouds ? Math.min(1.4, hold + dt) : 0
        if (hold >= 1.4) {
          phase = 'dive'
          elapsed = 0
          hold = 0
        }
      }
      if (phase === 'rise' || phase === 'dive') {
        const duration = reduced ? 0.27 : phase === 'rise' ? 1.9 : 1.1
        elapsed += dt
        const progress = Math.min(1, elapsed / duration)
        if (progress >= 1) phase = phase === 'rise' ? 'free' : 'arrived'
        return {
          hold: 0,
          depth: phase === 'rise' ? (1 - progress) ** 2 : phase === 'free' ? 0 : progress ** 2,
        }
      }
      return { hold: hold / 1.4, depth: phase === 'arrived' ? 1 : 0 }
    },
  }
}
function cloudBank(scene, k) {
  const group = k.node(scene)
  const mist = k.batch(group)
  for (let i = 0; i < 68; i++) {
    const a = i * 2.39996,
      r = 14 + ((i * 11) % 17)
    const w = 2 + (i % 5) * 0.61
    mist.shape(
      k.ball,
      i % 3 ? 0xfff5ef : 0xe9efff,
      Math.cos(a) * r,
      0.35 * (i % 11),
      Math.sin(a) * r,
      w,
      w * 0.59,
      w,
    )
  }
  mist.flush()
  return group
}

// Each star ring remembers its own cooldown even across visits to the archipelago.
const ringSpots = [
  [0, 19, 29],
  [1, 19, 16],
  [-17, 21, -5],
  [-28, 23, -16],
  [-6, 23, -26],
  [20, 19, -27],
  [24, 21, -41],
  [12, 24, -53],
  [0, 27, -35],
  [-42, 16, 18],
  [32, 33, 30],
  [54, 21, -6],
  [-32, 33, -48],
  [-19, 12, 43],
]
const cooldown = 45000
export function skySalvage(state, index, now) {
  if (!ringSpots[index]) return false
  const log = (state.rings ??= {})
  if (log[index] > now && log[index] <= now + cooldown) return false
  log[index] = now + cooldown
  return true
}
function starRings(scene, k, state) {
  state.rings =
    state.rings && typeof state.rings === 'object' && !Array.isArray(state.rings) ? state.rings : {}
  const groups = ringSpots.map(([x, y, z]) => {
    const group = k.node(scene, x, y, z)
    const b = k.batch(group)
    b.shape(k.ring, 0xffca49, 0, 0, 0, 2.64, 2.64, 2.64, true)
    b.shape(k.ring, 0xfff4bd, 0, 0, 0, 2.43, 2.43, 1.08, true)
    b.shape(k.gem, 0xffae28, 0, 0, 0, 0.37, 0.99, 0.37, true)
    b.shape(k.gem, 0xffe86b, 0, 0, 0, 0.94, 0.26, 0.26, true)
    for (let j = 0; j < 8; j++) {
      const angle = (j * TAU) / 8
      b.shape(k.gem, 0xfff3be, 2.96 * Math.cos(angle), 2.96 * Math.sin(angle), 0, 0.12, 0.16, 0.12, true)
    }
    b.flush()
    return group
  })
  return (t, pos, camera, enabled, collect) => {
    const now = Date.now()
    const near = camera.position.distanceTo(pos) - 1.5
    for (const [i, g] of groups.entries()) {
      const distance = pos.distanceTo(g.position)
      g.visible =
        distance < 55 &&
        camera.position.distanceTo(g.position) > near &&
        !(state.rings[i] > now && state.rings[i] <= now + cooldown)
      if (!g.visible) continue
      g.scale.setScalar(1 - T.MathUtils.smoothstep(distance, 39, 55))
      g.position.y = ringSpots[i][1] + 0.24 * Math.sin(t * 2 + i)
      g.quaternion.copy(camera.quaternion)
      g.rotateZ(0.2 * Math.sin(t * 2.45 + i))
      if (enabled && distance < 2.9 && skySalvage(state, i, now)) {
        g.visible = false
        collect()
      }
    }
  }
}
export function startSkies({ root, exit, state, save, passage = false, equipment = {}, earn = () => {} }) {
  const crossing = skyPassage(passage, window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const level = clamp(Number(equipment.sky) || 0, 0, 3)
  const boost = 1 + level * 0.15
  const quest = skyQuest(state)
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.1, 380)
  scene.fog = new T.FogExp2(0xf2ced6, 0.0066)
  scene.add(new T.HemisphereLight(0xffefff, 0x908edd, 1.64))
  const sun = new T.DirectionalLight(0xffdeb0, 2.48)
  sun.position.set(-11, 9, 4)
  scene.add(sun)
  const atmosphere = createAtmosphere(renderer, scene, camera, sites)
  if (atmosphere) {
    sun.position.set(-0.35, 0.08, -0.94)
    sun.intensity = 9
    scene.add(new T.HemisphereLight(0xffe6cf, 0x96a9eb, 2.85))
    scene.fog.color.set(0xc1937b)
  }
  const kit = createKit(!!atmosphere),
    world = skyWorld(scene, kit, !!atmosphere),
    dragon = wyvern(scene, kit)
  const animatePalace = palace(scene, kit),
    animateLife = creatures(scene, kit),
    skyWeather = weather(scene, kit, sun, !!atmosphere)
  const clouds = cloudBank(scene, kit)
  const rings = starRings(scene, kit, state)
  const ember = wyvern(scene, kit, true)
  ember.crown.visible = false
  ember.body.scale.setScalar(1.35)
  const ui = document.createElement('div')
  ui.className = 'sky-voyage'
  ui.innerHTML = `
 <div class="sky-caption"><small>天空之城　/　驭龙</small><b></b><div class="sky-seals"></div></div>
 <button class="sky-exit">返回群岛　×</button>
 <div class="sky-travel"><button class="sky-palace">G　凌霄宫</button><button class="sky-land" hidden>F　降落</button></div>
 <button class="sky-orbit" hidden>C　环绕</button>
 <button class="sky-mount" title="切换御剑与驭龙（J）">御剑飞行</button>
 <button class="sky-view" aria-pressed="false">第一视角</button>
 <div class="sky-loot" aria-live="polite" hidden></div>
 <div class="sky-descent" hidden><span>继续下降返回群岛 · 松开取消</span><i></i></div>
 <div class="sky-sight"></div>
 <div class="sky-note" role="status"></div>
 <div class="sky-transmit" hidden>
 <b>星灵的回声</b><p></p>
 <div><button data-signal="0">☀ 日　1</button><button data-signal="1">☾ 月　2</button><button data-signal="2">✧ 星　3</button></div>
 <button class="sky-repeat">再听一次</button><button class="sky-close">离开</button>
 </div>
 <div class="sky-controls">
 <button class="sky-nav"></button>
 <span>W S 进退　 A D 转向　 空格上升　 X 下降穿云返航　 Shift 加速　 V 视角　 J 换乘</span>
 </div>
 <div class="sky-pad"><button data-key="KeyW">↑</button><button data-key="KeyA">↶</button><button data-key="KeyS">↓</button><button data-key="KeyD">↷</button></div>
 <div class="sky-rise"><button data-key="Space">升</button><button data-key="KeyX">降</button></div>`
  root.append(ui)
  ui.prepend(renderer.domElement)
  const $ = (s) => ui.querySelector(s)
  const questPanel = $('.sky-transmit'),
    instruction = $('.sky-transmit p'),
    nav = $('.sky-nav'),
    marker = $('.sky-sight')
  const signalBtns = Array.from(ui.querySelectorAll('[data-signal]'))
  const clean = new AbortController(),
    held = new Set()
  const on = (o, event, handler) => o.addEventListener(event, handler, { signal: clean.signal })
  const pos = V(0, 19, 50),
    target = V(),
    projection = V(),
    look = V()
  let auto = false,
    heading = 0,
    t = 0,
    until = 0,
    animation,
    prev = 0,
    preview = -1,
    cue = -1,
    ac
  function tone(i) {
    if (!window.AudioContext) return
    try {
      ac ??= new AudioContext()
      if (ac.state === 'suspended') ac.resume()
      const wave = ac.createOscillator(),
        env = ac.createGain(),
        now = ac.currentTime
      wave.frequency.value = [392, 523.25, 659.25, 784, 196][i]
      env.gain.setValueAtTime(0.0001, now)
      env.gain.exponentialRampToValueAtTime(0.085, now + 0.019)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.42)
      wave.connect(env).connect(ac.destination)
      wave.start(now)
      wave.stop(now + 0.44)
    } catch {}
  }
  function announce(text) {
    $('.sky-note').textContent = text
    until = t + 3.2
  }
  const loot = $('.sky-loot'),
    desc = $('.sky-descent'),
    bar = desc.querySelector('i')
  let showLootUntil = 0
  function reward(n) {
    earn('sky', n)
    loot.textContent = '✦ 星砂 +' + n
    showLootUntil = t + 2.1
  }
  if (level) $('.sky-caption small').textContent = '飞龙装备 ' + level + ' 级 · 航速 +' + level * 15 + '%'
  function refresh() {
    const site = quest.goal()
    if (site) target.set(...site.xyz)
    $('.sky-caption b').textContent = site ? (site.code ? '唤醒' : '拜访') + site.name : '星冠骑士 · 自由飞行'
    $('.sky-seals').textContent =
      sites
        .slice(0, 3)
        .map((s) => (state.beacons.includes(s.id) ? '◆' : '◇'))
        .join(' ') +
      '　' +
      state.beacons.length +
      ' / 3'
    dragon.crown.visible = state.crown
    marker.hidden = nav.hidden = !site
    nav.textContent = 'R　自动领航'
  }
  refresh()
  function close() {
    questPanel.hidden = true
    preview = -1
    quest.reset()
    held.clear()
  }
  function repeat() {
    quest.reset()
    preview = t
    cue = -1
    instruction.textContent = '记住亮起的符号，稍后按顺序回应'
    signalBtns.forEach((b) => {
      b.disabled = true
      b.classList.remove('active')
    })
  }
  function play(i) {
    if (questPanel.hidden || preview >= 0) return
    const site = quest.goal(),
      result = quest.play(i)
    tone(result === 'miss' ? 4 : i)
    if (result === 'miss') {
      repeat()
      instruction.textContent = '音序不符，再听一次'
    } else if (result === 'lit') {
      close()
      refresh()
      reward(4)
      save()
      announce(
        site.name +
          ' 已点亮　·　' +
          (state.beacons.length === 3 ? '前往星舟领取星冠' : '下一站 ' + quest.goal().name),
      )
    } else
      instruction.textContent =
        '已回应　' +
        site.code
          .slice(0, quest.count())
          .map((n) => tones[n])
          .join(' · ') +
        '　' +
        quest.count() +
        '/' +
        site.code.length
  }
  function approach() {
    if (journey) return
    if (walking && inHall()) {
      skipTime = 100
      tone(3)
      announce('星仪转动 · 昼夜流转')
      return
    }
    if (walking && pos.distanceTo(target) > 10.5) return
    const site = quest.goal()
    if (!site || !questPanel.hidden || crossing.phase !== 'free') return
    if (pos.distanceTo(target) > 10.5) {
      auto = !auto
      return
    }
    auto = false
    held.clear()
    if (site.code) {
      questPanel.hidden = false
      repeat()
      tone(3)
    } else {
      quest.play()
      refresh()
      reward(6)
      save()
      tone(3)
      announce('使者赠予星冠，已佩戴在骑士的帽檐上')
    }
  }
  on($('.sky-exit'), 'click', () => exit())
  on($('.sky-repeat'), 'click', repeat)
  on($('.sky-close'), 'click', close)
  on(nav, 'click', approach)
  signalBtns.forEach((b, i) => on(b, 'click', () => play(i)))
  for (const b of ui.querySelectorAll('[data-key]')) {
    on(b, 'pointerdown', (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      journey = null
      held.add(b.dataset.key)
      auto = false
    })
    on(b, 'lostpointercapture', () => held.delete(b.dataset.key))
  }
  const keys = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'Space',
    'KeyX',
    'ShiftLeft',
    'ShiftRight',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
  ]
  const viewButton = $('.sky-view')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let firstPerson = false
  const mountButton = $('.sky-mount')
  const dragonLabel = $('.sky-caption small').textContent
  let walking = false,
    journey = null,
    skipTime = 0,
    velocity = 0,
    dive = 0,
    footCamera = 0,
    lifting = false,
    cameraBank = 0
  const orbitButton = $('.sky-orbit')
  let orbitStart = null
  const orbitEye = V()
  function orbit() {
    if (orbitButton.hidden || !questPanel.hidden) return
    orbitStart = orbitStart === null ? t : null
  }
  on(orbitButton, 'click', orbit)
  const palaceButton = $('.sky-palace'),
    landButton = $('.sky-land'),
    help = $('.sky-controls span')
  const flyingHelp = help.textContent
  const inHall = () => Math.hypot(pos.x - court.x, pos.z - court.z) < 3.8
  function walk(value) {
    walking = value
    held.clear()
    auto = false
    velocity = dive = bank = pitch = 0
    mountButton.hidden = value
    palaceButton.hidden = value
    $('.sky-rise').hidden = value
    ui.classList.toggle('sky-walking', value)
    help.textContent = value ? 'W S 行走　 A D 转身　 V 视角　 F 起飞' : flyingHelp
    $('.sky-caption small').textContent = value ? '天空之城　/　步行' : '天空之城　/　御剑'
    lifting = !value
    const atPalace = Math.hypot(pos.x - court.x, pos.z - court.z) < 16
    if (value) {
      $('.sky-caption b').textContent = atPalace ? '凌霄宫' : '灯塔露台'
    } else refresh()
    announce(
      value ? (atPalace ? '凌霄宫 · 沿石阶走向星仪，按 E 流转昼夜' : '已落地 · 按 F 御剑起飞') : '御剑起飞',
    )
  }
  async function travel(toPalace) {
    if (crossing.phase !== 'free' || !questPanel.hidden || mountButton.disabled) return
    if (journey) {
      journey = null
      return
    }
    if (walking) {
      if (covered(pos.x, pos.z)) {
        const end = V(pos.x, court.y, court.z + (pos.z >= court.z ? 8 : -8))
        journey = { start: pos.clone(), end, elapsed: 0, duration: pos.distanceTo(end) / 5, launch: true }
        heading = pos.z >= court.z ? Math.PI : 0
        held.clear()
        announce('走出殿门 · 御剑起飞')
      } else walk(false)
      return
    }
    if (!toPalace && covered(pos.x, pos.z)) toPalace = true
    if (!toPalace && ground(pos.x, pos.z, sites) === null) {
      announce('在凌霄宫广场或灯塔圆台上方降落')
      return
    }
    if (!ridingSword) await toggleMount()
    if (!ridingSword || clean.signal.aborted || crossing.phase !== 'free' || !questPanel.hidden) return
    const y = ground(pos.x, pos.z, sites)
    if (!toPalace && y === null) return
    held.clear()
    auto = false
    lifting = false
    const end = toPalace ? V(dock.x, dock.y, dock.z) : V(pos.x, y, pos.z)
    const duration = clamp(pos.distanceTo(end) / 14, 1, 8)
    journey = { start: pos.clone(), end, elapsed: 0, duration, toPalace, heading }
    announce(toPalace ? '前往凌霄宫 · 按方向键取消' : '收剑降落')
  }
  on(palaceButton, 'click', () => travel(true))
  on(landButton, 'click', () => travel(false))
  let sword = null,
    ridingSword = false,
    blend = 0
  function syncMount() {
    dragon.body.visible = !firstPerson && !ridingSword
    if (sword) sword.body.visible = !firstPerson && ridingSword
  }
  async function toggleMount() {
    if (walking || journey || mountButton.disabled || crossing.phase !== 'free' || !questPanel.hidden) return
    if (!sword) {
      mountButton.disabled = true
      mountButton.textContent = '召剑中…'
      try {
        const { summonSword } = await import('./sky-sword.js')
        sword = await summonSword(clean.signal)
        if (clean.signal.aborted) {
          sword.dispose()
          return
        }
        scene.add(sword.body)
        sword.body.visible = false
      } catch (e) {
        if (!clean.signal.aborted) {
          console.error(e)
          announce('飞剑未能召回，仍可骑龙 · 点击重试')
          mountButton.textContent = '御剑飞行'
        }
        return
      } finally {
        mountButton.disabled = false
      }
    }
    if (crossing.phase !== 'free' || !questPanel.hidden) {
      mountButton.textContent = '御剑飞行'
      return
    }
    ridingSword = !ridingSword
    mountButton.textContent = ridingSword ? '召回飞龙' : '御剑飞行'
    $('.sky-caption small').textContent = ridingSword ? '天空之城　/　御剑' : dragonLabel
    syncMount()
    tone(ridingSword ? 2 : 0)
    announce(ridingSword ? '御剑乘风 · 转向更灵巧，冲刺更快' : '飞龙归来 · 继续探索云海')
  }
  on(mountButton, 'click', toggleMount)
  let drag = null,
    pitch = 0
  const canvas = renderer.domElement
  on(canvas, 'pointerdown', (e) => {
    if (journey || !firstPerson || !questPanel.hidden || crossing.phase !== 'free') return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    auto = false
  })
  on(canvas, 'pointermove', (e) => {
    if (drag?.id !== e.pointerId || !firstPerson || !questPanel.hidden) return
    heading += (e.clientX - drag.x) * 0.004
    pitch = clamp(pitch - (e.clientY - drag.y) * 0.004, -1.18, 1.18)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  on(canvas, 'lostpointercapture', () => {
    drag = null
  })
  function toggleView() {
    if (!questPanel.hidden || crossing.phase !== 'free') return
    pitch = 0
    firstPerson = !firstPerson
    viewButton.setAttribute('aria-pressed', String(firstPerson))
    viewButton.textContent = firstPerson ? '跟随视角' : '第一视角'
    ui.classList.toggle('sky-immersive', firstPerson)
    if (firstPerson) announce('拖动画面环顾四周 · 自动领航时回正')
    syncMount()
  }
  on(viewButton, 'click', toggleView)
  const startWind = () => {
    if (!atmosphere || ac?.state === 'running') return
    try {
      ac ??= new AudioContext()
      ac.resume().catch(() => {})
      atmosphere.sound(ac)
    } catch {}
  }
  on(ui, 'pointerdown', startWind)
  on(window, 'keydown', (e) => {
    startWind()
    const c = e.code
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (keys.includes(c)) {
      e.preventDefault()
      if (questPanel.hidden && crossing.phase === 'free' && !e.repeat) {
        journey = null
        held.add(c)
        auto = false
      }
    } else if (!e.repeat) {
      if (c === 'KeyV') toggleView()
      if (c === 'KeyC') orbit()
      if (c === 'KeyG' && !walking) travel(true)
      if (c === 'KeyF') travel(false)
      if (c === 'KeyJ') toggleMount()
      if (c === 'KeyR' || c === 'KeyE') approach()
      if (/^Digit[1-3]$/.test(c)) play(Number(c.at(-1)) - 1)
    }
  })
  on(window, 'keyup', (e) => held.delete(e.code))
  on(window, 'blur', () => held.clear())
  const resize = () => {
    const w = ui.clientWidth || innerWidth,
      h = ui.clientHeight || innerHeight
    if (atmosphere) atmosphere.resize(w, h)
    else {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
      renderer.setSize(w, h, false)
    }
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  on(window, 'resize', resize)
  resize()
  const down = (a, b) => Number(held.has(a) || held.has(b))
  let bank = 0
  let currentPhase
  function displayPhase() {
    if (currentPhase === crossing.phase) return
    currentPhase = crossing.phase
    ui.classList.toggle('sky-crossing', currentPhase !== 'free')
    if (currentPhase === 'free') announce('穿过金色星环收集星砂 · 长按下降穿云返航')
  }
  function frame(now) {
    const dt = prev ? clamp((now - prev) * 0.001, 0, 0.1) : 0
    prev = now
    t += dt
    const goal = quest.goal()
    let yaw = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
      throttle = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')
    let vy = down('Space') - down('KeyX'),
      speed = down('ShiftLeft', 'ShiftRight') ? 23 : 12
    if (auto && goal) {
      const dx = target.x - pos.x,
        dz = target.z - pos.z
      const delta = Math.atan2(dx, -dz) - heading
      const diff = Math.atan2(Math.sin(delta), Math.cos(delta))
      yaw = clamp(diff * 3, -1, 1)
      vy = clamp((target.y - pos.y) * 0.65, -1, 1)
      speed = 19
      throttle = Math.abs(diff) < 0.43 && Math.hypot(dx, dz) > 8 ? 1 : 0
      if (pos.distanceTo(target) < 9.7 && Math.abs(diff) < 0.21) {
        auto = false
        throttle = vy = 0
        announce('已抵达 ' + goal.name + '，按 E 互动')
      }
    }
    const atFloor = !walking && !journey && pos.y <= 9.01 && questPanel.hidden && !auto && vy < 0
    const { depth, hold } = crossing.advance(dt, atFloor)
    displayPhase()
    desc.hidden = hold === 0
    if (hold) bar.style.transform = 'scaleX(' + hold + ')'
    if (journey) {
      const j = journey
      j.elapsed += dt
      const u = T.MathUtils.smoothstep(j.elapsed, 0, j.duration)
      pos.lerpVectors(j.start, j.end, u)
      if (j.launch) {
        pos.y = ground(pos.x, pos.z, sites) ?? pos.y
      }
      if (j.toPalace) {
        // Approach along the open southern terrace even when coming from behind the hall.
        const outside = j.start.z < 2
        if (outside) {
          const reach = T.MathUtils.smoothstep(u, 0, 0.84)
          pos.lerpVectors(j.start, j.end, reach)
        }
        pos.y += Math.sin(Math.PI * u) * (outside ? 37 : Math.min(26, j.duration * 3))
        const turn = Math.atan2(j.end.x - j.start.x, j.start.z - j.end.z)
        const angle = turn + Math.atan2(Math.sin(j.heading - turn), Math.cos(j.heading - turn))
        heading =
          T.MathUtils.lerp(angle, turn, T.MathUtils.smoothstep(u, 0, 0.27)) *
          (1 - T.MathUtils.smoothstep(u, 0.64, 1))
      }
      throttle = Math.sin(u * Math.PI)
      vy = -u * 0.4
      if (u === 1) {
        journey = null
        walk(!j.launch)
        vy = throttle = 0
      }
    } else if (walking) {
      vy = 0
      speed = 4.2
      heading += yaw * dt * 2.3
      const x = pos.x + Math.sin(heading) * throttle * dt * speed,
        z = pos.z - Math.cos(heading) * throttle * dt * speed
      const y = ground(x, z, sites)
      if (y !== null && Math.abs(pos.y - y) < 0.47) pos.set(x, y, z)
      else throttle = 0
    } else if (crossing.phase === 'rise') {
      pos.y = 19 - 21 * depth
      pos.z = 50 + 14 * depth
      vy = 0.9 * Math.sqrt(depth)
    } else if (crossing.phase === 'dive' || crossing.phase === 'arrived') {
      pos.y = 9 - 13 * depth
      vy = -1.65
      yaw = 0
    } else if (questPanel.hidden) {
      if (ridingSword && !auto && speed === 23) speed = 30
      speed *= boost
      if (ridingSword && !auto) {
        velocity = T.MathUtils.damp(velocity, throttle * speed, throttle ? 6 : 9, dt)
        if (Math.abs(velocity) < 0.025) velocity = 0
        speed = Math.abs(velocity)
        throttle = Math.sign(velocity)
      } else velocity = 0
      heading += dt * yaw * (ridingSword && !auto ? 2.45 : 1.86)
      pos.x = clamp(pos.x + Math.sin(heading) * dt * throttle * speed, -78, 78)
      pos.z = clamp(pos.z - Math.cos(heading) * dt * throttle * speed, -88, 65)
      // Clear the five-tier hall and its four flanking towers.
      const dx = Math.abs(pos.x - court.x),
        dz = pos.z - court.z
      const clearance = Math.max(
        17,
        42 - 4 * Math.max(0, Math.max(dx, Math.abs(dz)) - 5),
        32 - 3 * Math.max(0, Math.hypot(dx - 10, dz + 6) - 3),
        25 - 3 * Math.max(0, Math.hypot(dx - 10, dz - 5) - 3),
      )
      const floor = sites.reduce(
        (y, s) =>
          Math.max(
            y,
            s.xyz[1] - 1.8 - Math.max(0, Math.hypot(s.xyz[0] - pos.x, s.xyz[2] - pos.z) - 11) * 0.65,
          ),
        Math.max(9, clearance - Math.max(0, Math.hypot(pos.x - court.x, pos.z - court.z) - 16)),
      )
      if (lifting) {
        pos.y = Math.min(floor, pos.y + dt * Math.max(6, (floor - pos.y) * 3))
        lifting = pos.y < floor
      } else pos.y = clamp(pos.y + vy * dt * 9 * boost, floor, 49)
      if (vy < 0 && !auto && floor > 9.01 && pos.y <= floor + 0.01 && t > until)
        announce(
          ground(pos.x, pos.z, sites) !== null ? '按 F 降落步行' : '飞离浮岛，在开阔云层上方长按下降返航',
        )
    }
    const sn = Math.sin(heading),
      cs = Math.cos(heading)
    dragon.body.position.copy(pos)
    dragon.body.position.y += Math.sin(t * 3.45 + 0.9) * 0.14
    bank += (yaw * 0.35 - bank) * (1 - Math.exp(-5 * dt))
    dragon.body.rotation.set(vy * 0.12, -heading, -bank, 'YXZ')
    blend = reduced ? Number(ridingSword) : T.MathUtils.damp(blend, Number(ridingSword), 6, dt)
    if (ridingSword) {
      sword.body.position.copy(pos)
      dive = T.MathUtils.damp(dive, -vy, 6, dt)
      sword.body.position.y += walking
        ? -0.05 + 0.04 * Math.abs(throttle * Math.sin(t * 9))
        : 0.1 * Math.sin(t * 2.4)
      sword.body.rotation.set(walking ? 0 : -dive * 0.22, -heading, walking ? 0 : -bank * 1.35, 'YXZ')
      sword.update(
        dt,
        t,
        walking ? Math.abs(throttle) : Math.min(1, (Math.abs(throttle) * speed) / 22),
        walking ? 0 : bank,
        reduced,
        walking,
        dive,
      )
    } else dragon.animate(t)
    const arc = t * 0.36 - 0.63
    ember.body.position.set(23 * Math.cos(arc), 28 + 2.1 * Math.sin(arc * 3), 3 + 23 * Math.sin(arc))
    ember.body.rotation.set(0.13 * Math.cos(arc * 3), Math.PI - arc, 0.32, 'YXZ')
    ember.animate(t * 0.81)
    cameraBank = T.MathUtils.damp(cameraBank, !reduced && ridingSword && !walking ? bank : 0, 3.9, dt)
    const distance = clamp(11.1 / camera.aspect, 11.8, 21) * (1 - 0.3 * blend)
    camera.position.set(pos.x - sn * distance, pos.y + distance * 0.34, pos.z + cs * distance)
    const offset = (blend * 3.85 - cameraBank * 3.4) * Math.min(camera.aspect, 1) * (1 - depth)
    camera.position.x += cs * offset
    camera.position.z += sn * offset
    camera.position.y += blend * (0.8 + (reduced ? 0 : dive * 1.25))
    if (depth && !reduced) {
      // Sweep around the rider, settling behind the saddle at the cloud line.
      const arc = heading + depth * 1.08
      camera.position.set(
        pos.x - Math.sin(arc) * distance,
        pos.y + distance * (0.34 - depth * 0.46),
        pos.z + Math.cos(arc) * distance,
      )
    }
    camera.lookAt(look.set(pos.x + sn * 6, pos.y + 1.72 - blend * 0.77, pos.z - cs * 6))
    const footTarget = walking
      ? 1
      : journey
        ? T.MathUtils.smoothstep(journey.elapsed / journey.duration, 0.64, 1)
        : 0
    footCamera = reduced ? footTarget : T.MathUtils.damp(footCamera, footTarget, 9, dt)
    if (footCamera > 0.001) {
      camera.position.lerp(orbitEye.set(pos.x - sn * 5.8, pos.y + 3.45, pos.z + cs * 5.8), footCamera)
      camera.lookAt(look.lerp(orbitEye.set(pos.x + sn * 2, pos.y + 1.83, pos.z - cs * 2), footCamera))
    }
    camera.rotateZ(-cameraBank * 0.17)
    if (firstPerson) {
      camera.position.copy(pos)
      camera.position.y += 0.62 + blend * 1.98 + (reduced ? 0 : 0.055 * Math.sin(t * 3.45))
      camera.lookAt(look.set(pos.x + sn * 6, pos.y + 0.23 + blend * 1.98 + vy * 0.88, pos.z - cs * 6))
      if (auto) pitch *= Math.exp(-dt * 6)
      camera.rotateX(pitch)
      if (!reduced) camera.rotateZ(-bank * 0.34)
    }
    orbitButton.hidden =
      !ridingSword || walking || !!journey || firstPerson || reduced || depth > 0 || !questPanel.hidden
    if (orbitButton.hidden || (orbitStart !== null && t - orbitStart >= 8)) orbitStart = null
    if (orbitStart !== null) {
      const u = (t - orbitStart) / 8
      const sweep = heading + TAU * T.MathUtils.smoothstep(u, 0, 1)
      const ease = T.MathUtils.smoothstep(Math.min(u, 1 - u), 0, 0.18)
      const radius = distance * (0.89 + 0.12 * Math.cos(TAU * u))
      orbitEye.set(
        pos.x - Math.sin(sweep) * radius,
        pos.y + 2.3 + Math.sin(TAU * u) * 1.21,
        pos.z + Math.cos(sweep) * radius,
      )
      camera.position.lerp(orbitEye, ease)
      camera.lookAt(look.lerp(orbitEye.set(pos.x, pos.y + 1.5, pos.z), ease))
    }
    const fov = (firstPerson ? 71 : 56) + (reduced ? 0 : Math.max(0, speed - 15) * 0.57 * Math.abs(throttle))
    camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 5))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    clouds.visible = depth > 0
    if (clouds.visible) clouds.position.set(pos.x, -10 * (1 - T.MathUtils.smoothstep(depth, 0, 0.31)), pos.z)
    scene.fog.density = 0.0066 + 0.022 * depth
    if (depth || ui.style.getPropertyValue('--cloud-cover') !== '0') {
      ui.style.setProperty('--cloud-cover', String(T.MathUtils.smoothstep(depth, 0.12, 0.93)))
    }
    const skip = Math.min(skipTime, dt * 28)
    skipTime -= skip
    const w = skyWeather(t, camera, reduced, skip, walking && covered(pos.x, pos.z))
    scene.fog.density += w.rain * 0.003
    animateLife(t)
    animatePalace(t)
    world(t, camera, state, w)
    const buttonLabel = (button, label) => {
      if (button.textContent !== label) button.textContent = label
    }
    buttonLabel(orbitButton, orbitStart === null ? 'C　环绕' : '结束环绕')
    buttonLabel(palaceButton, journey ? '取消领航' : 'G　凌霄宫')
    landButton.hidden = !!journey || (!walking && ground(pos.x, pos.z, sites) === null)
    buttonLabel(landButton, walking ? 'F　起飞' : 'F　降落')
    marker.hidden = !goal || walking || !!journey || orbitStart !== null
    nav.hidden =
      !!journey ||
      (!goal && !(walking && inHall())) ||
      (walking && !inHall() && pos.distanceTo(target) > 10.5)
    rings(
      t,
      pos,
      camera,
      !walking && questPanel.hidden && crossing.phase === 'free' && !!(vy || throttle),
      () => reward(1),
    )
    loot.hidden = t >= showLootUntil
    if (goal && !(walking && inHall())) {
      const dist = pos.distanceTo(target)
      const next =
        dist < 10.5 ? (goal.code ? 'E　聆听星灵' : 'E　交换星冠') : auto ? 'R　取消领航' : 'R　自动领航'
      if (nav.textContent !== next) nav.textContent = next
      projection.copy(target)
      projection.y += 3.46
      projection.project(camera)
      const behind = projection.z > 1
      const horizontal = behind ? (projection.x < 0 ? 1 : -1) : projection.x
      marker.style.left = clamp(50 + horizontal * 50, 15, 85) + '%'
      marker.style.top = clamp(behind ? 44 : 50 - 50 * projection.y, 22, 71) + '%'
      const label =
        (horizontal < -0.8 ? '◀ ' : '') +
        goal.name +
        ' · ' +
        Math.round(dist) +
        ' m' +
        (horizontal > 0.8 ? ' ▶' : '')
      if (marker.textContent !== label) marker.textContent = label
      if (preview >= 0) {
        const elapsed = (t - preview - 0.66) / 0.68,
          index = Math.floor(elapsed)
        if (index >= goal.code.length) {
          preview = -1
          signalBtns.forEach((b) => {
            b.classList.remove('active')
            b.disabled = false
          })
          instruction.textContent = '依次回应 ' + goal.code.length + ' 个符号'
        } else if (index >= 0) {
          if (index !== cue) {
            tone(goal.code[index])
            cue = index
          }
          signalBtns.forEach((b, i) =>
            b.classList.toggle('active', goal.code[index] === i && elapsed - index < 0.77),
          )
        }
      }
    }
    if (walking && inHall()) buttonLabel(nav, 'E　转动星仪')
    $('.sky-note').hidden = t >= until || hold > 0 || !questPanel.hidden
    if (atmosphere) atmosphere.draw(dt, Math.abs(throttle) * speed, w)
    else renderer.render(scene, camera)
    if (crossing.phase === 'arrived') {
      exit('descent')
      return
    }
    animation = requestAnimationFrame(frame)
  }
  frame(performance.now())
  return () => {
    cancelAnimationFrame(animation)
    clean.abort()
    ac?.close()
    sword?.dispose()
    atmosphere?.dispose()
    kit.dispose(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    ui.remove()
  }
}

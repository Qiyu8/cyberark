import * as T from '../vendor/three.module.min.js'
import { landmark, bankSide, hasStalls } from './town-themes.js'
import { valleyHeight, riverX } from './town-valleys.js'
const box = new T.BoxGeometry(),
  drum = new T.CylinderGeometry(1, 1, 1, 12),
  cone = new T.ConeGeometry(1, 1, 12),
  leaf = new T.DodecahedronGeometry(1),
  globe = new T.SphereGeometry(1, 10, 7)
const paint = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.82 }),
  glow = new T.MeshBasicMaterial()
const pine = 0x19533f,
  lime = 0x77aa44,
  wood = 0x653321,
  oak = 0xad6330,
  ivory = 0xffecbf,
  gold = 0xffb438,
  red = 0xc43528,
  blue = 0x174665,
  slate = 0x303952
const tau = Math.PI * 2
export function buildLandmark(c) {
  const { x, z } = landmark(c),
    side = bankSide(c),
    seed = Number(c.address.slice(1))
  const group = new T.Group()
  group.name = c.theme.spot
  group.position.set(x, 0, z)
  const batches = new Map(),
    instances = []
  const matrix = new T.Object3D()
  function layer(u, v, w) {
    const node = new T.Group()
    group.add(node)
    node.position.set(u, v, w)
    return node
  }
  function add(g, color, u, v, w, a, b, d, roll = 0, yaw = 0, owner = group, light = false) {
    matrix.position.set(u, v, w)
    matrix.rotation.set(0, yaw, roll, 'YXZ')
    matrix.scale.set(a, b, d)
    matrix.updateMatrix()
    const key = owner.id + '-' + g.id + '-' + light
    if (!batches.has(key)) batches.set(key, { g, owner, light, rows: [] })
    batches.get(key).rows.push([color, matrix.matrix.clone()])
  }
  const block = (...args) => add(box, ...args)
  const shaft = (color, y, r, h) => add(drum, color, 0, y, 0, r, h, r)
  const lit = (color, u, v, w, a, b, d) => add(globe, color, u, v, w, a, b, d, 0, 0, group, true)
  const ground = (u, w) => valleyHeight(x + u, z + w, c.island)
  const motions = []
  let started = -99,
    last = 0
  const cx = c.x - x,
    cz = c.z - z

  if (hasStalls(c)) {
    const night = c.island === 'beijing'
    for (const s of [-1, 1])
      for (const end of [-1, 1]) {
        const u = cx + s * 10,
          w = cz + end * 4.6,
          y = ground(u, w)
        const fabric = night ? (s === end ? red : 0x92224a) : s === end ? 0x138c96 : blue
        block(wood, u, y + 0.44, w, 2.3, 0.88, 0.98)
        block(oak, u, y + 0.91, w, 2.52, 0.1, 1.08)
        for (const k of [-1, 1]) {
          block(wood, u + k * 1.09, y + 1.59, w, 0.09, 1.94, 0.09)
          if (night) lit(0xff8228, u + k, y + 1.96, w - end * 0.5, 0.17, 0.26, 0.17)
        }
        for (let j = -4; j <= 4; j++) {
          const a = u + j * 0.31,
            b = y + 2.46 - 0.017 * j * j
          const col = j % 2 ? fabric : night ? 0xffad37 : ivory
          block(col, a, b, w, 0.32, 0.13, 1.65, -0.11 * j)
          block(col, a, b - 0.14, w - end * 0.79, 0.31, 0.28, 0.07)
        }
        for (let j = -2; j <= 2; j++) {
          const a = u + j * 0.38
          if (night) {
            block(wood, a, y + 1.32, w, 0.026, 0.72, 0.026)
            for (let k = 0; k < 3; k++)
              add(globe, j % 2 ? red : gold, a, y + 1.22 + k * 0.18, w, 0.109, 0.106, 0.11)
          } else {
            for (const k of [-1, 1]) {
              add(globe, j % 2 ? 0x82c9cf : 0xf8b184, a, y + 1.04, w + k * 0.21, 0.16, 0.093, 0.25)
              add(cone, blue, a, y + 1.06, w + k * 0.21 + 0.22, 0.097, 0.135, 0.058)
            }
          }
        }
      }
  }
  if (c.island === 'beijing') {
    // A lacquered lantern pavilion with a two-tier roof and a warm light well.
    shaft(wood, 0.22, 1.14, 0.55)
    shaft(gold, 0.53, 1.18, 0.09)
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8,
        u = 0.83 * Math.sin(a),
        w = 0.83 * Math.cos(a)
      add(drum, red, u, 1.66, w, 0.071, 2.27, 0.071)
      add(drum, gold, u, 0.73, w, 0.099, 0.14, 0.099)
      lit(0xff5427, u * 1.46, 2.32, w * 1.46, 0.17, 0.235, 0.17)
    }
    for (let j = 0; j < 2; j++) {
      const r = j ? 1.05 : 1.59,
        h = 2.71 + j * 0.85
      add(cone, 0x174153, 0, h + 0.41, 0, r, 0.95, r)
      shaft(gold, h, r, 0.08)
      shaft(red, h - 0.09, r * 0.83, 0.105)
    }
    shaft(gold, 4.48, 0.055, 0.49)
    lit(gold, 0, 4.74, 0, 0.14, 0.14, 0.14)
    lit(0xff8728, 0, 1.62, 0, 0.58, 0.83, 0.58)
    for (const dz of [-6, 1, 7]) {
      for (let i = -9; i <= 9; i++) {
        const u = cx + i * 0.57,
          v = 3.71 + i * i * 0.01,
          w = cz + dz
        block(wood, u, v, w, 0.61, 0.038, 0.038, i * 0.035)
        if (i % 2 === 0) {
          lit((i + dz) % 3 ? 0xff4528 : 0xffbc46, u, v - 0.33, w, 0.214, 0.265, 0.214)
          block(gold, u, v - 0.65, w, 0.048, 0.21, 0.048)
          block(gold, u, v - 0.13, w, 0.22, 0.059, 0.22)
        }
      }
    }
    for (let j = 0; j < 13; j++) {
      const wz = c.z - 7 + j * 1.15
      const u = riverX(c, wz) - x + 0.41 * Math.sin(j * 3)
      if (Math.abs(wz - c.z) < 1.65) continue
      lit(0xffc451, u, 0.05, wz - z, 0.122, 0.11, 0.12)
      add(drum, red, u, -0.02, wz - z, 0.213, 0.09, 0.213)
    }
  } else if (c.island === 'giza') {
    const sandstone = 0xf2c688
    for (let k = 0; k < 9; k++) {
      const r = 1.04 - k * 0.048
      shaft(k === 2 || k === 7 ? 0xbd6c38 : sandstone, 0.235 + k * 0.445, r, 0.454)
      if (k === 3 || k === 5) block(blue, 0, 0.28 + k * 0.445, -r, 0.27, 0.42, 0.045)
    }
    shaft(wood, 4.1, 0.91, 0.18)
    add(cone, 0x13756f, 0, 4.76, 0, 1.04, 1.24, 1.04)
    shaft(gold, 5.33, 0.078, 0.39)
    const rotor = layer(0, 3.42, -1.15)
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2
      const blade = (color, u, v, w, h, depth) =>
        block(
          color,
          u * Math.cos(a) - v * Math.sin(a),
          u * Math.sin(a) + v * Math.cos(a),
          -0.04,
          w,
          h,
          depth,
          a,
          0,
          rotor,
        )
      blade(wood, 0, 1.02, 0.09, 2.1, 0.09)
      blade(ivory, 0.24, 1.32, 0.43, 1.46, 0.04)
      blade(0xd56b37, 0.24, 1.96, 0.44, 0.16, 0.05)
      for (let k = 0; k < 4; k++) blade(oak, 0.24, 0.62 + 0.32 * k, 0.46, 0.026, 0.061)
    }
    add(globe, gold, 0, 3.42, -1.26, 0.25, 0.25, 0.24)
    motions.push((t, age, dt) => (rotor.rotation.z -= dt * (0.39 + 3.2 * Math.exp(-age * 0.23))))
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const u = cx + s * (14.6 + k * 0.81)
        for (let j = 0; j < 8; j++) {
          const w = cz + 2.7 + j * 1.18
          const y = ground(u, w)
          block(k % 2 ? 0xb1774b : 0xca8850, u, y - 0.28, w, 0.89, 0.56, 1.24)
          block(0xdca852, u, y + 0.02, w, 0.84, 0.07, 1.18)
        }
      }
  } else if (c.island === 'rome') {
    const stone = 0x988674
    shaft(stone, 0.49, 1.16, 1)
    shaft(0xe3bd82, 1.04, 1.19, 0.17)
    shaft(wood, 1.49, 0.51, 0.84)
    for (let i = 0; i < 8; i++) block(oak, 0, 1.74, 0, 2.23, 0.12, 0.12, 0, (i * Math.PI) / 8)
    shaft(gold, 1.97, 0.25, 0.29)
    // The working portcullis never closes the walkable central aisle.
    const w = cz + 6.6
    for (const s of [-1, 1]) {
      const u = cx + s * 2.25
      for (let j = 0; j < 12; j++)
        add(drum, j % 3 === 0 ? 0xb4a088 : stone, u, 0.245 + j * 0.48, w, 0.78, 0.485, 0.78)
      add(drum, 0xd3b896, u, 5.9, w, 0.96, 0.34, 0.96)
      for (let j = 0; j < 8; j++)
        block(
          stone,
          u + Math.cos((j * tau) / 8) * 0.79,
          6.24,
          w + Math.sin((j * tau) / 8) * 0.79,
          0.36,
          0.47,
          0.32,
          0,
          (-j * tau) / 8,
        )
      add(cone, slate, u, 6.87, w, 0.84, 1.81, 0.84)
      block(gold, u, 7.96, w, 0.04, 1.04, 0.04)
      block(red, u + 0.37, 8.26, w, 0.75, 0.43, 0.04)
      block(0x8c1733, u, 3.69, w - 0.79, 0.78, 2.25, 0.064)
      block(gold, u, 3.87, w - 0.84, 0.41, 0.41, 0.065, Math.PI / 4)
      for (const y of [1.5, 5.17]) block(0x241f26, u, y, w - 0.81, 0.13, 0.51, 0.036)
    }
    block(stone, cx, 4.93, w, 4.55, 1.53, 1.24)
    block(0xdac49f, cx, 5.72, w, 4.55, 0.135, 1.38)
    for (let j = -3; j <= 3; j++) block(stone, cx + j * 0.58, 5.99, w, 0.32, 0.43, 1.3)
    const grate = layer(cx, 3.84, w - 0.35)
    for (let j = -4; j <= 4; j++) block(slate, j * 0.312, 0, 0, 0.086, 1.83, 0.09, 0, 0, grate)
    for (const v of [-0.6, -0.13]) block(slate, 0, v, 0, 2.62, 0.076, 0.11, 0, 0, grate)
    motions.push((t, age) => (grate.position.y = 3.84 + 1.33 * Math.max(0, Math.min(1, age, 10 - age))))
  } else if (c.island === 'athens') {
    const tree = (u, w, h, fir) => {
      const y = ground(u, w)
      add(drum, wood, u, y + h * 0.35, w, 0.24, h * 0.74, 0.24)
      for (let j = 0; j < 3; j++) {
        const r = 1.53 - 0.26 * j
        if (fir) add(cone, [pine, 0x2f7350, 0x519442][j], u, y + h * (0.55 + 0.17 * j), w, r, h * 0.52, r)
        else
          add(
            leaf,
            j === 1 ? lime : 0x47854b,
            u + Math.cos(j * 2) * 0.78,
            y + h * 0.78 + j * 0.45,
            w + Math.sin(j * 2) * 0.72,
            1.54,
            1.8,
            1.5,
          )
      }
    }
    for (const s of [-1, 1])
      for (const j of [-1, 1]) {
        tree(cx + s * 8, cz + j * 6.5, 5.8 + ((seed + j + 3) % 3), s === j)
        tree(cx + s * 13, cz + j * 3.6, 6.3 + (seed % 3), s !== j)
      }
    shaft(wood, 2.35, 0.5, 4.7)
    shaft(oak, 2.29, 1.4, 0.28)
    block(0xc57b42, 0, 3.15, 0, 1.91, 1.53, 1.65)
    for (const s of [-1, 1]) {
      block(pine, s * 0.62, 4.32, 0, 1.65, 0.23, 2.29, -s * 0.72)
      block(wood, s * 0.85, 3.07, -0.86, 0.115, 1.4, 0.085)
      block(0xffdd67, s * 0.39, 3.21, -0.85, 0.43, 0.56, 0.04, 0, 0, group, true)
      block(oak, s * 0.29, 1.21, -0.91, 0.074, 2.48, 0.074)
    }
    for (let i = 1; i < 8; i++) block(oak, 0, i * 0.29, -0.91, 0.6, 0.072, 0.085)
    for (let j = 0; j < 7; j++)
      add(
        leaf,
        j % 2 ? 0x47873a : 0x659f43,
        Math.sin(j * 2) * 1.6,
        4.94 + j * 0.28,
        0.65 + Math.cos(j * 2) * 1.3,
        1.41,
        1.46,
        1.38,
      )
    for (let j = 0; j < 12; j++) {
      const u = Math.sin(j * 1.24) * 0.86,
        w = Math.cos(j * 1.24) * 0.86
      block(ivory, u, 0.18, w, 0.08, 0.33, 0.08)
      add(globe, red, u, 0.365, w, 0.19, 0.12, 0.19)
    }
  } else {
    for (let k = 0; k < 7; k++) {
      const r = 0.88 - 0.061 * k
      shaft(k % 2 ? red : ivory, 0.29 + k * 0.56, r, 0.57)
    }
    shaft(blue, 4.02, 0.94, 0.21)
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10
      block(blue, 0.66 * Math.cos(a), 4.52, 0.66 * Math.sin(a), 0.062, 0.95, 0.062)
    }
    lit(0xffdd68, 0, 4.51, 0, 0.52, 0.49, 0.52)
    add(cone, red, 0, 5.33, 0, 0.9, 0.81, 0.9)
    shaft(gold, 5.76, 0.075, 0.33)
    const beacon = layer(0, 4.53, 0)
    for (let i = 0; i < 8; i++)
      add(
        globe,
        0xffec99,
        1 + i * 0.44,
        0,
        0,
        0.15 - i * 0.014,
        0.12 - i * 0.01,
        0.12 - i * 0.01,
        0,
        0,
        beacon,
        true,
      )
    const hull = layer(0, 0, 0)
    for (let j = -4; j <= 4; j++) {
      const width = 0.68 - 0.026 * j * j
      block(j % 2 ? 0x9d5136 : wood, 0, 0.14 + 0.007 * j * j, 0.29 * j, width * 2, 0.43, 0.295, 0, 0, hull)
      block(ivory, 0, 0.39 + 0.007 * j * j, 0.29 * j, width * 2.05, 0.084, 0.298, 0, 0, hull)
    }
    block(wood, 0, 1.74, 0, 0.079, 2.83, 0.079, 0, 0, hull)
    for (let j = 0; j < 12; j++) {
      const r = 1 - j / 13
      block(j % 5 === 0 ? red : ivory, 0.54 * r, 1 + j * 0.161, 0, r, 0.17, 0.068, 0, 0.38, hull)
      block(0x26778a, -0.43 * r, 0.86 + j * 0.137, 0, 0.8 * r, 0.145, 0.061, 0, 0.38, hull)
    }
    block(red, 0.22, 3.14, 0, 0.47, 0.23, 0.06, 0, 0, hull)
    motions.push((t, age) => {
      const wz = c.z + 6.46 - 2.24 * Math.max(0, Math.min(1, age / 4, (12 - age) / 4))
      hull.position.set(riverX(c, wz) - x, 0.034 * Math.sin(t * 2 + seed), wz - z)
      hull.rotation.z = 0.065 * Math.sin(t * 1.5)
      beacon.rotation.y = t * 1.7
      beacon.visible = age < 12
    })
    for (const sign of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const wz = c.z + sign * (3.3 + 0.59 * j),
          u = riverX(c, wz) - x + side * 1.85
        block(oak, u, 0.03, wz - z, 1.12, 0.16, 0.58)
        if (j % 3 === 0) add(drum, wood, u - side * 0.48, 0.24, wz - z, 0.086, 0.86, 0.086)
      }
  }
  const sparkle = c.island === 'beijing' || c.island === 'athens'
  const count = sparkle ? 42 : 23
  const sparks = new T.InstancedMesh(c.island === 'beijing' ? box : leaf, glow, count)
  const obj = new T.Object3D()
  for (let j = 0; j < count; j++)
    sparks.setColorAt(
      j,
      new T.Color(
        c.island === 'beijing' ? (j % 2 ? 0xff7c38 : 0xffce70) : c.island === 'athens' ? 0xe6ff66 : gold,
      ),
    )
  sparks.frustumCulled = false
  group.add(sparks)
  for (const { g, owner, rows, light } of batches.values()) {
    const mesh = new T.InstancedMesh(g, light ? glow : paint, rows.length)
    rows.forEach(([col, m], i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, new T.Color(col))
    })
    mesh.castShadow = !light
    mesh.receiveShadow = !light
    owner.add(mesh)
    instances.push(mesh)
  }
  batches.clear()
  return {
    group,
    trigger() {
      started = last
    },
    update(t, p) {
      const dt = Math.min(0.1, t - last),
        age = t - started
      last = t
      for (const move of motions) move(t, age, dt)
      sparks.visible = age < 12
      if (!sparks.visible) return
      for (let i = 0; i < count; i++) {
        const a = 2.4 * i + t * 0.58,
          r = (1 + (i % 6) * 0.63) * Math.min(age, 1),
          v = (age * 0.16 + i * 0.053) % 1
        const scale = (c.island === 'beijing' ? 0.125 : 0.048) * Math.min(1, 12 - age, age)
        obj.position.set(r * Math.sin(a), 1 + v * (c.island === 'beijing' ? 9 : 3.6), r * Math.cos(a))
        obj.scale.set(scale, scale * 1.44, scale)
        obj.rotation.y = a
        obj.updateMatrix()
        sparks.setMatrixAt(i, obj.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    },
    dispose() {
      for (const m of instances) m.dispose()
      sparks.dispose()
      group.removeFromParent()
    },
  }
}

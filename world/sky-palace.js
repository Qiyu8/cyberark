import * as T from '../vendor/three.module.min.js'

const tau = Math.PI * 2
export const court = { x: 23, y: 14, z: -5, r: 16 }
export const dock = { x: 23, y: 14, z: 7 }
const obstacles = []
for (const side of [-1, 1]) {
  for (const z of [-4, 0, 4]) obstacles.push([side * 4, z, 0.75])
  for (const z of [-6, 5]) obstacles.push([side * 10, z, 2.55])
  for (const z of [2, 8]) obstacles.push([side * 7, z, 1])
}
export function ground(x, z, sites) {
  const dx = x - court.x,
    dz = z - court.z
  if (Math.hypot(dx, dz) < court.r - 1 && !obstacles.some(([u, v, r]) => Math.hypot(dx - u, dz - v) < r)) {
    if (Math.hypot(dx, dz) < 1.2) return null
    if (Math.abs(dx) < 4.75 && Math.abs(dz) <= 5) return court.y + 0.8
    if (Math.abs(dx) < 4.75 && Math.abs(dz) < 6.5) return court.y + 0.2 * Math.ceil((6.5 - Math.abs(dz)) * 2)
    return court.y
  }
  for (const {
    xyz: [u, y, v],
  } of sites.slice(0, 3)) {
    const r = Math.hypot(x - u, z - v)
    if (r < 3.75) return y - 3.91
    if (r < 4.6) {
      for (let i = 0; i < 6; i++)
        if (Math.hypot(x - u - 4.2 * Math.cos((i * tau) / 6), z - v - 4.2 * Math.sin((i * tau) / 6)) < 0.71)
          return null
      return y - 4.21
    }
    if (r < 6.4 && Math.hypot(Math.abs(x - u) - 4.25, z - v + 5.9) > 1.4) return y - 4.65
  }
  return null
}

export function covered(x, z) {
  return Math.abs(x - court.x) < 6 && Math.abs(z - court.z) < 6
}
export function palace(scene, k) {
  const { box, rod, gem, ring, stone, cone, ball } = k
  const base = k.node(scene, court.x, court.y, court.z)
  const { shape: f, line, flush } = k.batch(base)
  const jade = 0x104854,
    red = 0x952d22,
    gold = 0xf2ae4d,
    marble = 0xefe2bf,
    ink = 0x223348,
    lamp = 0xffbc51
  const v = (...a) => new T.Vector3(...a)
  const flat = [Math.PI / 2, 0, 0]
  // Concentric square rings arch up at each corner of the tiled roof.
  const roof = new T.BufferGeometry(),
    vertices = [],
    indices = []
  for (let j = 0; j <= 8; j++) {
    const u = j / 8,
      r = 0.06 + 0.94 * u
    for (let i = 0; i < 48; i++) {
      const a = (i % 12) / 6 - 1,
        s = Math.floor(i / 12)
      vertices.push([a, 1, -a, -1][s] * r, (1 - u) ** 2 + 0.32 * a ** 4 * u ** 3, [1, -a, -1, a][s] * r)
      if (j) {
        const b = j * 48 + i,
          c = j * 48 + ((i + 1) % 48)
        indices.push(b, c, b - 48, c, c - 48, b - 48)
      }
    }
  }
  roof.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  roof.setIndex(indices)
  roof.computeVertexNormals()
  k.geom(roof)
  function lantern(x, y, z, s) {
    f(rod, red, x, y + 0.56 * s, z, 0.04 * s, 1.1 * s, 0.04 * s)
    f(ball, lamp, x, y, z, 0.25 * s, 0.37 * s, 0.25 * s, true)
    for (const a of [-1, 1]) f(rod, gold, x, y + a * 0.32 * s, z, 0.16 * s, 0.09 * s, 0.16 * s)
    f(cone, red, x, y - 0.6 * s, z, 0.09 * s, 0.46 * s, 0.09 * s)
  }
  function pavilion(x, z, w, h, count, open = false) {
    let y = open ? 0.8 : 0
    for (let i = 0; i < count; i++) {
      const r = w * (1 - i * 0.105),
        t = i === 0 ? h : h * 0.63
      if (!open || i) {
        f(box, red, x, y + t / 2, z, r * 1.36, t, r * 1.36)
        for (let a = 0; a < 4; a++) {
          const angle = (a * Math.PI) / 2
          for (let j = -2; j <= 2; j++) {
            const dx = j * 0.24 * r,
              dz = 0.69 * r
            f(
              box,
              lamp,
              x + dx * Math.cos(angle) + dz * Math.sin(angle),
              y + t * 0.53,
              z + dz * Math.cos(angle) - dx * Math.sin(angle),
              r * 0.14,
              t * 0.48,
              0.055,
              true,
              [0, angle, 0],
            )
          }
        }
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const u = x + a * r * 0.69,
            v = z + b * r * 0.69
          f(rod, red, u, y + t / 2, v, 0.072 * r, t, 0.072 * r)
          for (const dy of [0.14, t - 0.17]) f(rod, gold, u, y + dy, v, 0.096 * r, 0.24, 0.096 * r)
          if (!i) lantern(x + a * r * 0.85, y + t - 0.74, z + b * r * 0.85, r * 0.29)
        }
      y += t
      f(box, ink, x, y - 0.06, z, r * 1.67, 0.32, r * 1.67)
      f(roof, jade, x, y, z, r, r * 0.55, r)
      f(box, gold, x, y - 0.24, z, r * 1.69, 0.08, r * 1.69)
      for (const side of [-1, 1]) {
        for (const dir of [-1, 1]) {
          f(box, red, x + side * r * 0.68, y - 0.41, z + dir * r * 0.67, r * 0.54, 0.27, r * 0.32)
          line(
            gold,
            v(x + side * r, y + r * 0.176, z + dir * r),
            v(x + side * r * 0.66, y + r * 0.14, z + dir * r * 0.66),
            0.05,
          )
        }
      }
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2
        const eave = (u) =>
          v(
            x + r * (u * Math.cos(a) + Math.sin(a)),
            y + 0.176 * r * u ** 4,
            z + r * (Math.cos(a) - u * Math.sin(a)),
          )
        for (let b = -4; b < 4; b++) line(gold, eave(b / 4), eave((b + 1) / 4), r * 0.018)
        const tip = eave(1)
        line(gold, tip, v(x + (tip.x - x) * 1.1, tip.y + 0.13 * r, z + (tip.z - z) * 1.1), 0.052 * r, true)
      }
      y += r * 0.27
    }
    f(cone, gold, x, y + 0.47 * w, z, 0.15 * w, 1.08 * w, 0.15 * w)
    f(gem, lamp, x, y + w, z, 0.08 * w, 0.21 * w, 0.08 * w, true)
  }
  const glow = new T.PointLight(0xffbb6c, 42, 13, 1.7)
  glow.position.set(0, 4, 2)
  base.add(glow)
  for (const z of [-4.3, 0, 4.3]) {
    f(box, red, 0, 5.18, z, 9, 0.42, 0.43)
    f(box, gold, 0, 4.96, z, 9, 0.036, 0.46)
    for (const x of [-3, 3]) {
      f(box, jade, x, 4.77, z, 1.8, 0.22, 0.47)
      lantern(x, 4.1, z, 1.07)
    }
  }
  for (const x of [-3.75, 3.75]) f(box, gold, x, 5.21, 0, 0.11, 0.25, 9.4)
  for (const r of [1.72, 2.54, 3.2]) f(ring, gold, 0, 0.823, 0, r, r, 0.53, true, flat)
  f(rod, jade, 0, 1.02, 0, 1.12, 0.42, 1.12)
  f(rod, gold, 0, 1.26, 0, 0.95, 0.07, 0.95, true)
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12
    f(gem, gold, 2.88 * Math.sin(a), 0.83, 2.88 * Math.cos(a), 0.08, 0.025, 0.23, true, [0, a, 0])
  }
  f(rod, marble, 0, -0.56, 0, 16.65, 1.1, 16.65)
  f(rod, gold, 0, -1.26, 0, 16.35, 0.38, 16.35)
  f(cone, ink, 0, -10, 0, 16.2, 18, 16.2, false, [Math.PI, 0, 0])
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32,
      x = Math.sin(a),
      z = Math.cos(a)
    f(stone, i % 2 ? 0x325667 : 0x353950, x * 12, -7.7, z * 12, 4, 4 + (i % 4), 4)
    f(rod, marble, x * 15.55, 0.56, z * 15.55, 0.18, 1.12, 0.18)
    f(gem, gold, x * 15.55, 1.23, z * 15.55, 0.19, 0.28, 0.19)
    if (i % 4 === 2) lantern(x * 15.55, 1.96, z * 15.55, 0.86)
  }
  f(ring, gold, 0, 1, 0, 15.55, 15.55, 2, false, flat)
  for (let i = 0; i < 4; i++) f(box, i === 3 ? marble : 0xcdbb9f, 0, 0.1 + i * 0.2, 0, 9.5, 0.2, 13 - i)
  for (let j = -4; j <= 4; j++) f(box, 0xbb9d78, j * 1.05, 0.807, 0, 0.025, 0.01, 10)
  for (const z of [-4, 0, 4]) for (const side of [-1, 1]) f(rod, red, side * 4, 3.1, z, 0.32, 4.6, 0.32)
  pavilion(0, 0, 5.8, 4.8, 5, true)
  for (const side of [-1, 1]) {
    for (const z of [-6, 5]) pavilion(side * 10, z, 2.8, 3.2, z < 0 ? 4 : 2)
    for (const z of [2, 8]) {
      const x = side * 7
      f(rod, 0x5a3131, x, 1.5, z, 0.23, 3, 0.23)
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4
        f(
          stone,
          [0xfaa3a9, 0xe65877, 0xffced1][i % 3],
          x + Math.cos(a) * 1.5,
          3.7 + Math.sin(i * 4) * 0.7,
          z + Math.sin(a) * 1.4,
          1.46,
          0.94,
          1.2,
        )
      }
    }
  }
  for (const r of [2.1, 2.5, 3.2]) f(ring, 0xbf8038, 0, 0.02, 11, r, r, 0.65, false, flat)
  for (let i = 0; i < 8; i++)
    f(
      gem,
      gold,
      2.8 * Math.sin((tau * i) / 8),
      0.03,
      11 + 2.8 * Math.cos((tau * i) / 8),
      0.18,
      0.04,
      0.34,
      false,
      [0, (tau * i) / 8, 0],
    )
  flush()
  const star = k.node(base, 0, 2.65, 0),
    b = k.batch(star)
  b.shape(gem, 0x5cf6ed, 0, 0, 0, 0.48, 0.93, 0.48, true)
  for (let j = 0; j < 3; j++) b.shape(ring, gold, 0, 0, 0, 1.26, 1.26, 1.26, true, [j, 0, j * 0.9])
  b.flush()
  return (time) => {
    star.rotation.y = time * 0.65
    star.position.y = 2.65 + 0.15 * Math.sin(time * 2)
  }
}

import * as T from '../vendor/three.module.min.js'
import { spiral, terrace } from './hall-levels.js'
const pi = Math.PI,
  tau = pi * 2

export function steppedHall(h, { box, put, pillar, sphere, plaster, gilt, luminous, cube, hoop }) {
  const art = h.id === 'art',
    start = art ? 4 : -12,
    dir = art ? 1 : -1
  const { ink, stone, trim, carpet } = h
  if (!art) excavation({ put, box, plaster, gilt, luminous, sphere, pillar, hoop })
  const bottom = art ? -0.42 : -4.1
  box(ink, 0, bottom - 0.15, 0, 54, 0.3, 54)
  function tread(z, d, y, n) {
    box(ink, 0, (y + bottom - 0.055) / 2, z, 36.2, y - bottom - 0.055, d)
    for (let i = 0; i < 12; i++) {
      const x = i * 3 - 16.5
      box((i + n) % 2 ? stone : h.tile, x, y - 0.027, z, 2.992, 0.054, d - 0.007)
    }
    // Stone cap sits just above the foundation.
    box(art ? carpet : 0x74422b, 0, y + 0.013, z, 3.46, 0.026, d)
    for (const s of [-1, 1]) {
      box(trim, 1.57 * s, y + 0.029, z, 0.06, 0.012, d)
      box(art ? ink : 0x513326, 10.5 * s, y + 0.014, z, 0.11, 0.028, d)
    }
    if (d < 0.5) box(art ? trim : 0xdba259, 0, y + 0.011, z - dir * d * 0.42, 36, 0.025, 0.042)
  }
  const edges = [-18, start, start + 3, start + 5, start + 8, 18]
  for (let j = 0; j < 5; j++) {
    const a = edges[j],
      b = edges[j + 1],
      count = j % 2 ? 12 : Math.ceil((b - a) / 2)
    for (let i = 0; i < count; i++) {
      const d = (b - a) / count,
        z = a + (i + 0.5) * d
      tread(z, d, terrace(h.id, z), i)
    }
  }
  for (const z of [start + 3, start + 8]) {
    const y = terrace(h.id, z)
    for (const s of [-1, 1]) {
      for (const x of [5.5, 10.5, 15.6]) {
        const height = art ? 5.6 : 3.5 + ((x + z + 22) % 3) * 0.74
        const top = y + height
        put(pillar, plaster, art ? 0xffedca : 0x926044, s * x, y + height / 2, z, 0.84, height, 0.84)
        for (const dy of [0.15, 0.42, height - 0.4, height - 0.14])
          box(art ? trim : 0xb87742, s * x, y + dy, z, 1.04, 0.19, 1.02)
        if (art) {
          for (const side of [-1, 1])
            for (let j = 0; j < 8; j++) {
              const a = (pi * (j + 0.5)) / 16
              box(
                j % 2 ? 0xffdfad : 0xffefd1,
                s * x + side * 2.52 * (1 - Math.cos(a)),
                top - 2.4 + 2.52 * Math.sin(a),
                z,
                0.47,
                0.52,
                0.68,
                -side * a,
              )
            }
        } else {
          box(0x382524, s * x, y + 2.32, z - 0.48, 0.38, 0.44, 0.42)
          for (let i = 0; i < 3; i++)
            put(
              sphere,
              luminous,
              [0xe54e14, 0xff9922, 0xffef94][i],
              s * x,
              y + 2.61,
              z - 0.53 - i * 0.07,
              0.32 - i * 0.06,
              0.67 - i * 0.14,
              0.29,
            )
        }
      }
      if (art) {
        box(ink, s * 10.35, y + 5.87, z, 14.8, 0.51, 0.87)
        box(trim, s * 10.35, y + 5.64, z, 14.8, 0.085, 0.96)
      } else {
        for (let j = 0; j < 6; j++)
          box(
            j % 2 ? 0x986037 : 0x755039,
            s * 16.98,
            y + 0.21 + j * 0.46,
            z + 1.1,
            1.14,
            0.44,
            3.7 - j * 0.34,
          )
      }
    }
  }
}

// The floor and the gold inlay use the same height samples as the walker.
export function libraryFloor({ group, geometry, material, panel }) {
  const geo = geometry(new T.PlaneGeometry(36, 36, 180, 180))
  geo.rotateX(-pi / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, spiral(pos.getX(i), pos.getZ(i)))
  }
  geo.computeVertexNormals()
  const map = panel(2048, 2048, parquet).map
  const mesh = new T.Mesh(geo, material(new T.MeshStandardMaterial({ map, roughness: 0.71 })))
  mesh.receiveShadow = true
  group.add(mesh)
}

export function bookSpiral({ put, cube, gilt, plaster, luminous, sphere }) {
  const covers = [0x125254, 0x942f31, 0x334771, 0x9c5329, 0x65773e, 0xb07d48]
  for (let i = 0; i < 94; i++) {
    const a = (i * tau) / 68 + 0.54,
      r = 5.3 + i * 0.055,
      y = 4.05 + i * 0.055
    const x = Math.sin(a) * r,
      z = -Math.cos(a) * r
    const beam = (mat, col, u, v, w, height, d) =>
      put(cube, mat, col, x + u * Math.cos(a), y + v, z + u * Math.sin(a), w, height, d, 0, -a)
    const w = (r * tau) / 68
    beam(plaster, 0x54291d, 0, 0, w + 0.04, 0.16, 1.25)
    beam(gilt, 0xf4c66a, 0, -0.09, w + 0.04, 0.047, 1.28)
    beam(plaster, 0x713522, 0, 1.01, w + 0.04, 0.094, 0.86)
    for (let j = 0; j < 5; j++) {
      const size = 0.56 + 0.076 * ((i * 17 + j * 7) % 5)
      beam(plaster, covers[(i * 5 + j * 7) % 6], ((j - 2) * w) / 5, 0.08 + size / 2, w * 0.18, size, 0.58)
      beam(gilt, 0xe6ae63, ((j - 2) * w) / 5, 0.25, w * 0.18, 0.035, 0.596)
    }
    if (i % 5 === 0) {
      beam(gilt, 0xc99354, 0, (10 - y) / 2, 0.042, 10 - y, 0.042)
      put(sphere, luminous, 0xffdc8e, x, y - 0.28, z, 0.37, 0.44, 0.37)
    }
  }
}

export function observatory({ group, geometry, material, put, sphere, luminous, cube, hoop }) {
  const base = 3.9,
    radius = 17.82
  const dome = geometry(new T.SphereGeometry(radius, 72, 32, 0, tau, 0, pi / 2))
  const sky = new T.Mesh(dome, material(new T.MeshBasicMaterial({ side: T.BackSide, color: 0x091739 })))
  sky.scale.y = 0.58
  sky.position.y = base
  group.add(sky)
  for (let j = 0; j < 4; j++) {
    const r = radius * Math.cos(j * 0.36) - 0.14
    put(hoop, luminous, j ? 0x426798 : 0xf2b862, 0, base + 10.32 * Math.sin(j * 0.36), 0, r, r, 1, pi / 2)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    for (let j = 0; j < 22; j++) {
      const b = ((j + 0.5) * pi) / 44,
        r = 17.68 * Math.cos(b),
        y = base + 10.18 * Math.sin(b)
      const dx = 17.68 * Math.sin(b),
        dy = 10.18 * Math.cos(b)
      put(
        cube,
        luminous,
        0x477eaf,
        r * Math.sin(a),
        y,
        r * Math.cos(a),
        0.085,
        0.08,
        (Math.hypot(dx, dy) * pi) / 44 + 0.02,
        Math.atan2(dy, dx),
        a,
        0,
        'YXZ',
      )
      // Local Z follows the elliptical meridian.
    }
  }
  for (let i = 1; i <= 910; i++) {
    const a = i * 2.39996,
      b = Math.asin(i / 920),
      r = 17.47 * Math.cos(b),
      d = i % 29 === 0 ? 0.138 : i % 4 === 0 ? 0.077 : 0.037
    put(
      sphere,
      luminous,
      i % 7 ? 0xc6edff : 0xffcf74,
      r * Math.sin(a),
      base + 10.1 * Math.sin(b),
      r * Math.cos(a),
      d,
      d,
      d,
    )
  }
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + (i * tau) / 6,
      x = 10 * Math.sin(a),
      z = 10 * Math.cos(a),
      y = 4.85 + 0.5 * Math.sin(2 * a),
      d = i % 2 ? 1.32 : 2.06
    put(sphere, luminous, [0xffad5e, 0x51b4cb, 0xf59582, 0x9e94df, 0xffcd73, 0x53cab5][i], x, y, z, d, d, d)
    put(hoop, luminous, 0xffe0a1, x, y, z, d * 0.84, d * 0.84, 1, 1.24, 0.4, i)
  }
}
export function excavation({ put, box, plaster, gilt, luminous, sphere, hoop, pillar }) {
  // A stepped excavated frieze centered on the far wall, beyond the walking area.
  const sand = 0xc28c53,
    basalt = 0x322939,
    ochre = 0xab6335
  for (let i = 0; i < 9; i++) {
    const w = 24 - i * 1.66
    box(i % 2 ? ochre : sand, 0, -3.1 + i * 0.9, 17.64, w, 0.87, 1.38)
    box(0x643521, 0, -2.76 + i * 0.9, 17.56, w + 0.21, 0.13, 1.55)
    for (let j = 1; j < w / 2 - 1; j += 2)
      for (const side of [-1, 1]) box(0x59361f, j * side, -3.1 + i * 0.9, 16.93, 0.32, 0.32, 0.14, pi / 4)
  }
  box(basalt, 0, 0.15, 17.12, 6.18, 7.34, 0.55)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) box(i % 2 ? ochre : sand, s * 3.1, -3.17 + i * 0.91, 17.14, 0.73, 0.87, 0.95)
    for (const j of [0, 1, 2, 3]) {
      const x = s * (4.1 + j * 1.07)
      box(basalt, x, -1.46, 16.95, 0.78, 4.2 - j * 0.76, 0.24)
      box(0xe68943, x, -1.46, 16.79, 0.19, 3.65 - j * 0.76, 0.11)
    }
  }
  for (const r of [1.34, 1.74, 2.36]) put(hoop, gilt, 0xffbf54, 0, 0.5, 16.74, r, r, 1)
  put(pillar, luminous, 0xffb442, 0, 0.5, 16.76, 2.27, 0.12, 2.27, pi / 2)
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20
    box(0xffd066, 2.04 * Math.cos(a), 0.5 + 2.04 * Math.sin(a), 16.77, 0.47, 0.16, 0.1, a, gilt)
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 17; j++) {
      const y = -3.5 + 0.19 * (j % 4)
      put(
        sphere,
        plaster,
        j % 2 ? sand : ochre,
        s * (10.4 + 0.35 * j),
        y,
        17.13,
        0.68 + 0.29 * Math.sin(j),
        0.84,
        0.72,
      )
    }
}

export function parquet(canvas) {
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / 36, canvas.height / 36)
  ctx.translate(18, 18)
  ctx.fillStyle = '#532e1b'
  ctx.fillRect(-18, -18, 36, 36)
  for (let j = -36; j < 36; j++)
    for (let i = -5; i < 5; i++) {
      const x = i * 4 + (j % 2) * 2,
        y = j * 0.5
      ctx.fillStyle = ['#a46438', '#a25a2c', '#8b4926', '#a96233', '#96552b'][Math.abs(i * 19 + j * 7) % 5]
      ctx.fillRect(x + 0.009, y + 0.009, 3.982, 0.482)
      for (let n = 0; n < 4; n++) {
        ctx.fillStyle = 'rgba(65,34,20,.14)'
        ctx.fillRect(x + 0.23 * n, y + 0.08 * n + 0.08, 2.9 - 0.18 * n, 0.014)
      }
    }
  const circle = (r, width, color) => {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  for (const [w, c] of [
    [3.24, '#42291c'],
    [3.14, '#cc9745'],
    [3.02, '#13453d'],
    [2.69, '#ffc971'],
    [2.6, '#19554b'],
  ]) {
    circle(10.6, w, c)
    ctx.fillStyle = c
    ctx.fillRect(-w / 2, -18, w, 36)
  }
  for (const r of [5.65, 5.73, 8.32, 8.4, 12.7, 12.78, 15.47, 15.55]) circle(r, 0.047, '#eeb862')
  for (let i = 0; i < 120; i++) {
    ctx.rotate(tau / 120)
    ctx.fillStyle = '#e6b863'
    for (const r of [9.47, 11.73]) ctx.fillRect(r, -0.036, 0.094, 0.072)
    if (i % 5 === 0) {
      ctx.beginPath()
      ctx.moveTo(10.3, -0.16)
      ctx.lineTo(10.6, 0.19)
      ctx.lineTo(10.9, -0.16)
      ctx.lineWidth = 0.06
      ctx.strokeStyle = '#dca963'
      ctx.stroke()
    }
  }
}

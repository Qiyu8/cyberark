import * as T from '../../vendor/three.module.min.js'
import { edition } from './editions.js'
import { makeRng } from './craft-artist.js'
export async function loadPlate(id) {
  const spec = edition(id)
  const image = new Image()
  image.src = new URL('./plates/' + spec.file + '.png', import.meta.url).href
  await image.decode()
  return { ...spec, image }
}
export function plate({ root, group, mesh, paint }, number, { sheet }, page) {
  const { style, image, tile, cols, multi } = sheet
  const index = multi ? page : tile
  const size = image.width / cols,
    edge = 3
  const paper = style === 'paper',
    felt = style === 'felt'
  const accent = paper ? '#8f342a' : felt ? '#253354' : '#422616'
  const gold = '#e4ac55',
    ivory = '#fff1cf'
  const rand = makeRng(number * 311 + page)
  const art = group(root, 0, 1.42, 1.05)
  art.rotation.x = -1.236
  const layer = (depth) => group(art, 0, 0, depth)
  function rect(parent, w, h, d, col, x = 0, y = 0, z = 0) {
    const m = mesh(parent, new T.BoxGeometry(w, h, d), col, x, y, z)
    m.castShadow = false
    return m
  }
  const base = layer(-0.09)
  rect(base, 7.33, 7.02, 0.13, accent)
  rect(base, 7.25, 6.94, 0.08, gold, 0, 0, 0.085)
  const print = paint(Math.round(size), Math.round(size), (g) => {
    const zoom = multi ? 1 : [1, 1.16, 1.16, 1.03][page]
    const crop = (size - 2 * edge) / zoom
    const free = size - 2 * edge - crop
    g.drawImage(
      image,
      (index % cols) * size + edge + free * (page === 1 ? 0.08 : page === 2 ? 0.92 : 0.5),
      Math.floor(index / cols) * size + edge + free * 0.5,
      crop,
      crop,
      0,
      0,
      g.canvas.width,
      g.canvas.height,
    )
  })
  const surface = new T.Mesh(
    new T.PlaneGeometry(7.12, 6.82),
    new T.MeshBasicMaterial({ map: print, side: T.DoubleSide }),
  )
  art.add(surface)
  surface.position.z = 0.076
  function bead(parent, x, y, z, rx, ry, rz, color, rotation = 0) {
    const m = mesh(parent, new T.SphereGeometry(1, 16, 10), color, x, y, z)
    m.scale.set(rx, ry, rz)
    m.rotation.z = rotation
    return m
  }
  function outline(parent, pts, r, color, loop = false) {
    const path = new T.CatmullRomCurve3(
      pts.map(([x, y, z = 0]) => new T.Vector3(x, y, z)),
      loop,
    )
    return mesh(parent, new T.TubeGeometry(path, Math.max(16, pts.length * 4), r, 6, loop), color)
  }
  const decor = layer(0.29)
  function star(x, y, r) {
    const path = new T.Shape(
      Array.from({ length: 10 }, (_, k) => {
        const a = (k * Math.PI) / 5 + Math.PI / 2,
          t = k % 2 ? r * 0.5 : r
        return new T.Vector2(Math.cos(a) * t, Math.sin(a) * t)
      }),
    )
    const m = mesh(
      decor,
      new T.ExtrudeGeometry(path, { depth: 0.048, bevelSize: 0.032, bevelThickness: 0.04, bevelSegments: 3 }),
      gold,
      x,
      y,
      0.12,
    )
    m.rotation.z = x * 0.16
  }
  if (felt) {
    const seam = paint(1024, 980, (g) => {
      g.strokeStyle = '#ffe4aa'
      g.lineWidth = 3
      g.setLineDash([13, 10])
      g.lineCap = 'round'
      g.beginPath()
      g.roundRect(9, 9, 1006, 962, 20)
      g.stroke()
    })
    const trim = new T.Mesh(
      new T.PlaneGeometry(7.08, 6.77),
      new T.MeshBasicMaterial({ map: seam, transparent: true, depthWrite: false }),
    )
    decor.add(trim)
    for (const [x, y, r] of [
      [-3.04, 2.26, 0.28],
      [-2.48, 2.76, 0.15],
      [3.04, 2.47, 0.23],
    ]) {
      outline(
        decor,
        [
          [x, 3.61, 0.11],
          [x - 0.04, 3.11, 0.13],
          [x, y, 0.14],
        ],
        0.014,
        gold,
      )
      star(x, y, r)
    }
    for (let i = 0; i < 4; i++)
      bead(
        decor,
        -3.18 + i * 0.28,
        -3.13 + rand() * 0.19,
        0.19,
        0.15,
        0.15,
        0.15,
        [gold, '#c44a37', '#348989', ivory][i],
      )
  } else if (paper) {
    function blossom(x, y, r) {
      const flower = group(decor, x, y, 0.18)
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4 + x
        const petal = new T.Shape()
        petal.moveTo(0, 0)
        petal.bezierCurveTo(-r * 0.77, r * 0.46, -r * 0.46, r * 1.23, 0, r * 0.91)
        petal.bezierCurveTo(r * 0.47, r * 1.26, r * 0.77, r * 0.46, 0, 0)
        const m = mesh(
          flower,
          new T.ExtrudeGeometry(petal, { depth: 0.018, bevelThickness: 0.008, bevelSize: 0.009 }),
          i % 2 ? '#f6a594' : '#ffd5bb',
        )
        m.rotation.order = 'ZXY'
        m.rotation.z = a
        m.rotation.x = 0.28 + i * 0.036
      }
      bead(flower, 0, 0, 0.094, r * 0.24, r * 0.24, 0.1, gold)
    }
    for (const s of [-1, 1]) {
      const frame = group(decor, 3.52 * s, -3.31, 0.06)
      frame.scale.x = -s
      for (let k = 0; k < 5; k++) {
        const x = k * 0.22,
          y = 0.19 + Math.sin(k * 1.6) * 0.09
        const leaf = new T.Shape()
        leaf.moveTo(0, 0)
        leaf.quadraticCurveTo(-0.33, 0.32, 0, 0.85)
        leaf.quadraticCurveTo(0.31, 0.36, 0, 0)
        const m = mesh(
          frame,
          new T.ExtrudeGeometry(leaf, { depth: 0.036, bevelSize: 0.013, bevelThickness: 0.01 }),
          k % 2 ? '#18524b' : '#397769',
          x,
          y,
          k * 0.036,
        )
        m.rotation.z = 0.19 - k * 0.43
      }
      blossom(3.2 * s, -2.88, 0.41)
      blossom(2.64 * s, -3.06, 0.24)
    }
    for (let i = 0; i < 7; i++) {
      const x = (i % 2 ? 1 : -1) * (2.12 + rand() * 1.13)
      bead(
        decor,
        x,
        rand() * 4.45 - 2,
        0.22 + rand() * 0.43,
        0.129,
        0.049,
        0.026,
        i % 2 ? '#ffbfb0' : '#f5d290',
        rand() * 3,
      )
    }
  } else {
    for (let i = 0; i < 2; i++)
      for (let s of [-1, 1]) {
        rect(decor, 7.26, 0.045, 0.074, i ? gold : accent, 0, s * (3.42 - i * 0.06), 0.04)
        rect(decor, 0.045, 6.86, 0.074, i ? gold : accent, s * (3.57 - i * 0.06), 0, 0.04)
      }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const corner = group(decor, s * 3.55, t * 3.39, 0.15)
        corner.scale.set(-s, -t, 1)
        const path = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.52, 0), new T.Vector2(0, 0.52)])
        mesh(
          corner,
          new T.ExtrudeGeometry(path, { depth: 0.032, bevelSize: 0.014, bevelThickness: 0.014 }),
          gold,
        )
        bead(corner, 0.14, 0.14, 0.065, 0.058, 0.058, 0.04, accent)
      }
  }
  // Counter-move the outer relief relative to the print, leaving a quiet, legible centre.
  root.userData.look = (x, y) => {
    art.rotation.y = 0.037 * x
    decor.position.x = -x * 0.105
    decor.position.y = -y * 0.074
  }
}

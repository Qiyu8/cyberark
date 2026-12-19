import * as T from '../vendor/three.module.min.js'
import { SIZE, SHORE, onCampus, pathTo } from './districts.js'

const PI = Math.PI,
  TAU = 2 * PI
const stone = 0xffebc6,
  ivory = 0xfff5d9,
  tan = 0xd6a870,
  gold = 0xffb638,
  blue = 0x125392,
  red = 0xb83425
const V = (...v) => new T.Vector3(...v)
const cube = new T.BoxGeometry(),
  sphere = new T.DodecahedronGeometry(1),
  round = new T.IcosahedronGeometry(1, 1)
const oct = new T.OctahedronGeometry(),
  cylinders = new Map()
const matte = new T.MeshStandardMaterial({ roughness: 0.93, flatShading: true })
const staticObjects = new Map()
let root, seed, obstacles
function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function pick(list) {
  return list[Math.floor(random() * list.length)]
}
function group(x = 0, y = 0, z = 0, parent = root) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
function shape(g, geo, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  const obj = new T.Mesh(geo, matte)
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  obj.rotation.set(rx, ry, rz)
  obj.userData.color = color
  g.add(obj)
  return obj
}
const box = (g, c, ...args) => shape(g, cube, c, ...args)
const rock = (g, c, ...args) => shape(g, sphere, c, ...args)
function cyl(g, c, x, y, z, top, bottom, h, n = 12, rx = 0, ry = 0, rz = 0) {
  const ratio = top / bottom,
    key = ratio + ':' + n
  if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(ratio, 1, 1, n))
  return shape(g, cylinders.get(key), c, x, y, z, bottom, h, bottom, rx, ry, rz)
}
function beam(g, c, a, b, r) {
  const v = b.clone().sub(a),
    p = a.clone().lerp(b, 0.5)
  const obj = box(g, c, p.x, p.y, p.z, r, v.length(), r)
  obj.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
}
function seal(g, x, y, z, r) {
  cyl(g, gold, x, y, z, r, r, 0.06, 24, PI / 2)
  for (let i = 0; i < 12; i++) {
    let a = (TAU * i) / 12
    box(g, gold, x + Math.sin(a) * r * 1.55, y + Math.cos(a) * r * 1.55, z, 0.045, r * 0.67, 0.055, 0, 0, -a)
  }
}
// Flatten the static diorama into one draw call per primitive.
function batch(scene) {
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isMesh) return
    if (!staticObjects.has(o.geometry)) staticObjects.set(o.geometry, [])
    staticObjects.get(o.geometry).push(o)
  })
  const terrain = group(0, 0, 0, scene)
  for (const [geo, objects] of staticObjects) {
    const mesh = new T.InstancedMesh(geo, matte, objects.length)
    objects.forEach((o, i) => {
      mesh.setMatrixAt(i, o.matrixWorld)
      mesh.setColorAt(i, new T.Color(o.userData.color))
    })
    mesh.receiveShadow = mesh.castShadow = true
    terrain.add(mesh)
  }
  staticObjects.clear()
  root.clear()
  return terrain
}
function column(g, x, z, h, r = 0.36, broken = false) {
  box(g, stone, x, 0.13, z, 3 * r, 0.26, 3 * r)
  cyl(g, ivory, x, 0.32, z, 1.2 * r, 1.34 * r, 0.18)
  cyl(g, stone, x, h / 2 + 0.14, z, r * 0.84, r, h - 0.45, 16)
  if (!broken) {
    cyl(g, ivory, x, h - 0.13, z, r * 1.32, r * 0.85, 0.28)
    box(g, ivory, x, h + 0.06, z, 2.87 * r, 0.2, 2.87 * r)
  }
}
function flag(x, z, color) {
  const g = group(x, 0, z)
  cyl(g, tan, 0, 2, 0, 0.044, 0.06, 4)
  rock(g, gold, 0, 4.08, 0, 0.117, 0.19, 0.117)
  box(g, gold, 0, 3.91, 0, 1.06, 0.06, 0.07)
  box(g, color, 0, 2.8, 0.07, 0.88, 2.14, 0.04)
  for (let s of [-1, 1]) box(g, gold, s * 0.38, 2.8, 0.096, 0.024, 2.14, 0.02)
  box(g, gold, 0, 1.86, 0.1, 0.8, 0.046, 0.02)
  seal(g, 0, 2.94, 0.112, 0.17)
}
function temple(g) {
  g.rotation.y = -0.19
  for (let i = 0; i < 3; i++)
    box(g, i === 1 ? tan : stone, 0, 0.12 + i * 0.21, 0, 11.6 - i * 0.36, 0.22, 9.1 - i * 0.36)
  const top = group(0, 0.64, 0, g)
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 8; i++) {
      if (i === 0 || i === 7 || j === 0 || j === 5)
        column(top, (i - 3.5) * 1.375, (j - 2.5) * 1.4, 4.25, 0.365)
    }
  box(top, 0xcdab81, 0, 2.1, -0.8, 7.95, 4.2, 5.1)
  box(top, 0x513832, 0, 1.78, 1.8, 1.9, 3.56, 0.15)
  for (let s of [-1, 1]) box(top, gold, s * 1.02, 1.78, 1.9, 0.12, 3.6, 0.18)
  box(top, ivory, 0, 4.57, 0, 10.95, 0.4, 8.35)
  box(top, 0xbf8556, 0, 4.8, 0, 11.1, 0.09, 8.5)
  box(top, stone, 0, 5.08, 0, 10.9, 0.5, 8.3)
  for (let i = -10; i <= 10; i++) box(top, 0xede0bc, i * 0.52, 5.08, 4.19, 0.23, 0.48, 0.15)
  box(top, ivory, 0, 5.38, 0, 11.55, 0.17, 8.85)
  for (let s of [-1, 1]) {
    box(top, 0xb56643, s * 2.84, 6.15, 0, 5.97, 0.29, 8.64, 0, 0, -s * 0.25)
    box(top, ivory, s * 2.84, 6.15, 4.39, 6.02, 0.27, 0.35, 0, 0, -s * 0.25)
    rock(top, stone, s * 5.44, 5.82, 4.35, 0.19, 0.36, 0.19)
  }
  for (let i = -16; i <= 16; i++) {
    const h = 1.33 - Math.abs(i) * 0.077
    box(top, 0x20557a, i * 0.31, 5.45 + h / 2, 4.15, 0.32, h, 0.12)
    if (Math.abs(i) > 3)
      box(top, gold, i * 0.31, 5.58 + (h - 0.22) / 3, 4.24, 0.09, Math.max(0.05, h - 0.22) * 0.57, 0.06)
  }
  seal(top, 0, 6, 4.26, 0.29)
  shape(top, oct, gold, 0, 7.15, 4.28, 0.16, 0.38, 0.16)
}
function pyramid(g) {
  g.rotation.y = 0.32
  for (let i = 0; i < 32; i++) {
    const w = 11 - i * 0.34
    box(g, i > 27 ? gold : pick([0xf4c37a, 0xfed695, 0xeab370]), 0, 0.125 + i * 0.25, 0, w, 0.26, w)
  }
  box(g, 0x553629, 0, 1, 5.25, 1.5, 2, 0.65)
  for (let s of [-1, 1]) beam(g, stone, V(0, 2.4, 5.6), V(s * 1.22, 1.65, 5.6), 0.32)
}
function palace(g, tiers = 2, n = 4) {
  for (let i = 0; i < tiers; i++) {
    const w = 5 - i * 0.9,
      y = i * 3
    cyl(g, red, 0, y + 1.3, 0, w * 0.77, w * 0.77, 2.6, n, 0, PI / n)
    for (let j = 0; j < n; j++) {
      let a = (TAU * j) / n
      const face = group(
        Math.sin(a) * w * 0.76 * Math.cos(PI / n),
        y,
        Math.cos(a) * w * 0.76 * Math.cos(PI / n),
        g,
      )
      face.rotation.y = a
      for (let k = -2; k <= 2; k++) {
        const x = k * w * 0.36 * Math.sin(PI / n)
        cyl(face, red, x, 1.2, 0.14, 0.13, 0.15, 2.4)
        box(face, gold, x, 2.2, 0.14, 0.38, 0.26, 0.36)
        if (k < 2)
          box(face, 0x432c30, x + w * 0.18 * Math.sin(PI / n), 1, 0.025, 0.22 * w * Math.sin(PI / n), 2, 0.1)
      }
    }
    const c = n === 4 ? 0xeaa126 : blue
    cyl(g, 0x184f55, 0, y + 2.45, 0, w, w * 0.83, 0.32, n, 0, PI / n)
    cyl(g, c, 0, y + 2.98, 0, w * 0.52, w * 1.19, 0.86, n, 0, PI / n)
    cyl(g, c, 0, y + 3.77, 0, 0.12, w * 0.53, 0.78, n, 0, PI / n)
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) * TAU) / n
      beam(
        g,
        gold,
        V(Math.sin(a) * w * 0.83, y + 2.84, Math.cos(a) * w * 0.83),
        V(Math.sin(a) * w * 1.32, y + 2.96, Math.cos(a) * w * 1.32),
        0.13,
      )
    }
  }
  rock(g, gold, 0, tiers * 3 + 1.23, 0, 0.18, 0.45, 0.18)
}
function arena(g) {
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24
    const face = group(5.45 * Math.sin(a), 0, 5.45 * Math.cos(a), g)
    face.rotation.y = a
    for (let i = 0; i < (j > 1 && j < 9 ? 2 : 3); i++) {
      const y = i * 2.35
      box(face, stone, 0.71, y + 0.8, 0, 0.44, 1.6, 0.58)
      box(face, tan, 0, y + 2.13, 0, 1.5, 0.45, 0.64)
      box(face, ivory, 0, y + 2.31, 0, 1.52, 0.09, 0.78)
      for (let k = -3; k <= 3; k++)
        box(
          face,
          stone,
          Math.sin(k * 0.43) * 0.6,
          y + 1.43 + Math.cos(k * 0.43) * 0.6,
          0,
          0.29,
          0.31,
          0.6,
          0,
          0,
          -k * 0.43,
        )
    }
  }
}
function tower(g) {
  const levels = [
    [3.7, 0],
    [1.87, 3],
    [1.21, 5],
    [0.38, 9],
    [0.17, 10.3],
  ]
  for (let i = 1; i < levels.length; i++) {
    const [r, y] = levels[i],
      [b, h] = levels[i - 1]
    box(g, 0x704537, 0, y, 0, r * 2.42, 0.25, r * 2.42)
    for (let s of [-1, 1])
      for (let t of [-1, 1]) {
        const a = V(s * b, h, t * b),
          d = V(s * r, y, t * r)
        beam(g, 0x703e2c, a, d, 0.23)
        for (let k = 0; k < 4; k++) {
          const p = a.clone().lerp(d, k / 4),
            q = a.clone().lerp(d, (k + 1) / 4)
          beam(g, 0xb66a40, p, V(q.x * 0.69, q.y, q.z), 0.095)
          beam(g, 0x985134, V(p.x * 0.69, p.y, p.z), q, 0.095)
          beam(g, 0x743e32, V(p.x * 0.69, p.y, p.z), V(q.x * 0.69, q.y, q.z), 0.105)
        }
      }
  }
  cyl(g, 0x723e2d, 0, 10.8, 0, 0.036, 0.1, 1.2)
}
function monument(model) {
  const g = group(0, 1, -6)
  const egypt = model === 'pyramid'
  if (model === 'temple') temple(g)
  if (egypt) pyramid(g)
  if (model === 'palace') palace(g)
  if (model === 'arena') arena(g)
  if (model === 'tower') tower(g)
  for (let i = 0; i < 6; i++)
    box(root, i % 2 ? ivory : stone, 0, 0.09 + i * 0.165, 1.32 - i * 0.4, 6.4 - i * 0.19, 0.18, 0.44)
  box(root, stone, 0, 0.48, -6.55, 13, 1.04, 11.6)
  for (const s of [-1, 1]) {
    flag(3.38 * s, 1, model === 'temple' ? blue : red)
    const side = group(6 * s, 0, 2.25)
    side.rotation.y = -s * 0.54
    cyl(side, tan, 0, 0.14, 0, 1.58, 1.68, 0.28)
    cyl(side, stone, 0, 0.34, 0, 1.44, 1.56, 0.17)
    const art = group(0, 0.42, 0, side)
    if (model === 'palace') {
      if (s > 0) {
        art.scale.setScalar(0.32)
        palace(art, 3, 8)
      } else {
        box(art, tan, 0, 0.99, 0, 2.2, 2, 1.8)
        for (let i = -2; i <= 2; i++) box(art, stone, i * 0.48, 2.18, 0.77, 0.26, 0.44, 0.3)
        box(art, 0x694439, 0, 0.77, 0.92, 0.75, 1.54, 0.1)
      }
    } else if (egypt && s < 0) {
      rock(art, tan, 0, 0.58, -0.28, 0.78, 0.71, 1.42)
      for (let i of [-1, 1]) box(art, stone, i * 0.43, 0.22, 0.74, 0.43, 0.44, 1.43)
      rock(art, stone, 0, 1.57, 0.36, 0.57, 0.75, 0.54)
      for (let i of [-1, 1]) rock(art, tan, 0.42 * i, 1.5, 0.23, 0.38, 0.77, 0.41)
      box(art, tan, 0, 1.43, 0.9, 0.15, 0.19, 0.14)
      box(art, blue, 0, 1.95, 0.72, 0.94, 0.14, 0.17)
    } else if (egypt) {
      box(art, 0x3b4145, 0, 1.16, 0, 1.55, 2.32, 0.4)
      for (let i = 0; i < 20; i++) box(art, tan, 0, 0.25 + 0.095 * i, 0.21, 1.2, 0.019, 0.025)
    } else if (model === 'tower') {
      if (s < 0) cyl(art, 0x71c9d3, 0, 1, 0, 0, 1.77, 2, 4, 0, PI / 4)
      else {
        box(art, gold, 0, 1.4, 0, 1.72, 2.65, 0.21)
        box(art, 0x435d49, 0, 1.4, 0.11, 1.5, 2.42, 0.05)
        rock(art, 0x412e27, 0, 1.65, 0.15, 0.47, 0.79, 0.07)
        rock(art, tan, 0, 1.84, 0.2, 0.28, 0.39, 0.08)
        rock(art, 0x302924, 0, 0.83, 0.18, 0.66, 0.61, 0.13)
      }
    } else if (model === 'arena' && s > 0) {
      cyl(art, stone, 0, 0.7, 0, 1.15, 1.15, 1.4)
      rock(art, 0x749689, 0, 1.38, 0, 1.16, 0.74, 1.16)
      cyl(art, 0x353b36, 0, 2.09, 0, 0.19, 0.19, 0.05)
    } else if (s < 0) {
      box(art, ivory, 0, 0.34, 0, 1.4, 0.68, 1.4)
      cyl(art, stone, 0, 1.42, 0, 0.34, 0.53, 1.6, 9)
      rock(art, ivory, 0, 2.32, 0, 0.55, 0.59, 0.35)
      rock(art, ivory, 0, 3, 0, 0.29, 0.4, 0.32)
      rock(art, model === 'temple' ? gold : ivory, 0, 3.19, -0.05, 0.34, 0.31, 0.36)
      cyl(art, tan, -0.71, 1.98, 0, 0.032, 0.04, 3.8)
      shape(art, oct, gold, -0.71, 3.92, 0, 0.12, 0.3, 0.12)
      cyl(art, gold, 0.52, 1.7, 0.28, 0.55, 0.55, 0.13, 16, PI / 2)
      cyl(art, 0x417178, 0.52, 1.7, 0.36, 0.46, 0.46, 0.07, 16, PI / 2)
      seal(art, 0.52, 1.7, 0.42, 0.19)
    } else {
      column(art, 0, 0, 1.23, 0.47)
      for (let i of [-1, 1]) {
        box(art, 0x824122, 0.39 * i, 1.56, 0, 0.83, 0.105, 1.18, 0.32, 0, i * 0.21)
        box(art, ivory, 0.39 * i, 1.65, 0, 0.77, 0.105, 1.12, 0.32, 0, i * 0.21)
        for (let j = -2; j < 3; j++)
          box(art, tan, 0.39 * i, 1.71 - j * 0.046, j * 0.14, 0.53, 0.016, 0.022, 0.32, 0, i * 0.21)
      }
    }
    obstacles.push([6 * s, 2.25, 1.88], [3.38 * s, 1, 0.32])
  }
}

function tree(x, z, h, kind) {
  const g = group(x, 0, z)
  g.scale.setScalar(h)
  cyl(g, 0x845238, 0, 0.31, 0, 0.038, 0.069, 0.68, 7)
  if (kind === 'palm') {
    for (let j = 0; j < 10; j++) {
      const b = group(0, 0.61, 0, g)
      b.rotation.y = j * 2.41
      rock(b, pick([0x72ad32, 0x437b28]), 0.21, 0.075, 0, 0.24, 0.04, 0.105, 0, 0, 0.4)
      rock(b, 0x65a02d, 0.51, 0.039, 0, 0.18, 0.028, 0.084, 0, 0, -0.63)
    }
  } else if (kind === 'cypress') {
    rock(g, 0x195843, 0, 0.51, 0, 0.151, 0.49, 0.153)
    rock(g, 0x337448, 0, 0.76, 0, 0.114, 0.36, 0.11)
  } else {
    for (let j = 0; j < 9; j++) {
      const a = j * 2.41,
        r = random() * 0.38
      const u = Math.sin(a) * r,
        v = Math.cos(a) * r,
        d = 0.97 - r * 0.67 - random() * 0.14
      beam(g, 0x805333, V(0, 0.34, 0), V(u, d, v), 0.055)
      rock(
        g,
        pick(kind === 'pink' ? [0xf37087, 0xffadac, 0xee6080] : [0x72a633, 0xa5bd36, 0x4e952f, 0x569731]),
        u,
        d,
        v,
        0.25,
        0.219,
        0.259,
        0,
        a,
      )
    }
  }
}
function landscape(model) {
  const egypt = model === 'pyramid',
    green = egypt ? 0xeab967 : 0x8cbc45
  // Main plateau and the narrow approach share the same walkable footprint.
  for (let [z, r] of [
    [-4, 15],
    [8, 7.7],
    [14, 6.6],
  ]) {
    cyl(root, 0xa27454, 0, -1.04, z, r, r + 0.64, 1.9, 36)
    cyl(root, green, 0, -0.15, z, r, r + 0.19, 0.3, 36)
    for (let i = 0; i < 58; i++) {
      const a = (TAU * i) / 58,
        x = r * Math.cos(a),
        p = z + r * Math.sin(a)
      if (Math.hypot(x, p + 4) < 14 || Math.hypot(x, p - 8) < 7 || Math.hypot(x, p - 14) < 6) continue
      rock(
        root,
        pick([tan, 0xb78963, 0xf6d7a3]),
        x,
        -1.18,
        p,
        1 + random(),
        0.85 + random() * 0.35,
        1.4,
        0,
        a,
      )
    }
  }
  // Hand-laid flagstones and small broken edges
  for (let i = 0; i < 22; i++) {
    const z = 2.03 + 0.866 * i,
      mid = 0.48 * Math.sin((z - 1) * 0.57)
    const n = z < 5 ? 17 : 5
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * 1.03 + mid + (i % 2) * 0.27
      if (Math.abs(x) > 2 && random() < 0.17) continue
      box(
        root,
        pick([0xf5d697, 0xf7dbab, 0xeccc90, 0xf2cf95, 0xffe5ae]),
        x,
        0.004 + random() * 0.013,
        z,
        1.013,
        0.061,
        0.85,
        0,
        random() * 0.042,
      )
    }
    if (z > 5)
      for (let j = 0; j < 5; j++) {
        rock(
          root,
          tan,
          mid + pick([-1, 1]) * (2.52 + random()),
          0.036,
          z + random(),
          0.07 + random() * 0.19,
          0.044,
          0.12,
        )
      }
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const x = s * (7 + random() * 4),
        z = -11 + j
      const style = egypt ? 'palm' : model === 'palace' && j % 3 === 0 ? 'pink' : j % 4 ? 'cypress' : 'bush'
      tree(x, z, 3 + random() * 4, style)
    }
    obstacles.push([s * 9, 2, 0.5])
    tree(s * 9, 2, 4.6, egypt ? 'palm' : model === 'palace' ? 'pink' : 'bush')
    tree(s * 7.8, -0.9, 5.9, egypt ? 'palm' : 'cypress')
    for (let j = 0; j < 3; j++) {
      let x = s * (4.1 + j * 0.98),
        z = 6.5 + j * 1.57
      if (egypt) tree(x, z, 3 + j, 'palm')
      else if (j === 1) tree(x * 1.49, z - 0.95, 4, model === 'palace' ? 'pink' : 'bush')
      else column(root, x, z, j === 0 ? (s < 0 ? 1.47 : 0.7) : 3.8, 0.34, true)
      if (j !== 1) obstacles.push([x, z, 0.67])
      else obstacles.push([x * 1.49, z - 0.95, 0.43])
    }
    for (let j = 0; j < 12; j++) {
      const x = s * (3.2 + random() * 2.6),
        z = 6 + random() * 10
      rock(
        root,
        pick([stone, tan, 0xe5bc89]),
        x,
        0.1,
        z,
        0.24 + random() * 0.39,
        0.12 + random() * 0.26,
        0.3,
        0,
        random(),
      )
    }
  }
  for (let i = 0; i < 1550; i++) {
    const x = random() * 24 - 12,
      z = random() * 21 - 3
    if (
      Math.abs(x) < 2.68 + 0.46 * Math.sin((z - 1) * 0.57) * Math.sign(x) ||
      (z < 5 && z > 1.5) ||
      (Math.hypot(x, z + 4) > 14.8 && Math.hypot(x, z - 8) > 7.5 && Math.hypot(x, z - 14) > 6.3)
    )
      continue
    const r = random()
    if (r < 0.13) {
      const size = random() * 0.44 + 0.17
      rock(
        root,
        pick(egypt ? [tan, stone] : [0x528b2c, 0x477e38, 0x6ba232]),
        x,
        0.12,
        z,
        size,
        size * 0.8,
        size * 0.94,
      )
      if (!egypt)
        for (let j = 0; j < 5; j++) {
          const a = j * 2.4
          rock(
            root,
            pick([0xfff7d6, 0xfb5d42, 0xffb317, 0xff6893]),
            x + Math.sin(a) * size * 0.62,
            0.12 + size * 0.62,
            z + Math.cos(a) * size * 0.62,
            0.073,
            0.077,
            0.081,
          )
        }
    } else if (!egypt) {
      const c = pick([0x538d26, 0x75ab3c, 0xb7ce40, 0xffdf52])
      for (let j = -1; j <= 1; j++)
        cyl(root, c, x + j * 0.055, 0.096, z, 0, 0.053, 0.17 + random() * 0.25, 4, 0, 0, -j * 0.39)
    }
  }
  // Distant limestone headlands, offshore skerries and lateen sails.
  for (let i = 0; i < 36; i++) {
    let a = i * 2.4,
      d = 49 + random() * 56,
      h = 2 + random() * 10
    if (d * Math.cos(a) > 17) continue
    rock(root, 0x719194, d * Math.sin(a), -3, d * Math.cos(a), 6 + random() * 13, h, 9, 0, a)
  }
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      x = 30 * Math.sin(a),
      z = 30 * Math.cos(a)
    if (Math.abs(x) < 6 && z > 0) continue
    if (i % 3 === 0) {
      const boat = group(x, -1.63, z)
      boat.rotation.y = a + 0.34
      cyl(boat, 0x783c1e, 0, 0, 0, 1.15, 0.74, 0.44, 8).scale.z = 0.5
      cyl(boat, tan, 0, 1.48, 0, 0.036, 0.048, 3)
      for (let s of [-1, 1]) {
        const sail = cyl(boat, s < 0 ? ivory : 0xffbd67, 0.52 * s, 1.28, 0, 0, 0.71, 2.17, 3, 0, 0, s * 0.28)
        sail.scale.z = 0.085
      }
    } else {
      rock(root, tan, x, -1.7, z, 3, 1.64, 2.9)
      tree(x, z, 2.6, egypt ? 'palm' : 'cypress')
    }
  }
}
function explorer(scene) {
  const player = group(0, 0, 0, scene),
    body = group(0, 0, 0, player)
  const limbs = []
  for (let s of [-1, 1]) {
    const leg = group(0.135 * s, 0.56, 0, player),
      arm = group(0.325 * s, 0.998, 0, body)
    limbs.push({ leg, arm, s })
    cyl(leg, 0x263e55, 0, -0.19, 0, 0.123, 0.094, 0.37, 8)
    box(leg, 0x553322, 0, -0.403, -0.045, 0.206, 0.245, 0.31)
    box(leg, 0x2b2523, 0, -0.52, -0.045, 0.214, 0.055, 0.32)
    cyl(leg, tan, 0, -0.322, 0, 0.119, 0.113, 0.06)
    cyl(arm, ivory, 0, -0.14, 0, 0.109, 0.093, 0.37, 8)
    rock(arm, 0xc57843, 0, -0.389, 0, 0.098, 0.123, 0.11)
    arm.rotation.z = 0.17 * s
  }
  cyl(body, 0x215269, 0, 0.78, 0, 0.27, 0.326, 0.59, 9)
  cyl(body, 0x633821, 0, 0.688, 0, 0.3, 0.32, 0.094)
  rock(body, 0xe99d64, 0, 1.36, 0, 0.31, 0.34, 0.29)
  rock(body, 0x422921, 0, 1.41, 0.068, 0.337, 0.338, 0.279)
  for (let s of [-1, 1]) {
    rock(body, 0x362822, s * 0.119, 1.37, -0.27, 0.036, 0.054, 0.028)
    rock(body, 0x512a1c, s * 0.262, 1.37, -0.125, 0.067, 0.15, 0.07)
  }
  cyl(body, 0xca271b, 0, 1.085, 0, 0.292, 0.343, 0.17)
  const scarf = box(body, 0xf63d23, -0.416, 0.927, 0.319, 0.205, 0.71, 0.052, -0.34, 0.29, -0.53)
  box(body, 0x743815, 0, 0.829, 0.322, 0.476, 0.568, 0.26)
  box(body, 0xb05f28, 0, 0.784, 0.36, 0.446, 0.397, 0.253)
  box(body, 0xe89946, 0, 0.911, 0.483, 0.443, 0.163, 0.062)
  box(body, gold, 0, 0.842, 0.52, 0.077, 0.088, 0.04)
  cyl(body, 0xffdda0, 0, 1.115, 0.326, 0.088, 0.088, 0.59, 12, 0, 0, PI / 2)
  for (let s of [-1, 1]) cyl(body, 0x6a3727, 0.181 * s, 1.115, 0.326, 0.094, 0.094, 0.048, 12, 0, 0, PI / 2)
  cyl(body, 0xe2a356, 0, 1.578, 0, 0.522, 0.56, 0.063, 24)
  cyl(body, 0xffca74, 0, 1.711, 0, 0.281, 0.384, 0.26, 16)
  cyl(body, 0x763c22, 0, 1.647, 0, 0.369, 0.389, 0.071, 16)
  rock(body, 0xef4224, -0.29, 1.823, 0.153, 0.067, 0.215, 0.071, 0, 0, 0.55)
  player.traverse((o) => {
    if (!o.isMesh) return
    o.material = new T.MeshStandardMaterial({ flatShading: true, color: o.userData.color })
    o.castShadow = true
  })
  const contact = new T.Mesh(
    new T.CircleGeometry(0.42, 24),
    new T.MeshBasicMaterial({ color: 0x492400, transparent: true, opacity: 0.19 }),
  )
  contact.rotation.x = -PI / 2
  contact.position.y = 0.004
  player.add(contact)
  return {
    player,
    animate(t, step, moving) {
      body.position.y = moving ? 0.052 * Math.abs(Math.sin(step)) : Math.sin(t * 2.6) * 0.014
      scarf.rotation.x = -0.34 + Math.sin(t * 5) * 0.125 - (moving ? 0.32 : 0)
      for (const { leg, arm, s } of limbs) {
        leg.rotation.x = moving ? s * Math.sin(step) * 0.69 : 0
        arm.rotation.x = -leg.rotation.x * 0.74
      }
    },
  }
}

function environment(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(210, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir; void main(){
      float h=clamp(normalize(dir).y*2.35,0.,1.);
      vec3 c=mix(vec3(.86,.965,.984),vec3(.135,.626,.922),pow(h,.58));
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  )
  scene.add(sky)
  const clock = { value: 0 }
  const sea = new T.Mesh(
    new T.PlaneGeometry(370, 370),
    new T.ShaderMaterial({
      uniforms: { time: clock },
      vertexShader:
        'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec3 p;uniform float time;
      void main(){
        vec2 q=p.xz;
        float d=min(length(q+vec2(0.,4.))-15.,min(length(q-vec2(0.,8.))-7.7,length(q-vec2(0.,14.))-6.6));
        float w=sin(q.y*4.+sin(q.x*2.+time)+time)+sin(q.y*9.+q.x+time);
        vec3 c=mix(vec3(.17,.89,.81),vec3(.04,.51,.76),smoothstep(0.,19.,d));
        c+=.045*w+.45*smoothstep(1.75,2.,w);
        c=mix(c,vec3(.92,1.,1.),1.-smoothstep(.02,.16,abs(d-1.3+.14*w)));
        gl_FragColor=vec4(mix(c,vec3(.76,.92,.98),smoothstep(27.,104.,distance(cameraPosition,p))),1.);
      }`,
    }),
  )
  sea.rotation.x = -PI / 2
  sea.position.y = -1.78
  scene.add(sea)
  const clouds = group(0, 0, 0, scene),
    white = new T.MeshBasicMaterial({ color: 0xfffefa })
  seed = 714
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4,
      g = group(69 * Math.sin(a), 9 + random() * 14, 69 * Math.cos(a), clouds)
    g.rotation.y = a
    for (let j = -3; j <= 3; j++) {
      const o = new T.Mesh(round, white)
      o.position.set(j * 2, random(), random())
      o.scale.set(3.4, (4 - Math.abs(j)) * (0.45 + random() * 0.85), 3)
      g.add(o)
    }
  }
  const birds = []
  for (let i = 0; i < 9; i++) {
    const b = group(0, 0, 0, scene)
    for (const s of [-1, 1]) {
      const wing = new T.Mesh(oct, new T.MeshBasicMaterial({ color: 0x425568 }))
      wing.scale.set(0.46, 0.047, 0.13)
      wing.position.x = s * 0.41
      b.add(wing)
    }
    birds.push(b)
  }
  return (t, p) => {
    sky.position.copy(p)
    clouds.position.copy(p)
    sea.position.set(p.x, -1.78, p.z)
    clock.value = t
    clouds.rotation.y = 0.002 * t
    birds.forEach((b, i) => {
      const a = t * 0.077 + i * 4.73
      b.position.set(p.x + 24 * Math.sin(a), 7.9 + (i % 4) + Math.sin(t * 0.6 + i), p.z + 22 * Math.cos(a))
      b.children.forEach((wing, j) => (wing.rotation.z = (j ? 1 : -1) * (0.22 + 0.28 * Math.sin(t * 4 + i))))
    })
  }
}

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.08, 350)
  scene.background = new T.Color(0xcbe7fa)
  scene.fog = new T.FogExp2(0xc5e8f8, 0.018)
  const sun = new T.DirectionalLight(0xffebce, 2.27)
  sun.position.set(-18, 25, 12)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 0.4, far: 72 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.027
  sun.shadow.bias = -0.00025
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xecd7c8, 1.72))
  const weather = environment(scene),
    { player, animate } = explorer(scene)
  const jewel = group(0, 0, 0, scene)
  const crystal = new T.Mesh(
    oct,
    new T.MeshStandardMaterial({ color: 0x13dfff, emissive: 0x0868a1, flatShading: true }),
  )
  crystal.scale.set(0.27, 0.49, 0.27)
  jewel.add(crystal)
  const ring = new T.Mesh(
    new T.TorusGeometry(0.42, 0.018, 6, 32),
    new T.MeshBasicMaterial({ color: 0xd1ffff }),
  )
  ring.rotation.x = 1.23
  jewel.add(ring)
  for (let i = 0; i < 9; i++) {
    const spark = new T.Mesh(oct, ring.material)
    spark.position.set(0.38 * Math.cos(i * 5), i * 0.16 - 0.53, 0.38 * Math.sin(i * 5))
    spark.scale.set(0.024, 0.054, 0.024)
    jewel.add(spark)
  }
  const ray = new T.Raycaster(),
    ground = new T.Plane(V(0, 1, 0), 0)
  let terrain,
    step = 0,
    heading = 0,
    pitch = 0.084,
    zoom = 1,
    travel = null,
    lift = 0
  const marker = new T.Mesh(
    new T.RingGeometry(0.32, 0.39, 32),
    new T.MeshBasicMaterial({ color: 0xfff4b6, side: T.DoubleSide }),
  )
  marker.rotation.x = -PI / 2
  scene.add(marker)
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(2250000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = w < h ? 66 : 52
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  let region, style, lastX, lastZ
  const loaded = new Map()
  function release({ ground, gate }) {
    for (const obj of [ground, gate]) {
      obj.children.forEach((child) => {
        if (child.isInstancedMesh) child.dispose()
        else {
          child.geometry.dispose()
          child.material.map.dispose()
          child.material.dispose()
        }
      })
      scene.remove(obj)
    }
  }
  function stream(p) {
    if (!region || (Math.abs(lastX - p.x) < 7 && Math.abs(lastZ - p.z) < 7)) return
    lastX = p.x
    lastZ = p.z
    const desired = new Set(region.near(p.x, p.z, 67))
    for (const [c, obj] of loaded)
      if (!desired.has(c)) {
        release(obj)
        loaded.delete(c)
      }
    for (const c of desired)
      if (!loaded.has(c)) {
        garden(c, style)
        const ground = batch(scene)
        gateway(c, style)
        const gate = batch(scene)
        if (c.group) addSign(gate, c)
        loaded.set(c, { ground, gate })
      }
    terrain.visible = p.z < 132 && Math.abs(p.x) < 105
    sun.target.position.set(p.x, 0, p.z)
    sun.position.set(p.x - 18, 25, p.z + 12)
  }
  scene.add(sun.target)
  function enter(model, district) {
    for (const obj of loaded.values()) release(obj)
    loaded.clear()
    region = district
    style = model
    lastX = lastZ = NaN
    if (terrain) {
      terrain.children.forEach((o) => o.dispose())
      scene.remove(terrain)
    }
    root = new T.Group()
    obstacles = []
    seed = 47
    landscape(model)
    monument(model)
    if (region) causeway(model)
    terrain = batch(scene)
    player.position.set(0, 0.06, 13.35)
    player.rotation.y = 0
    heading = 0
    pitch = 0.084
    zoom = 1
    travel = null
    lift = 0
    route = []
    stream(player.position)
  }
  function allowed(x, z) {
    if (z >= 18 && onCampus(region, x, z)) return true
    return (
      (Math.hypot(x, z + 4) < 14.35 || Math.hypot(x, z - 8) < 7.12 || Math.hypot(x, z - 14) < 6.04) &&
      z > -0.43 &&
      !obstacles.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)
    )
  }
  let route = []
  function navigate(x, z) {
    route = pathTo(player.position, { x, z }, allowed).map((q) => V(q.x, 0, q.z))
    travel = route.shift()
    return !!travel
  }
  // Lift the orbit when a nearby exhibit or tree lies between the hero and the lens.
  function clearance(p, dist) {
    const u = Math.sin(heading),
      v = Math.cos(heading)
    let height = 0
    function avoid(x, z, r, h) {
      const along = (x - p.x) * u + (z - p.z) * v
      if (along <= 0 || along > dist + r) return
      const side = Math.abs((x - p.x) * v - (z - p.z) * u)
      const overlap = T.MathUtils.smoothstep(r + 0.67 - side, 0, 0.75)
      height = Math.max(height, overlap * Math.atan2(h, Math.max(0.4, along - r * 0.56)))
    }
    if (p.z > 28 && region) {
      for (const c of region.near(p.x, p.z, 12)) {
        for (const s of [-1, 1]) {
          for (const t of [-1, 1]) avoid(c.x + s * 16.4, c.z + t * 16.4, 1.25, 4.5)
          avoid(c.x + s * 2.2, c.z - 16, 0.55, 4)
          for (const t of [-1, 1]) {
            avoid(c.x + s * 5.5, c.z + t * 10.5, 1.24, 4.8)
            avoid(c.x + s * 10.5, c.z + t * 10.5, 0.25, 3)
          }
        }
        for (const e of c.items) avoid(e.x, e.z, 0.59, 1.95)
      }
      return height
    }
    for (const [x, z, r] of obstacles) avoid(x, z, r, z > 9 || z < 3 ? 4 : 1.5)
    for (const s of [-1, 1]) {
      avoid(s * 7.57, 7.12, 2.1, 4.9)
      avoid(s * 9, 2, 2.3, 5)
    }
    return height
  }
  function update(time, dt, move) {
    const p = player.position
    let dx = move.x * Math.cos(heading) + move.y * Math.sin(heading),
      dz = move.y * Math.cos(heading) - move.x * Math.sin(heading)
    if (dx || dz) travel = null
    const speed = dt * (p.z > 18 ? (move.run || travel ? 12 : 6.2) : move.run ? 7.7 : 4.55)
    if (travel) {
      dx = travel.x - p.x
      dz = travel.z - p.z
      if (Math.hypot(dx, dz) <= speed) {
        p.x = travel.x
        p.z = travel.z
        dx = dz = 0
        travel = route.shift()
      }
    }
    const len = Math.hypot(dx, dz)
    let moved = 0
    if (len) {
      const x = p.x,
        z = p.z
      const nextX = x + (dx / len) * speed,
        nextZ = z + (dz / len) * speed
      if (allowed(nextX, nextZ)) {
        p.x = nextX
        p.z = nextZ
      } else {
        if (allowed(nextX, z)) p.x = nextX
        if (allowed(p.x, nextZ)) p.z = nextZ
      }
      moved = Math.hypot(p.x - x, p.z - z)
      if (moved < 0.00001) travel = null
      step += moved * 2.56
      const diff = Math.atan2(-dx, -dz) - player.rotation.y
      player.rotation.y += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 16)
    }
    marker.visible = !!travel
    if (travel) marker.position.set(travel.x, 0.09, travel.z)
    p.y = 0.064 + Math.max(0, 1.5 - p.z) * 0.414 * (Math.abs(p.x) < 2.73 ? 1 : 0)
    jewel.position.y = 1.12 + Math.sin(time * 2.6) * 0.13
    jewel.rotation.y = time * 1.9
    animate(time, step, moved > 0.0001)
    stream(p)
    weather(time, p)
    scene.fog.density = p.z > 27 ? 0.029 : 0.018
    const dist = (camera.aspect < 1 ? 8.2 : 7.15) * zoom
    const nearWall = Math.max(0, -Math.cos(heading)) * Math.max(0, 1 - p.z / 8)
    const framing = camera.aspect < 1 ? 0.339 : 0.291
    const target = Math.min(1.05, Math.max(pitch + nearWall * 0.94, clearance(p, dist) - framing))
    lift += (target - pitch - lift) * (1 - Math.exp(-dt * 10))
    const angle = pitch + lift
    const elev = angle + framing
    const offset = V(
      Math.sin(heading) * Math.cos(elev),
      Math.sin(elev),
      Math.cos(heading) * Math.cos(elev),
    ).multiplyScalar(dist * 1.16)
    // Raise the camera when the monument is behind the explorer.
    if (offset.z < 0 && p.z + offset.z < 0.3)
      offset.multiplyScalar(Math.min(1, Math.max(0.54, (p.z + 0.25) / -offset.z)))
    camera.position.copy(p).add(offset)
    // Cut away a gate if it crosses the line between the lens and the explorer.
    for (const [c, { gate }] of loaded) {
      const t = (c.z - 16 - p.z) / (offset.z || 0.0001)
      const crossing = t >= 0 && t <= 1.12 && Math.abs(c.x - p.x - t * offset.x) < 4.2
      const under = Math.abs(c.z - 16 - p.z) < 1.25 && Math.abs(c.x - p.x) < 4.2
      gate.visible = !crossing && !under
    }
    camera.lookAt(p.x, p.y + offset.y - Math.hypot(offset.x, offset.z) * Math.tan(angle), p.z)
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
  }
  return {
    treasure(point) {
      jewel.visible = !!point
      if (point) jewel.position.set(point.x, 1, point.z)
    },
    enter,
    arrive(x, z, angle = PI) {
      if (!allowed(x, z)) return false
      travel = null
      route = []
      player.position.set(x, 0.064, z)
      player.rotation.y = angle
      heading = angle
      pitch = z > 20 ? 0.18 : 0.084
      zoom = 1
      lift = 0
      stream(player.position)
      return true
    },
    get walking() {
      return !!travel
    },
    update,
    get pos() {
      return player.position
    },
    get heading() {
      return heading
    },
    turn(dx, dy) {
      heading -= dx * 0.005
      pitch = T.MathUtils.clamp(pitch + dy * 0.003, -0.025, 0.8)
    },
    zoomBy(d) {
      zoom = T.MathUtils.clamp(zoom + d, 0.68, 1.45)
    },
    cancel() {
      travel = null
    },
    navigate,
    pickStand(x, y) {
      if (!region || player.position.z < SHORE - 16) return null
      ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (2 * y) / innerHeight }, camera)
      const bounds = new T.Box3(),
        hit = V()
      let target = null,
        best = Infinity
      for (const c of region.near(player.position.x, player.position.z, 19)) {
        for (const e of c.items) {
          bounds.min.set(e.x - 0.71, 0, e.z - 0.71)
          bounds.max.set(e.x + 0.71, 2.36, e.z + 0.71)
          if (!ray.ray.intersectBox(bounds, hit)) continue
          const distance = hit.distanceTo(camera.position)
          if (distance < best) {
            best = distance
            target = e
          }
        }
      }
      return target
    },
    click(x, y) {
      route = []
      ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera)
      const p = ray.ray.intersectPlane(ground, V())
      if (p && allowed(p.x, p.z) && p.distanceTo(player.position) < 65) navigate(p.x, p.z)
    },
    screen(x, y, z) {
      const v = V(x, y, z).project(camera)
      return { x: ((v.x + 1) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2, behind: v.z > 1 || v.z < 0 }
    },
  }
}

// The mainland connects to the old quay. Its geometry stays separate from streamed exhibits.
function causeway(model) {
  const color = model === 'palace' ? red : blue
  for (let j = 0; j < 41; j++) {
    box(root, j % 2 ? 0xb27246 : 0xc48452, 0, 0.005, 18.2 + j * 0.5, 5.65, 0.1, 0.485)
  }
  for (const side of [-1, 1]) {
    box(root, 0x794025, side * 2.65, 0.92, 28, 0.15, 0.16, 20.8)
    for (let j = 0; j < 8; j++) {
      const z = 18.7 + j * 2.7
      box(root, 0x7d482e, side * 2.65, -0.48, z, 0.28, 3.26, 0.28)
      box(root, gold, side * 2.65, 1.17, z, 0.38, 0.15, 0.38)
      if (j % 2 === 0) rock(root, 0xffec9d, side * 2.65, 1.47, z, 0.24, 0.3, 0.24)
    }
    column(root, side * 2.9, 34.4, 1.5, 0.26)
    flag(side * 3.9, 38.6, color)
  }
}

const inks = {
  culture: 0xb4363b,
  art: 0x824b9c,
  education: 0x287479,
  science: 0x1373ac,
  technology: 0x12558c,
  entertainment: 0xbd493d,
  economy: 0x167862,
  politics: 0x79403f,
  history: 0x915535,
  consumption: 0xaa5844,
  military: 0x487050,
  religion: 0xbe8523,
  literature: 0x3c529c,
  sports: 0x25836d,
}
function displayPiece(e) {
  const g = group(e.x, 0.045, e.z)
  const ink = inks[e.cat] || blue
  g.rotation.y = e.x > e.court.x ? -2.8 : 2.8
  const accent = [gold, 0xebd9aa, 0x65c5bc, 0xff9957][e.rank % 4]
  box(g, 0xb88858, 0, 0.1, 0, 1.42, 0.21, 1.42)
  box(g, ivory, 0, 0.49, 0, 1.14, 0.69, 1.14)
  box(g, ink, 0, 0.77, 0, 1.19, 0.14, 1.19)
  box(g, stone, 0, 0.92, 0, 1.38, 0.16, 1.38)
  const type = ['science', 'technology', 'economy'].includes(e.cat)
    ? 0
    : ['art', 'education', 'literature', 'culture'].includes(e.cat)
      ? 1
      : ['entertainment', 'sports'].includes(e.cat)
        ? 2
        : 3
  if (/绘画|书画|名画|拍卖|艺术品/.test(e.subName)) {
    box(g, 0x734b35, 0, 1.63, 0, 1.27, 1.14, 0.15)
    box(g, gold, 0, 1.63, 0.085, 1.19, 1.06, 0.03)
    box(g, accent, 0, 1.63, 0.115, 1.07, 0.94, 0.035)
    const tone = [0x277474, 0x54539b, 0x246382, 0xb04a42][e.rank % 4]
    rock(g, ivory, 0.23, 1.87, 0.145, 0.15, 0.15, 0.025)
    for (const s of [-1, 1]) box(g, tone, s * 0.21, 1.43, 0.154, 0.54, 0.33, 0.04, 0, 0, -0.39 * s)
  } else if (/汽车|赛车/.test(e.subName)) {
    box(g, ink, 0, 1.34, 0, 1.29, 0.32, 0.64)
    box(g, 0x5f95aa, 0, 1.61, 0, 0.66, 0.24, 0.59)
    box(g, accent, 0, 1.76, 0, 0.69, 0.08, 0.61)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) rock(g, 0x233342, s * 0.39, 1.19, t * 0.31, 0.19, 0.19, 0.11)
  } else if (/建筑|宫殿|文化遗产|古代|博物馆|考古/.test(e.subName)) {
    for (const side of [-1, 1])
      for (const j of [-1, 1]) box(g, ivory, 0.34 * j, 1.45, 0.3 * side, 0.17, 0.85, 0.17)
    box(g, ink, 0, 1.91, 0, 1.14, 0.19, 0.95)
    for (const j of [-1, 1]) box(g, accent, j * 0.25, 2.11, 0, 0.64, 0.15, 0.93, 0, 0, -j * 0.46)
  } else if (/电影|影视|动漫|动画/.test(e.subName)) {
    box(g, 0x173042, 0, 1.49, 0, 1.08, 0.79, 0.31)
    box(g, ink, 0, 1.51, 0.17, 0.9, 0.54, 0.04)
    for (const i of [-1, 0, 1]) box(g, ivory, i * 0.29, 1.91, 0, 0.14, 0.21, 0.36, 0, 0, -0.45)
    box(g, 0x273e52, 0, 2.13, 0, 1.19, 0.16, 0.31, 0, 0, 0.32)
    for (const s of [-1, 1]) box(g, ivory, s * 0.27, 1.5, 0.21, 0.085, 0.37, 0.03)
  } else if (/音乐|歌剧|舞蹈/.test(e.subName)) {
    for (const s of [-1, 1]) {
      rock(g, ink, 0.31 * s, 1.19 + 0.09 * s, 0, 0.245, 0.17, 0.195)
      box(g, ink, 0.31 * s + 0.14, 1.68 + 0.09 * s, 0, 0.09, 1, 0.13)
    }
    box(g, gold, 0.14, 2.11, 0, 0.75, 0.25, 0.16, 0, 0, 0.28)
  } else if (/人物|名人|科学家|领袖|作家|运动员|演员|学者|企业家|诗人|哲学/.test(e.subName)) {
    box(g, ink, 0, 1.18, 0, 0.83, 0.33, 0.61)
    rock(g, stone, 0, 1.53, 0, 0.49, 0.34, 0.3)
    rock(g, ivory, 0, 2, 0, 0.31, 0.42, 0.32)
    rock(g, tan, 0, 2.19, -0.045, 0.34, 0.28, 0.32)
    rock(g, stone, 0, 1.97, 0.29, 0.077, 0.105, 0.075)
  } else if (type === 0) {
    box(g, 0xab6a36, 0, 1.23, 0, 0.16, 0.49, 0.16)
    rock(g, ink, 0, 1.78, 0, 0.52, 0.52, 0.52)
    rock(g, accent, 0, 1.78, 0, 0.77, 0.045, 0.77, 0, 0, 0.45)
    rock(g, gold, 0.57, 2.06, 0, 0.105, 0.105, 0.105)
  } else if (type === 1) {
    box(g, 0x7e462a, 0, 1.14, 0, 0.32, 0.37, 0.34)
    for (const s of [-1, 1]) {
      box(g, ink, 0.32 * s, 1.29, 0, 0.68, 0.135, 0.92, 0.56, 0, 0.28 * s)
      box(g, ivory, 0.32 * s, 1.4, 0, 0.6, 0.115, 0.87, 0.56, 0, 0.28 * s)
      box(g, accent, 0.32 * s, 1.46, 0, 0.43, 0.13, 0.05, 0.56, 0, 0.28 * s)
    }
    shape(g, oct, ink, 0, 1.99, 0, 0.17, 0.29, 0.17)
  } else if (type === 2) {
    box(g, ink, 0, 1.32, 0, 0.38, 0.64, 0.38)
    rock(g, accent, 0, 1.81, 0, 0.55, 0.49, 0.55)
    for (const side of [-1, 1]) rock(g, gold, 0.43 * side, 1.76, 0, 0.23, 0.09, 0.12, 0, 0, 0.59 * side)
    shape(g, oct, ink, 0, 2.34, 0, 0.18, 0.24, 0.18)
  } else {
    box(g, ink, 0, 1.55, 0, 0.86, 1.1, 0.32)
    box(g, accent, 0, 1.57, 0.18, 0.65, 0.84, 0.05)
    shape(g, oct, ink, 0, 1.57, 0.24, 0.25, 0.34, 0.079)
    box(g, gold, 0, 2.13, 0, 0.96, 0.13, 0.45)
  }
}
function garden(c, model) {
  const { x, z } = c
  seed = 37 + Math.abs(x * 57 + z * 985)
  const sand = model === 'pyramid',
    color = inks[c.group?.cat] || blue
  box(root, sand ? 0xdda862 : pick([0x94b849, 0x81b653, 0x8fba45]), x, -0.08, z, SIZE, 0.16, SIZE)
  for (const side of [-1, 1]) {
    for (const d of [3, 8, 13]) {
      box(root, side === 1 ? 0xf8d89c : 0xedd3a2, x, 0.009, z + side * d, 30, 0.036, 3)
      box(root, 0xe9c68c, x + side * d, 0.007, z, 2.95, 0.029, 29)
    }
    for (const t of [-1, 1]) {
      const a = x + side * 16.4,
        b = z + t * 16.4
      tree(
        a,
        b,
        3 + random() * 3.4,
        sand ? 'palm' : model === 'palace' ? 'pink' : side === t ? 'bush' : 'cypress',
      )
      for (let n = 0; n < 9; n++) {
        const u = a - side * random() * 1.8,
          v = b - t * random() * 1.8
        rock(root, sand ? tan : 0x437d37, u, 0.24, v, 0.6, 0.47, 0.49)
        rock(root, pick([0xff8381, 0xffcf44, ivory]), u, 0.67, v, 0.18, 0.19, 0.18)
      }
    }
    for (let n = -2; n <= 2; n++) {
      box(root, color, x + side * 1.75, 0.042, z + 7 * n, 0.097, 0.035, 6.93)
      box(root, stone, x + 7 * n, 0.032, z + side * 1.76, 6.96, 0.024, 0.12)
    }
  }
  for (let i = -8; i <= 8; i++) {
    box(root, ivory, x, 0.02, z + i * 2, 3.38, 0.043, 1.97)
    if (Math.abs(i) > 1) box(root, stone, x + i * 2, 0.02, z, 1.97, 0.042, 3.38)
  }
  box(root, color, x, 0.048, z, 2.28, 0.018, 2.28, 0, PI / 4)
  box(root, gold, x, 0.059, z, 1.56, 0.018, 1.56, 0, PI / 4)
  for (const side of [-1, 1]) {
    for (const t of [-1, 1]) {
      const tx = x + side * 5.5,
        tz = z + t * 10.5
      tree(
        tx,
        tz,
        4.2 + random() * 2.5,
        sand ? 'palm' : model === 'palace' ? 'pink' : model === 'tower' ? 'bush' : 'cypress',
      )
      for (const m of [5.5, 10.5]) {
        const fx = x + side * m,
          fz = z + t * 5.5
        for (let i = -1; i <= 1; i++) {
          rock(root, 0x478240, fx + i * 0.53, 0.23, fz, 0.65, 0.45, 0.62)
          rock(root, pick([ivory, 0xfb5c43, gold]), fx + i * 0.53, 0.65, fz, 0.18, 0.17, 0.2)
        }
      }
      const lampX = x + side * 10.5
      box(root, 0x334342, lampX, 1.5, tz, 0.145, 3, 0.145)
      box(root, color, lampX, 2.86, tz, 0.55, 0.15, 0.55)
      rock(root, model === 'palace' ? 0xff5624 : 0xffdf72, lampX, 3.22, tz, 0.33, 0.4, 0.33)
      box(root, gold, lampX, 3.65, tz, 0.43, 0.1, 0.43)
    }
  }
  for (const e of c.items) displayPiece(e)
  // Fill shorter ranks with low flower beds, keeping all walkways unobstructed.
  for (let i = c.items.length; i < 36; i++) {
    const a = x + [-3, 3, -8, 8, -13, 13][i % 6],
      b = z + [-13, -8, -3, 3, 8, 13][Math.floor(i / 6)]
    for (let k = -1; k <= 1; k++) {
      rock(root, sand ? tan : 0x57953c, a + k * 0.49, 0.13, b, 0.54, 0.34, 0.59)
      rock(root, pick([0xffb62b, ivory, 0xe97077]), a + k * 0.49, 0.43, b, 0.14, 0.16, 0.14)
    }
  }
}

function addSign(gate, c) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#112e40'
  ctx.fillRect(0, 0, 512, 96)
  ctx.strokeStyle = '#e8bd70'
  ctx.lineWidth = 4
  ctx.strokeRect(5, 5, 502, 86)
  ctx.font = 'bold 40px Microsoft YaHei, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffedbc'
  ctx.fillText(c.group.subName + (c.parts > 1 ? ' · ' + c.part + '/' + c.parts : ''), 256, 62, 460)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const plate = new T.Mesh(new T.PlaneGeometry(4.08, 0.765), new T.MeshBasicMaterial({ map: texture }))
  plate.rotation.y = PI
  plate.position.set(c.x, 4.28, c.z - 16.92)
  gate.add(plate)
}
function gateway({ x, z, group }, model) {
  const color = inks[group?.cat] || blue
  for (const side of [-1, 1]) {
    const a = x + side * 2.2,
      b = z - 16
    box(root, stone, a, 1.92, b, 0.49, 3.84, 0.49)
    box(root, color, a, 3.87, b, 0.72, 0.18, 0.72)
    box(root, ivory, a, 4.04, b, 0.88, 0.2, 0.88)
    box(root, color, a + side * 0.57, 3.09, b, 1.29, 1.58, 0.11)
    shape(root, oct, gold, a + side * 0.6, 3.09, b, 0.32, 0.48, 0.21)
  }
  box(root, stone, x, 4.29, z - 16, 5.6, 0.33, 0.85)
  box(root, color, x, 4.52, z - 16, 5.98, 0.14, 1.02)
  if (model === 'palace') {
    for (const side of [-1, 1]) {
      box(root, 0xdf8e24, x + side * 1.67, 5.06, z - 16, 3.56, 0.31, 1.52, 0, 0, -side * 0.26)
      beam(root, gold, V(x + side * 2.7, 4.79, z - 16), V(x + side * 3.9, 5.11, z - 16), 0.17)
    }
  } else if (model === 'pyramid') {
    for (let j = -2; j <= 2; j++) box(root, gold, x + j, 4.87, z - 16, 0.72, 0.45, 0.71)
  } else if (model === 'temple') {
    for (const s of [-1, 1]) box(root, stone, x + s * 1.45, 5, z - 16, 3.22, 0.27, 1.14, 0, 0, -s * 0.3)
    shape(root, oct, gold, x, 5.54, z - 16, 0.27, 0.46, 0.28)
  } else if (model === 'arena') {
    for (let j = -5; j <= 5; j++)
      box(
        root,
        tan,
        x + Math.sin(j * 0.28) * 2.2,
        4.37 + Math.cos(j * 0.28) * 1.5,
        z - 16,
        0.63,
        0.46,
        0.72,
        0,
        0,
        -j * 0.28,
      )
  } else {
    for (const s of [-1, 1]) rock(root, gold, x + s * 2.21, 4.93, z - 16, 0.3, 0.44, 0.3)
    box(root, 0x704532, x, 4.74, z - 16, 5.92, 0.19, 0.73)
  }
}

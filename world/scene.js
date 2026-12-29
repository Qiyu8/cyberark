import { floorPlan, standHeight, floorHit } from './hall-levels.js'
import { passageShot } from './passage.js'
import { landmark } from './town-themes.js'
import { streetLife } from './street-life.js'
import { buildStoryNpc } from './story-npc.js'
import { displayKind, exhibitionRecords } from './display-catalog.js'
import { lockLocation, lockView, starLock } from './star-lock.js'
import { buildArtDisplays } from './art-displays.js'
import { buildMediaDisplays } from './media-displays.js'
import { buildInterior } from './interior.js'
import { buildIndoorItems } from './indoor-items.js'
import { mainScale, shopScale } from './hall-plan.js'
import { distantHall } from './hall-models.js'
import { butterflies, meadowActive, updateOutdoorLight } from './outdoor-light.js'
import { buildTown, townStyle } from './rank-towns.js'
import { buildValley, valleyHeight, riverX } from './town-valleys.js'
import { createResidents } from './residents.js'
import { buildLandscape, groundHeight } from './landtown.js'
import { createWater } from './reflection.js'
import { courtPlane, campusHeight, coastline } from './terraces.js'
import {
  ridges,
  grow,
  plantMaterial,
  stoneFinish,
  cloudShader,
  noiseMap,
  wind,
  grass,
  leaves,
  flowers as blooms,
  frond,
} from './surfaces.js'
import { explorer } from './explorer.js?v=relief1'
import { airspace, flightController } from './flight.js'
import { climates, skyline } from './island-climates.js'
import * as T from '../vendor/three.module.min.js'
import { overview } from './overview.js?v=2'
import { SIZE, SHORE, inGallery, onCampus, pathTo } from './districts.js?v=halls1'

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
  sphere = new T.DodecahedronGeometry(1)
const oct = new T.OctahedronGeometry(),
  cylinders = new Map()
const matte = new T.MeshStandardMaterial({ roughness: 0.93, flatShading: true })
stoneFinish(matte)
const foliage = new T.SphereGeometry(1, 8, 5)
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
function batch(scene, proxy = false) {
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!o.isMesh) return
    if (!staticObjects.has(o.geometry)) staticObjects.set(o.geometry, [])
    staticObjects.get(o.geometry).push(o)
  })
  const terrain = group(0, 0, 0, scene)
  for (const [geo, objects] of staticObjects) {
    const mesh = new T.InstancedMesh(geo, plantMaterial(geo) || matte, objects.length)
    objects.forEach((o, i) => {
      mesh.setMatrixAt(i, o.matrixWorld)
      if (proxy) o.parent.userData.instances.push([mesh, i, o.matrixWorld.elements[13]])
      mesh.setColorAt(i, new T.Color(o.userData.color))
    })
    mesh.receiveShadow = true
    mesh.castShadow = geo !== grass && geo !== blooms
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
  if (h > 2.5 && r > 0.25) {
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16
      cyl(
        g,
        0xe0cba5,
        x + Math.sin(a) * r * 0.896,
        h / 2 + 0.14,
        z + Math.cos(a) * r * 0.896,
        0.023,
        0.034,
        h - 0.61,
        5,
      )
    }
    for (const y of [0.45, h - 0.36]) cyl(g, stone, x, y, z, r * 1.09, r * 1.07, 0.066, 24)
  }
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
    for (let j = -14; j <= 14; j++)
      box(top, j % 3 ? 0xbf5930 : 0xdd7947, s * 2.84, 6.31, j * 0.3, 5.99, 0.1, 0.066, 0, 0, -s * 0.25)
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
      if (n === 4) {
        const span = w * Math.sin(PI / n)
        box(face, 0x17555b, 0, 2.22, 0.18, span * 1.6, 0.28, 0.24)
        for (let k = -10; k <= 10; k++) {
          const u = k / 10
          box(face, k % 2 ? gold : 0x449c97, span * 0.71 * u, 2.22, 0.33, 0.123, 0.123, 0.07, 0, 0, PI / 4)
        }
        for (let k = -16; k <= 16; k++) {
          const u = k / 16
          beam(
            face,
            0xffbe41,
            V(u * span * 1.18, 2.57, span * 0.43),
            V(u * span * 0.52, 3.43, -span * 0.24),
            0.053,
          )
        }
      }
      for (let k = -2; k <= 2; k++) {
        const x = k * w * 0.36 * Math.sin(PI / n)
        cyl(face, red, x, 1.2, 0.14, 0.13, 0.15, 2.4)
        box(face, gold, x, 2.2, 0.14, 0.38, 0.26, 0.36)
        if (k < 2 && n === 4) {
          const center = x + w * 0.18 * Math.sin(PI / n)
          const width = w * 0.22 * Math.sin(PI / n)
          for (let l = -2; l <= 2; l++) {
            box(face, 0xb3522d, center + l * width * 0.21, 1.45, 0.104, 0.034, 1.14, 0.034)
            box(face, 0xb3522d, center, 1.45 + l * 0.21, 0.106, width, 0.033, 0.033)
          }
          box(face, 0x9e2822, center, 0.45, 0.094, width, 0.8, 0.055)
          box(face, gold, center, 0.85, 0.14, width, 0.045, 0.06)
        }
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
    flag(3.38 * s, 1, climates[model].accent)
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
  const dense = z < 20 && Math.abs(x) < 14
  const gardenTree = z >= SHORE
  cyl(g, 0x845238, 0, 0.31, 0, 0.038, 0.069, 0.68, 7)
  if (kind === 'palm') {
    for (let j = 0; j < 10; j++) {
      const b = group(0, 0.61, 0, g)
      b.rotation.y = j * 2.41
      if (dense || gardenTree) {
        const branch = group(0.283, 0.062, 0, b)
        branch.rotation.z = -1.72 + (j % 3) * 0.3
        shape(branch, frond, j % 2 ? 0x9bb846 : 0x6f9b42, 0, 0, 0, 0.33, 0.7, 1, 0, -1.57)
        continue
      }
      rock(b, pick([0x72ad32, 0x437b28]), 0.21, 0.075, 0, 0.24, 0.04, 0.105, 0, 0, 0.4)
      rock(b, 0x65a02d, 0.51, 0.039, 0, 0.18, 0.028, 0.084, 0, 0, -0.63)
    }
  } else if (kind === 'cypress') {
    const sprays = dense ? 37 : gardenTree ? 13 : 0
    for (let i = 0; i < sprays; i++) {
      const t = i / sprays,
        a = i * 2.4,
        r = 0.123 * (1 - t * t)
      shape(
        g,
        leaves,
        i % 2 ? 0x427d4a : 0x285f43,
        r * Math.cos(a),
        0.25 + t * 0.84,
        r * Math.sin(a),
        r + 0.087,
        0.32 - t * 0.16,
        1,
        0,
        1.57 - a,
      )
    }
    rock(g, 0x195843, 0, 0.51, 0, 0.151, 0.49, 0.153)
    rock(g, 0x337448, 0, 0.76, 0, 0.114, 0.36, 0.11)
  } else {
    const tones =
      kind === 'pink'
        ? [0xe86086, 0xff98aa, 0xffc6c0, 0xffede0]
        : kind === 'olive'
          ? [0x376951, 0x618944, 0x96b656, 0xc5d576]
          : kind === 'autumn'
            ? [0x9c4332, 0xdc6230, 0xff9a31, 0xffcb57]
            : [0x22664c, 0x35874a, 0x76af47, 0xb5d94e]
    for (let j = 0; j < 9; j++) {
      const a = j * 2.41,
        r = random() * 0.38
      const u = Math.sin(a) * r,
        v = Math.cos(a) * r,
        d = 0.97 - r * 0.67 - random() * 0.14
      beam(g, 0x805333, V(0, 0.34, 0), V(u, d, v), 0.055)
      if (gardenTree) {
        shape(g, sphere, tones[0], u, d - 0.06, v, 0.218, 0.178, 0.21)
        for (let k = 0; k < 4; k++) {
          const b = k * 2.4 + a
          shape(
            g,
            leaves,
            tones[1 + (k % 3)],
            u + 0.198 * Math.sin(b),
            d + k * 0.034,
            v + 0.198 * Math.cos(b),
            0.44,
            0.35,
            1,
            -0.24 * k,
            b,
          )
        }
        continue
      }
      if (dense) {
        shape(g, foliage, tones[0], u, d - 0.045, v, 0.173, 0.12, 0.17)
        for (let k = 0; k < 15; k++) {
          const b = k * 2.4 + a,
            t = k / 14,
            r = 0.205 * Math.sin(0.37 + t * 2.6)
          shape(
            g,
            leaves,
            tones[Math.floor(t * 3.9)],
            u + r * Math.sin(b),
            d - 0.163 + t * 0.32,
            v + r * Math.cos(b),
            0.34,
            0.275,
            1,
            0.97 - t * 1.93,
            b,
            0.27 * Math.sin(k),
          )
        }
        continue
      }
      shape(g, sphere, tones[j % 2], u, d - 0.055, v, 0.248, 0.18, 0.246, 0, a)
      for (let k = 0; k < 2; k++) {
        const b = k * 2.4 + a
        shape(
          g,
          foliage,
          tones[1 + (k % 3)],
          u + 0.161 * Math.sin(b),
          d + k * 0.021,
          v + 0.16 * Math.cos(b),
          0.141,
          0.109,
          0.13,
          0,
          b,
        )
      }
    }
  }
}
// Keep ornaments inside existing roadside collision footprints.
function avenueLight(model, x, z) {
  const g = group(x, 0, z)
  const c = climates[model].accent
  box(g, stone, 0, 0.18, 0, 0.74, 0.36, 0.74)
  box(g, c, 0, 1.49, 0, 0.16, 2.36, 0.16)
  if (model === 'palace') {
    box(g, gold, 0, 2.75, 0, 1.21, 0.13, 0.16)
    for (const s of [-1, 1]) {
      rock(g, red, s * 0.43, 2.31, 0, 0.29, 0.41, 0.29)
      box(g, gold, s * 0.43, 1.88, 0, 0.1, 0.31, 0.1)
    }
  } else if (model === 'tower') {
    box(g, c, 0, 2.42, 0, 1.12, 0.12, 0.12)
    for (const s of [-1, 0, 1]) {
      const y = s === 0 ? 2.97 : 2.53
      box(g, c, s * 0.46, y - 0.13, 0, 0.12, 0.37, 0.12)
      rock(g, ivory, s * 0.46, y + 0.19, 0, 0.22, 0.29, 0.22)
      box(g, c, s * 0.46, y + 0.47, 0, 0.31, 0.09, 0.31)
    }
  } else {
    box(g, gold, 0, 2.75, 0, 1.23, 0.15, 0.21)
    box(g, c, 0, 2.06, 0, 1.02, 1.28, 0.13)
    shape(g, oct, gold, 0, 2.06, 0, 0.32, 0.44, 0.19)
    rock(g, gold, 0, 2.99, 0, 0.19, 0.25, 0.19)
  }
}
function localTree(model, i) {
  if (model === 'pyramid') return 'palm'
  if (model === 'temple') return i % 4 === 1 ? 'cypress' : 'olive'
  if (model === 'palace') return i % 4 === 2 ? 'cypress' : 'pink'
  if (model === 'arena') return i % 3 ? 'cypress' : 'autumn'
  return i % 4 === 0 ? 'autumn' : 'bush'
}
function landscape(model, miniature = false) {
  const egypt = model === 'pyramid',
    { lawn: green, paving, flowers, sail: sailColor } = climates[model]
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
      box(root, pick(paving), x, 0.004 + random() * 0.013, z, 1.013, 0.061, 0.85, 0, random() * 0.042)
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
  const firstDecoration = root.children.length
  for (let s of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const x = s * (7 + random() * 4),
        z = -11 + j
      const style = localTree(model, j)
      tree(x, z, 3 + random() * 4, style)
    }
    obstacles.push([s * 9, 2, 0.5])
    tree(s * 9, 2, 4.6, localTree(model, 0))
    tree(s * 7.8, -0.9, 5.9, egypt ? 'palm' : 'cypress')
    for (let j = 0; j < 3; j++) {
      let x = s * (4.1 + j * 0.98),
        z = 6.5 + j * 1.57
      if (egypt) tree(x, z, 3 + j, 'palm')
      else if (j === 1) tree(x * 1.49, z - 0.95, 4, localTree(model, model === 'arena' ? 1 : 0))
      else if (j === 2 && model !== 'temple') avenueLight(model, x, z)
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
  for (let i = 0; i < (miniature ? 420 : 5100); i++) {
    const x = random() * 24 - 12,
      z = random() * 21 - 3
    if (
      Math.abs(x) < 2.45 + 0.46 * Math.sin((z - 1) * 0.57) * Math.sign(x) ||
      (z < 5 && z > 1.5) ||
      (Math.hypot(x, z + 4) > 14.8 && Math.hypot(x, z - 8) > 7.5 && Math.hypot(x, z - 14) > 6.3)
    )
      continue
    const r = random()
    if (miniature || (egypt && r > 0.15)) continue
    const height = (0.19 + random() * 0.37) * (0.86 + 0.27 * Math.sin(x * 3 + z)) * (egypt ? 0.69 : 1)
    const heading = random() * PI
    for (let i = 0; i < 2; i++) {
      shape(
        root,
        grass,
        egypt ? 0xfad579 : 0xffffff,
        x,
        height * 0.47,
        z,
        height * 1.65,
        height,
        1,
        0,
        heading + (i * PI) / 2,
      )
    }
    if (r < 0.21) {
      const color = pick(flowers)
      for (let i = 0; i < 2; i++)
        shape(
          root,
          blooms,
          color,
          x,
          height * 0.68,
          z,
          height * 1.38,
          height * 1.45,
          1,
          0,
          heading + (i * PI) / 2,
        )
    }
  }
  // Seat plants and roadside details on the same surface the player walks on.
  if (miniature) return
  for (let i = firstDecoration; i < root.children.length; i++) {
    const pos = root.children[i].position
    pos.y += groundHeight(model, pos.x, pos.z)
  }
  skyline(model, { group, box, rock, cyl, beam, V })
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
        const sail = cyl(boat, s < 0 ? ivory : sailColor, 0.52 * s, 1.28, 0, 0, 0.71, 2.17, 3, 0, 0, s * 0.28)
        sail.scale.z = 0.085
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const radius = 0.5 + random() * 1.2
        rock(
          root,
          j % 2 ? tan : 0x9c826a,
          x + Math.sin(j) * 1.33,
          -1.91,
          z + Math.cos(j) * 1.52,
          radius,
          radius * 0.87,
          radius * 0.91,
          0,
          j,
        )
      }
    }
  }
}
function environment(scene, renderer) {
  const clouds = { value: 0 },
    golden = { value: 0 },
    dusk = { value: 0 },
    horizon = { value: new T.Color() },
    zenith = { value: new T.Color() },
    ocean = { value: new T.Color() }
  const sky = new T.Mesh(
    new T.SphereGeometry(820, 40, 24),
    new T.ShaderMaterial({
      uniforms: { clouds, golden, dusk, horizon, zenith, grit: { value: noiseMap() }, time: wind },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        cloudShader +
        `uniform float dusk,clouds,golden; uniform vec3 horizon,zenith; varying vec3 dir; void main(){
      float h=clamp(normalize(dir).y*2.35,0.,1.);
      vec3 c=mix(horizon,zenith,pow(h,.58));
      vec3 ray=normalize(dir);
      c=skyClouds(c,ray);
      float glow=max(dot(ray,normalize(vec3(-.52,.37,-1.))),0.);
      c+=vec3(1.,.78,.46)*(.28*pow(glow,12.)+.52*pow(glow,104.)+.7*smoothstep(.9975,.998,glow));
      vec2 stars=ray.xz/max(.04,ray.y+.16)*133.;
      float sparkle=step(.993,fract(sin(dot(floor(stars),vec2(77.3,292.2)))*19487.))*(1.-smoothstep(.015,.2,length(fract(stars)-.5)));
      float moon=distance(ray,normalize(vec3(.34,.32,1.)));
      vec3 night=mix(vec3(.25,.21,.42),vec3(.026,.052,.178),pow(h,.58))+vec3(.9,.83,.57)*(1.-smoothstep(.045,.049,moon)+.24*exp(-10.*moon))+sparkle;
      c=mix(c,vec3(1.,.59,.35),golden*pow(1.-h,2.)*.64);
      c=mix(c,night,dusk);
      c=mix(c,mix(vec3(.72,.77,.82),vec3(.12,.16,.25),dusk),clouds*(.76-.26*h));
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  )
  scene.add(sky)
  const clock = { value: 0 }
  const water = createWater(scene, renderer, horizon, ocean, clock)
  const motes = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xffefac, transparent: true, opacity: 0.82 }),
    110,
  )
  motes.frustumCulled = false
  scene.add(motes)
  const motion = new T.Object3D()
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
  // These custom shaders write display-space RGB directly.
  const dayFog = new T.Color(),
    blueHour = new T.Color(0x292454)
  function setClimate(theme) {
    dayFog.setHex(theme.horizon)
    horizon.value.setHex(theme.horizon, T.LinearSRGBColorSpace)
    zenith.value.setHex(theme.sky, T.LinearSRGBColorSpace)
    ocean.value.setHex(theme.sea, T.LinearSRGBColorSpace)
    scene.fog.color.setHex(theme.horizon)
    motes.material.color.setHex(theme.flowers[1])
  }
  return {
    setClimate,
    sunset(amount, cover, twilight) {
      clouds.value = cover
      golden.value = twilight
      dusk.value = amount
      scene.fog.color.copy(dayFog).lerp(blueHour, amount)
    },
    update(t, p, camera, region) {
      sky.position.copy(camera.position)
      clock.value = wind.value = t
      const hoverGround=region&&p.z>=38?campusHeight(region,p.x,p.z):0
      for (let i = 0; i < motes.count; i++) {
        const u = i * 2.41
        motion.position.set(
          p.x + Math.sin(u) * 12 + Math.sin(t * 0.81 + u) * 2,
          hoverGround + (((i * 7.3 - t * 0.46) % 9) + 9) % 9,
          p.z + Math.cos(u) * 11 + Math.cos(t * 0.72 + u) * 1.7,
        )
        motion.rotation.set(t + u, 2 * u, t * 1.3 + u)
        motion.scale.set(0.024, 0.049, 0.009)
        motion.updateMatrix()
        motes.setMatrixAt(i, motion.matrix)
      }
      motes.instanceMatrix.needsUpdate = true
      birds.forEach((b, i) => {
        const a = t * 0.077 + i * 4.73
        b.position.set(p.x + 24 * Math.sin(a), hoverGround + (p.z>28?12.8:7.9) + (i % 4) + Math.sin(t * 0.6 + i), p.z + 22 * Math.cos(a))
        b.children.forEach(
          (wing, j) => (wing.rotation.z = (j ? 1 : -1) * (0.22 + 0.28 * Math.sin(t * 4 + i))),
        )
      })
      water.update(camera, p, region)
    },
  }
}

function miniature(scene, model) {
  const saved = { root, obstacles, seed }
  try {
    root = new T.Group()
    obstacles = []
    seed = 47
    landscape(model, true)
    monument(model)
    return batch(scene)
  } finally {
    root = saved.root
    obstacles = saved.obstacles
    seed = saved.seed
  }
}

export function createScene(canvas) {
  grow()
  let chart
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.08, 1400)
  scene.background = new T.Color(0xcbe7fa)
  scene.fog = new T.FogExp2(0xc5e8f8, 0.018)
  const sun = new T.DirectionalLight(0xffeacc, 2.51)
  sun.position.set(-18, 25, 12)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 0.4, far: 72 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.027
  sun.shadow.bias = -0.00025
  const ambient = new T.HemisphereLight(0xe2f2ff, 0xc6a389, 1.39)
  const lamp = new T.PointLight(0xff943f, 0, 11, 1.65)
  const daySky = new T.Color(0xe2f2ff),
    nightSky = new T.Color(0x87a3ff)
  scene.add(sun, ambient, lamp)
  const atmosphere = { night: 0, weather: 'clear', hour: 9, overcast: 0 }
  const flight = flightController(),
    weather = environment(scene, renderer),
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
  let hills,
    coast,
    town,
    terrain,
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
  let region, islandId, style, lastX, lastZ
  const loaded = new Map()
  const surveyCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1200)
  let overviewMode = false,
    aerialPitch = 0,
    distant
  const beacon = new T.Mesh(
    new T.RingGeometry(4, 6, 40),
    new T.MeshBasicMaterial({ color: 0xffd134, depthTest: false, fog: false }),
  )
  beacon.rotation.x = -PI / 2
  beacon.renderOrder = 500
  scene.add(beacon)
  const residents = [],
    far = new Map()
  function showProxy(c, visible) {
    for (const [mesh, i, y] of far.get(c)) {
      mesh.instanceMatrix.array[i * 16 + 13] = visible ? y : -45
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  function release({ ground, gate, buildings, valley, locals, festival }) {
    festival?.dispose()
    buildings.dispose()
    valley.dispose()
    locals?.dispose()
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
    const desired = new Set(region.near(p.x, p.z, 41))
    for (const [c, obj] of loaded)
      if (!desired.has(c)) {
        release(obj)
        showProxy(c, true)
        loaded.delete(c)
      }
    for (const c of desired)
      if (!loaded.has(c)) {
        showProxy(c, false)
        const buildings = buildTown(c, style),
          valley = buildValley(c, style)
        const ground = new T.Group()
        scene.add(ground)
        ground.add(buildings.group, valley.group)
        if (c.group) gateway(c, style)
        const gate = batch(scene)
        if (c.group) addSign(gate, c)
        const slope = courtPlane(c)
        for (const piece of [ground, gate]) {
          piece.matrixAutoUpdate = false
          piece.matrix.copy(slope)
          piece.matrixWorldNeedsUpdate = true
        }
        loaded.set(c, { ground, gate, buildings, valley })
      }
    town.group.visible = terrain.visible = p.z < 132 && Math.abs(p.x) < 105
    const elevation = campusHeight(region, p.x, p.z)
    sun.target.position.set(p.x, elevation, p.z)

  }
  const swarm=butterflies(), swarmOffset=new T.Matrix4(), sunsetColor=new T.Color(0xff9353), moonColor=new T.Color(0x91bcff)
  scene.add(sun.target,swarm)
  let room = null
  let race
  const workshops = new Map()
  let lockState = { rings: [0, 0, 0], opened: false }
  function focusLock(enabled) {
    if (!room?.lock) return
    room.focused = !!enabled
    player.visible = !room.focused
    if (room.focused) {
      travel = null
      route = []
    }
  }
  let gilded = []
  function gild(works) {
    gilded = works
    if (!room) return
    const targets = works.filter((e) => e.court === room.c)
    if (room.dust) {
      room.dust.removeFromParent()
      room.dust.geometry.dispose()
      room.dust.material.dispose()
      room.dust = null
    }
    if (!targets.length) return
    const geo = new T.BufferGeometry()
    const vertices = []
    for (const e of targets)
      for (let j = 0; j < 36; j++) {
        const a = j * 2.4
        vertices.push(e.x + Math.cos(a) * 0.88, standHeight(e) + 1.9 + Math.sin(a) * 0.94, e.z + 0.28 * Math.sin(a * 3))
      }
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    room.dust = new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xffde72,
        size: 0.05,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    room.inside.add(room.dust)
  }
  function closeRoom() {
    if (!room) return
    focusLock(false)
    room.restorer?.dispose()
    room.lock?.dispose()
    scene.add(player, marker)
    room.dust?.geometry.dispose()
    room.dust?.material.dispose()
    room.art?.dispose()
    room.media?.dispose()
    room.shell.dispose()
    room.details.dispose()
    room.pieces.children.forEach((m) => m.dispose())
    room.light.shadow.dispose()
    room = null
    lastZ = NaN
  }
  function openRoom(c) {
    if (room?.c === c) return
    closeRoom()
    const inside = new T.Scene()
    inside.background = new T.Color(0x35231c)
    const shell = buildInterior(c, style)
    const details = buildIndoorItems(c, style)
    for (const e of c.items) displayPiece(e)
    const pieces = batch(inside)
    const light = new T.DirectionalLight(0xffe2b2, 2)
    light.target.position.set(c.x, 0, c.z)
    light.position.set(c.x + 7, 28, c.z - 9)
    light.castShadow = true
    Object.assign(light.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 60 })
    light.shadow.mapSize.set(1536, 1536)
    light.shadow.normalBias = 0.025
    light.shadow.bias = -0.00025
    inside.add(
      shell.group,
      details.group,
      player,
      marker,
      light,
      light.target,
      new T.HemisphereLight(0xfff4df, 0xe2c9ab, 1.85),
    )
    residents.length = 0
    room = { c, plan: floorPlan(c), inside, shell, details, pieces, light }
    room.workshop = workshops.get(c)
    const lockPoint = room.workshop ? { x: c.x, z: c.z } : lockLocation(c)
    if (lockPoint) {
      room.restorer = buildStoryNpc(c, room.workshop?.quest)
      inside.add(room.restorer.group)
      room.lock = room.workshop ? room.workshop.quest.build(lockPoint) : starLock(lockPoint, lockState)
      room.lockPoint = lockPoint
      room.lock.group.position.y += room.plan.level(0, 0)
      inside.add(room.lock.group)
    }
    gild(gilded)
    const current = room
    // A later hall can be open by the time its predecessor's cover index resolves.
    exhibitionRecords(c)
      .then((records) => {
        if (room !== current) return
        const framed = records.filter((r) => r.kind === 'portrait' || r.kind === 'painting')
        const media = records.filter((r) => r.kind === 'book' || r.kind === 'record')
        if (framed.length) {
          current.art = buildArtDisplays(framed, style)
          inside.add(current.art.group)
        }
        if (media.length) {
          current.media = buildMediaDisplays(media, style)
          inside.add(current.media.group)
        }
      })
      .catch((error) => console.warn('展品加载失败', error))
  }
  function enter(model, district, id = district?.id) {
    islandId = id
    closeRoom()
    for (const obj of loaded.values()) release(obj)
    loaded.clear()
    far.clear()
    residents.length = 0
    region = district
    style = model
    town?.dispose()
    town = buildLandscape(scene, model)
    if (coast) {
      coast.dispose()
      coast = null
    }
    if (hills) {
      scene.remove(hills)
      hills.geometry.dispose()
      hills.material.dispose()
    }
    hills = ridges(model)
    scene.add(hills)
    weather.setClimate(climates[model])
    sun.color.setHex(climates[model].sun)
    lastX = lastZ = NaN
    if (distant) {
      distant.children.forEach((o) => o.dispose())
      scene.remove(distant)
      distant = null
    }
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
    if (region) {
      // Coarse courts sit just below the streamed walking surface.
      const theme = climates[model]
      coast = coastline(region, theme)
      scene.add(coast)
      const allCourts = root
      for (const c of region.grid.values()) {
        root = group(0, 0, 0, allCourts)
        root.matrixAutoUpdate = false
        root.matrix.copy(courtPlane(c))
        root.userData.instances = []
        far.set(c, root.userData.instances)
        const { x, z } = c
        const ink = inks[c.group?.cat] || theme.accent
        const patch = new T.Color(theme.lawn)
          .lerp(new T.Color(ink), 0.23)
          .offsetHSL(0.036 * Math.sin(x * 0.024 + z * 0.032), 0, random() * 0.075 - 0.05)
        box(root, patch.getHex(), x, -1.08, z, SIZE, 1.88, SIZE)
        for (const d of [-1, 1]) {
          for (const u of [-1, 1]) {
            const a = x + d * (8 + random() * 3),
              b = z + u * (8 + random() * 3)
            const grove = Math.sin(a * 0.061) + Math.cos(b * 0.079 + a * 0.043) + random() > 0.53
            rock(
              root,
              grove
                ? patch.clone().offsetHSL(0.03, 0, -0.085).getHex()
                : patch.clone().lerp(new T.Color(theme.paving[1]), 0.48).getHex(),
              a,
              -0.12,
              b,
              4 + random() * 5,
              0.034,
              4 + random() * 4,
            )
            for (let k = 0; k < 5; k++) {
              const angle = k * 1.23 + random()
              rock(
                root,
                k === 0
                  ? theme.flowers[0]
                  : patch
                      .clone()
                      .offsetHSL(0.035, 0, -0.12 - random() * 0.09)
                      .getHex(),
                a + Math.sin(angle) * 5,
                -0.083,
                b + Math.cos(angle) * 5,
                1 + random() * 3,
                0.044,
                1 + random() * 3,
              )
            }
          }
        }
        const avenue = patch.clone().lerp(new T.Color(theme.paving[0]), 0.42).getHex()
        box(root, x === 0 ? theme.paving[0] : avenue, x, -0.11, z, x === 0 ? 3.6 : 1.75, 0.05, 36)
        box(root, avenue, x, -0.11, z, 36, 0.05, 1.75)
        for (let j = -18; j < 18; j += 3) {
          const a = riverX(c, z + j),
            b = riverX(c, z + j + 3)
          box(root, 0x3897ad, (a + b) / 2, -0.056, z + j + 1.5, 1.95, 0.042, 3.36, 0, Math.atan2(b - a, 3))
        }
        const style = townStyle(c, model)
        if (style)
          for (const u of [-1, 1])
            for (const v of [-1, 1]) {
              for (const d of [5.5, 10.5, 16.4]) {
                if (u === -1 && v === -1 && d === 5.5 && c.hall != null) {
                  distantHall(c, style.accent, (geo, color, x, y, z, w, h, d, ax, az) => {
                    const m = shape(root, geo, color, x, y, z, w, h, d)
                    m.rotation.set(ax, PI / 2, az, 'YXZ')
                  })
                  continue
                }
                const h = (d === 5.5 ? 3.2 : 4.3 + random() * 1.5) * shopScale
                const a = x + u * d,
                  b = z + v * (d === 16.4 ? d : 10.5)
                box(root, style.walls[0], a, h / 2 - 0.1, b, 2.65 * shopScale, h, 2.65 * shopScale)
                box(root, style.roof, a, h, b, 3.25 * shopScale, 0.66 * shopScale, 3.25 * shopScale)
              }
            }
      }
      root = allCourts
      distant = batch(scene, true)
      distant.children.forEach((mesh) => (mesh.castShadow = false))
    }
    flight.reset()
    overviewMode = false
    aerialPitch = 0
    lastZ = NaN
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
  function elevationAt(x, z) {
    if (room) return room.plan.at(x, z)
    return z < 18 ? groundHeight(style, x, z) : campusHeight(region, x, z) + valleyHeight(x, z, region.id)
  }
  function allowed(x, z) {
    if (room)
      return (
        inGallery(room.c, x, z) &&
        (!room.restorer || Math.hypot(x - room.restorer.x, z - room.restorer.z) > 0.58) &&
        (!room.lock || Math.hypot(x - room.c.x, z - room.c.z) > 1.36)
      )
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
    if (room) {
      for (const post of room.plan.columns) avoid(post.x, post.z, 0.52, post.y + 4.8 - p.y)
      if (room.lock) avoid(room.c.x, room.c.z, 1, 2.9 + room.plan.level(0,0) - p.y)
      for (const e of room.c.items) avoid(e.x, e.z, 0.67, 2.38 + standHeight(e) - p.y)
      return height
    }
    if (p.z > 28 && region) {
      for (const c of region.near(p.x, p.z, 12)) {
        if (c.group) {
          const station = landmark(c)
          avoid(station.x, station.z, 1.18, 5)
          avoid(station.x, c.z - 4.55, 1.1, 2.38)
        }
        for (const s of [-1, 1]) {
          for (const t of [-1, 1]) avoid(c.x + s * 16.4, c.z + t * 16.4, 1.68 * shopScale, 6.6 * shopScale)
          avoid(c.x + s * 2.2, c.z - 16, 0.55, 4)
          for (const t of [-1, 1]) {
            const mainHall = s === -1 && t === -1 && c.group
            avoid(c.x + s * 5.5, c.z + t * 10.5, mainHall ? 1.85 * mainScale : 1.48 * shopScale, mainHall ? 7.95 * mainScale : 5.2 * shopScale)
            avoid(c.x + s * 10.5, c.z + t * 10.5, 1.54 * shopScale, 6.4 * shopScale)
          }
        }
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
    if (room?.focused) move = { x: 0, y: 0, run: false, fly: false }
    const p = player.position
    let dx = move.x * Math.cos(heading) + move.y * Math.sin(heading),
      dz = move.y * Math.cos(heading) - move.x * Math.sin(heading)
    if (overviewMode) {
      dx = move.x
      dz = move.y
    }
    flight.step(p, move, dt, allowed)
    if (!move.fly && overviewMode) {
      overviewMode = false
      lastZ = NaN
    }
    if (!flight.height) {
      overviewMode = false
      aerialPitch = 0
    }
    const h = flight.height,
      air = T.MathUtils.smoothstep(h, 0, 5),
      view = T.MathUtils.smoothstep(h, 0, 35)
    if (h || move.fly) {
      travel = null
      route = []
      if (!move.fly || h < 8) dx = dz = 0
    }
    if (dx || dz) travel = null
    const speed = h
      ? dt * (overviewMode ? 45 : move.run ? 31 : 15)
      : dt *
        (room ? 1 : move.stride || 1) *
        (p.z > 18 ? (move.run || travel ? 12 : 6.2) : move.run ? 7.7 : 4.55)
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
      if (h) {
        if (airspace(region, nextX, nextZ) && (h > 16 || nextZ > 0)) {
          p.x = nextX
          p.z = nextZ
        }
      } else if (allowed(nextX, nextZ)) {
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
    if (travel) marker.position.set(travel.x, 0.09 + elevationAt(travel.x, travel.z), travel.z)
    p.y =
      0.064 +
      h +
      elevationAt(p.x, p.z) +
      (1 - air) * Math.max(0, 1.5 - p.z) * 0.414 * (Math.abs(p.x) < 2.73 ? 1 : 0)
    jewel.position.y = 1.12 + elevationAt(jewel.position.x, jewel.position.z) + Math.sin(time * 2.6) * 0.13
    jewel.rotation.y = time * 1.9
    animate(time, step, moved > 0.0001, air, flight.bank)
    if (room) {
      const dist = 5.7 * zoom
      const target = Math.max(0, Math.min(0.61, clearance(p, dist) - 0.38 - pitch))
      lift += (target - lift) * (1 - Math.exp(-dt * 9))
      const angle = Math.min(0.91, pitch + lift)
      const reach = dist * Math.cos(angle)
      camera.position.set(
        p.x + Math.sin(heading) * reach,
        Math.min(8.3, p.y + 1.336 + dist * Math.sin(angle + 0.12)),
        p.z + Math.cos(heading) * reach,
      )
      camera.position.y = Math.max(camera.position.y, elevationAt(camera.position.x,camera.position.z) + 0.84)
      camera.lookAt(p.x, p.y + 1.316, p.z)
      room.restorer?.update(time, p)
      room.lock?.update(time, dt, room.workshop?.state() ?? lockState)
      if (room.focused) {
        if (room.workshop) room.lock.view(camera, canvas.clientHeight)
        else lockView(camera, room.lockPoint, canvas.clientHeight)
        camera.position.y += room.plan.level(0,0)
      }
      camera.updateMatrixWorld()
      room.shell.update(p, camera)
      room.details.update(p, camera)
      if (room.dust) {
        room.dust.position.y = 0.065 * Math.sin(time * 2)
        room.dust.material.opacity = 0.72 + 0.25 * Math.sin(time * 3)
      }
      room.media?.update(time)
      renderer.render(room.inside, camera)
      return
    }
    if (!overviewMode) stream(p)
    residents.length = 0
    if (!overviewMode)
      for (const [c, obj] of loaded) {
        obj.buildings.update(p)
        const active = c.group && h < 12 && Math.hypot(c.x - p.x, c.z - p.z) < 32
        if (active && !obj.festival) {
          obj.festival = streetLife(c, style)
          obj.ground.add(obj.festival.group)
        }
        if (obj.festival) {
          obj.festival.group.visible = !!active
          if (active) obj.festival.update(time, p, race?.court === c ? race.index : -1)
        }
        if (active) {
          if (!obj.locals) {
            obj.locals = createResidents(c, style)
            obj.ground.add(obj.locals.group)
          }
          obj.locals.update(time, p, (x, z) => valleyHeight(x, z, c.island))
          residents.push(...obj.locals.people)
        }
        if (obj.locals) obj.locals.group.visible = !!active
      }
    const marketNight = !atmosphere.manualTime && style === 'palace' ? T.MathUtils.smoothstep(p.z, 23, 40) : 0
    const night = overviewMode ? 0 : Math.max(marketNight, atmosphere.night)
    const cover = overviewMode ? 0 : atmosphere.overcast
    const twilight = 4 * night * (1 - night)
    weather.sunset(night, cover, twilight)
    updateOutdoorLight(night,cover)
    const centerCourt = meadowActive(atmosphere, h, overviewMode) && region?.at(p.x, p.z)
    swarm.visible = !!centerCourt?.group
    if(swarm.visible && swarm.userData.court!==centerCourt) {
      swarm.userData.court=centerCourt
      swarm.matrix.copy(courtPlane(centerCourt))
      swarm.matrixAutoUpdate=false
      swarm.matrix.multiply(swarmOffset.makeTranslation(centerCourt.x,0,centerCourt.z))
      swarm.matrixWorldNeedsUpdate=true
    }
    // Keep the directional shadow centred on the streamed patch rather than the horizon.
    const arc=(atmosphere.hour-12)*Math.PI/12
    const focus=sun.target.position
    sun.position.set(focus.x+23*Math.sin(arc),focus.y+15+11*Math.abs(Math.cos(arc)),focus.z+13)
    sun.color.setHex(climates[style].sun).lerp(sunsetColor,.64*twilight).lerp(moonColor,night)
    sun.intensity = (2.51 - night * 2.18) * (1 - cover * 0.6)
    ambient.color.copy(daySky).lerp(nightSky, night)
    ambient.intensity = 1.39 - 0.51 * night
    lamp.intensity = night * 16
    if (night) lamp.position.set(p.x + 1.4, p.y + 3, p.z + 1.3)
    hills.visible = !overviewMode && p.z < 120
    beacon.visible = overviewMode
    if (overviewMode && region) {
      const center = (region.end - 36) / 2
      const half = Math.max((region.end + 96) * 0.56, ((region.width + 66) * 0.54) / camera.aspect)
      const w = half * camera.aspect
      Object.assign(surveyCamera, { left: -w, right: w, top: half, bottom: -half })
      surveyCamera.position.set(0, 540, center + 96)
      surveyCamera.lookAt(0, 0, center)
      surveyCamera.updateProjectionMatrix()
      scene.fog.density = 0.00016
      town.group.visible = terrain.visible = true
      beacon.position.set(p.x, p.y + 1, p.z)
      weather.update(time, V(0, 0, center), surveyCamera, region)
      for (const [c, { ground, gate }] of loaded) {
        showProxy(c, true)
        ground.visible = gate.visible = false
      }
      renderer.render(scene, surveyCamera)
      for (const [c, { ground, gate }] of loaded) {
        showProxy(c, false)
        ground.visible = gate.visible = true
      }
      return
    }
    scene.fog.density =
      T.MathUtils.lerp(p.z > 27 ? 0.029 : 0.016, 0.008, view) +
      (atmosphere.weather === 'mist' ? 0.028 : 0.007) * cover * (1 - view)
    const dist = (camera.aspect < 1 ? 8.2 : 6.65) * zoom + air * (camera.aspect < 1 ? 9 : 6.4)
    const nearWall = Math.max(0, -Math.cos(heading)) * Math.max(0, 1 - p.z / 8)
    const framing = T.MathUtils.lerp(camera.aspect < 1 ? 0.339 : 0.291, 0.2, view)
    const target = Math.min(1.05, Math.max(pitch + nearWall * 0.94, clearance(p, dist) - framing))
    lift += (target - pitch - lift) * (1 - Math.exp(-dt * 10))
    const angle = T.MathUtils.lerp(
      pitch + lift,
      T.MathUtils.clamp(1.17 + pitch * 0.55 + aerialPitch, 0.06, 1.34),
      view,
    )
    const elev = angle + framing
    const offset = V(
      Math.sin(heading) * Math.cos(elev),
      Math.sin(elev),
      Math.cos(heading) * Math.cos(elev),
    ).multiplyScalar(dist * 1.16)
    // Raise the camera when the monument is behind the explorer.
    if (!h && offset.z < 0 && p.z + offset.z < 0.3)
      offset.multiplyScalar(Math.min(1, Math.max(0.54, (p.z + 0.25) / -offset.z)))
    camera.position.copy(p).add(offset)
    // Cut away a gate if it crosses the line between the lens and the explorer.
    for (const [c, { gate }] of loaded) {
      const t = (c.z - 16 - p.z) / (offset.z || 0.0001)
      const crossing = t >= 0 && t <= 1.12 && Math.abs(c.x - p.x - t * offset.x) < 4.2
      const under = Math.abs(c.z - 16 - p.z) < 1.25 && Math.abs(c.x - p.x) < 4.2
      gate.visible = h > 6 || (!crossing && !under)
    }
    camera.lookAt(p.x, p.y + offset.y - Math.hypot(offset.x, offset.z) * Math.tan(angle), p.z)
    camera.updateMatrixWorld()
    weather.update(time, p, camera, region)
    renderer.render(scene, camera)
  }
  return {
    scene,
    atmosphere,
    elevationAt,
    currentIsland: () => islandId,
    courtAt: (x, z) => region?.at(x, z) ?? null,
    passageShot(id) {
      return passageShot({ player, camera, scene, renderer, animate, weather, region, step }, id)
    },
    residents,
    gild,
    get restorer() {
      return room?.restorer
    },
    workshops,
    trigger(c) {
      loaded.get(c)?.festival?.trigger()
    },
    race(value) {
      race = value
    },
    get apparatus() {
      return room?.lock
    },
    get lock() {
      return room?.lockPoint
    },
    setLock({ rings, opened }) {
      lockState = { rings: [...rings], opened: !!opened }
    },
    focusLock,
    overview(islands, current) {
      chart ??= overview(renderer, islands, miniature)
      return chart(current)
    },
    treasure(point) {
      jewel.visible = !!point
      if (point) jewel.position.set(point.x, 1, point.z)
    },
    enter,
    get room() {
      return room?.c
    },
    arrive(x, z, angle = PI, hall = null) {
      if (hall) openRoom(hall)
      else closeRoom()
      if (!allowed(x, z)) return false
      travel = null
      route = []
      flight.reset()
      overviewMode = false
      aerialPitch = 0
      lastZ = NaN
      player.position.set(x, 0.064 + elevationAt(x, z), z)
      player.rotation.y = angle
      heading = angle
      pitch = room ? ({ science: -0.12, art: 0.02, history: 0.32, book: 0.035 }[room.plan.id] ?? 0.18) : z > 20 ? 0.18 : 0.084
      zoom = 1
      lift = 0
      if (!room) stream(player.position)
      return true
    },
    toggleSurvey() {
      if (flight.height && region) {
        overviewMode = !overviewMode
        if (!overviewMode) lastZ = NaN
      }
    },
    get surveying() {
      return overviewMode
    },
    get altitude() {
      return flight.height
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
      if (overviewMode) return
      heading -= dx * 0.005
      if (flight.height > 5) {
        aerialPitch = T.MathUtils.clamp(aerialPitch + dy * 0.004, -1.6, 0.3)
        return
      }
      pitch = T.MathUtils.clamp(pitch + dy * 0.003, room && room.plan.id === 'science' ? -0.24 : -0.025, 0.8)
    },
    zoomBy(d) {
      zoom = T.MathUtils.clamp(zoom + d, 0.68, 1.45)
    },
    cancel() {
      travel = null
    },
    navigate,
    pickStand(x, y) {
      if (!room) return null
      ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (2 * y) / innerHeight }, camera)
      const bounds = new T.Box3(),
        hit = V()
      let target = null,
        best = Infinity
      for (const c of [room.c]) {
        for (const e of c.items) {
          const floor = elevationAt(e.x, e.z)
          bounds.min.set(e.x - 0.71, floor, e.z - 0.71)
          bounds.max.set(e.x + 0.71, floor + 2.68, e.z + 0.71)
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
      if (room) {
        const hit = floorHit(room.c, ray.ray)
        if (hit && allowed(hit.x, hit.z)) navigate(hit.x, hit.z)
        return
      }
      // Refine the hit against the local surface as the ray crosses sloping courts.
      let p = player.position.clone()
      for (let i = 0; i < 7 && p; i++) {
        ground.constant = -elevationAt(p.x, p.z)
        const next = ray.ray.intersectPlane(ground, V())
        if (next && next.distanceTo(p) < 0.01) {
          p = next
          break
        }
        p = next
      }
      if (p && allowed(p.x, p.z) && p.distanceTo(player.position) < 65) navigate(p.x, p.z)
    },
    screen(x, y, z) {
      const v = V(x, y + elevationAt(x, z), z).project(camera)
      return { x: ((v.x + 1) * innerWidth) / 2, y: ((1 - v.y) * innerHeight) / 2, behind: v.z > 1 || v.z < 0 }
    },
  }
}

// The mainland connects to the old quay. Its geometry stays separate from streamed exhibits.
function causeway(model) {
  const color = climates[model].accent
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
function arcadeCabinet(g, rank) {
  const trim = [0xff528c, 0x38e3ed, 0xffb43e, 0xbb85ff][rank % 4]
  const body = 0x282148
  box(g, body, 0, 1.66, -0.12, 1.02, 1.32, 0.68)
  box(g, 0x0a112a, 0, 1.86, 0.23, 0.88, 0.61, 0.04)
  for (const s of [-1, 1]) {
    box(g, trim, 0.5 * s, 1.68, -0.08, 0.055, 1.36, 0.79)
    box(g, body, 0.53 * s, 1.76, -0.08, 0.02, 0.47, 0.47, Math.PI / 4)
  }
  box(g, trim, 0, 2.29, 0.04, 1.09, 0.16, 0.68)
  box(g, body, 0, 1.31, 0.3, 1.04, 0.38, 0.42)
  box(g, trim, 0, 1.49, 0.38, 1.08, 0.06, 0.41)
  cyl(g, ivory, -0.28, 1.6, 0.43, 0.019, 0.025, 0.18)
  rock(g, 0xf42d50, -0.28, 1.7, 0.43, 0.075, 0.075, 0.075)
  for (const i of [0, 1, 2]) cyl(g, [gold, ivory, 0xf42d50][i], 0.09 + i * 0.13, 1.54, 0.42, 0.05, 0.05, 0.04)
  // Small pixel mosaics share the hall's instanced geometry.
  const pixels = [[10, 31, 21, 14, 17], [10, 31, 31, 14, 4], [4, 14, 14, 31, 10], [14, 17, 21, 17, 14]]
  pixels[rank % 4].forEach((bits, row) => {
    for (let i = 0; i < 5; i++)
      if (bits & (1 << i)) box(g, row === 2 ? ivory : trim, (i - 2) * 0.1, 2.06 - row * 0.1, 0.26, 0.094, 0.094, 0.02)
  })
}
function displayPiece(e) {
  const g = group(e.x, 0.045 + standHeight(e), e.z)
  const ink = inks[e.cat] || blue
  g.rotation.y = e.x > e.court.x ? -2.8 : 2.8
  const accent = [gold, 0xebd9aa, 0x65c5bc, 0xff9957][e.rank % 4]
  box(g, 0xb88858, 0, 0.1, 0, 1.42, 0.21, 1.42)
  box(g, ivory, 0, 0.49, 0, 1.14, 0.69, 1.14)
  box(g, ink, 0, 0.77, 0, 1.19, 0.14, 1.19)
  box(g, stone, 0, 0.92, 0, 1.38, 0.16, 1.38)
  if (/游戏/.test(e.subName)) return arcadeCabinet(g, e.rank)
  if (displayKind(e) !== 'other') return
  if (/著名王朝/.test(e.subName)) {
    const enamel = [0x235b74, 0x8f2930, 0x266151, 0x493770][e.rank % 4]
    cyl(g, 0x472b21, 0, 1.1, 0, 0.51, 0.58, 0.19, 8)
    cyl(g, gold, 0, 1.21, 0, 0.49, 0.51, 0.045, 8)
    if (e.rank % 2) {
      rock(g, enamel, 0, 1.55, 0, 0.435, 0.41, 0.435)
      cyl(g, gold, 0, 1.41, 0, 0.49, 0.4, 0.32, 16)
      for (let n = 0; n < 8; n++) {
        const a = n * Math.PI / 4, x = 0.46 * Math.sin(a), z = 0.46 * Math.cos(a)
        cyl(g, gold, x, 1.7, z, 0.02, 0.14, 0.34, 5)
        rock(g, ivory, x, 1.88, z, 0.06, 0.06, 0.06)
        rock(g, enamel, x, 1.45, z, 0.069, 0.094, 0.069)
      }
      rock(g, gold, 0, 1.97, 0, 0.108, 0.108, 0.108)
    } else {
      cyl(g, gold, 0, 1.31, 0, 0.16, 0.34, 0.16)
      cyl(g, enamel, 0, 1.67, 0, 0.44, 0.16, 0.64, 16)
      for (const y of [1.56, 1.87, 2.01]) {
        const r = 0.19 + (y - 1.35) * 0.44
        cyl(g, gold, 0, y, 0, r, r, 0.053, 16)
      }
      for (const s of [-1, 1]) {
        rock(g, gold, s * 0.405, 1.77, 0, 0.19, 0.27, 0.068)
        rock(g, enamel, s * 0.405, 1.77, 0, 0.135, 0.19, 0.075)
      }
      cyl(g, 0x301c24, 0, 2.04, 0, 0.38, 0.38, 0.018)
    }
    return
  }
  if (/航空航天/.test(e.subName)) {
    const panel = 0x245394
    if (/空间站|卫星|望远镜|探测器|旅行者|空间实验室|天宫|哈勃/.test(e.name)) {
      cyl(g, gold, 0, 1.34, 0, 0.035, 0.065, 0.68)
      cyl(g, ivory, 0, 1.72, 0, 0.22, 0.22, 0.77, 12, Math.PI / 2)
      cyl(g, panel, 0, 1.72, 0.4, 0.15, 0.15, 0.04, 12, Math.PI / 2)
      box(g, gold, 0, 1.72, 0, 1.56, 0.06, 0.06)
      for (const s of [-1, 1]) {
        box(g, gold, s * 0.55, 1.72, 0, 0.5, 0.82, 0.05, -0.35)
        for (let j = -1; j <= 1; j++)
          box(g, panel, s * 0.55, 1.72 + j * 0.24, 0.035 - j * 0.088, 0.46, 0.23, 0.04, -0.35)
      }
    } else {
      cyl(g, panel, 0, 1.08, 0, 0.34, 0.45, 0.16)
      cyl(g, ivory, 0, 1.69, 0, 0.18, 0.18, 1.08)
      cyl(g, 0xd65935, 0, 2.4, 0, 0.01, 0.18, 0.36)
      for (const y of [1.36, 1.94, 2.17]) cyl(g, panel, 0, y, 0, 0.187, 0.187, 0.065)
      for (const s of [-1, 1]) {
        cyl(g, ivory, s * 0.27, 1.46, 0, 0.093, 0.093, 0.62)
        cyl(g, accent, s * 0.27, 1.88, 0, 0.01, 0.093, 0.22)
      }
    }
    return
  }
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
  } else if (/电影|影视|动漫|动画/.test(e.subName) || e.sub === 'movies' || e.sub === 'film-tv') {
    box(g, 0x173042, 0, 1.49, 0, 1.08, 0.79, 0.31)
    box(g, ink, 0, 1.51, 0.17, 0.9, 0.54, 0.04)
    for (const i of [-1, 0, 1]) box(g, ivory, i * 0.29, 1.91, 0, 0.14, 0.21, 0.36, 0, 0, -0.45)
    box(g, 0x273e52, 0, 2.13, 0, 1.19, 0.16, 0.31, 0, 0, 0.32)
    for (const s of [-1, 1]) box(g, ivory, s * 0.27, 1.5, 0.21, 0.085, 0.37, 0.03)
  } else if (/音乐|歌剧|舞蹈/.test(e.subName) || e.topic === '音乐') {
    for (const s of [-1, 1]) {
      rock(g, ink, 0.31 * s, 1.19 + 0.09 * s, 0, 0.245, 0.17, 0.195)
      box(g, ink, 0.31 * s + 0.14, 1.68 + 0.09 * s, 0, 0.09, 1, 0.13)
    }
    box(g, gold, 0.14, 2.11, 0, 0.75, 0.25, 0.16, 0, 0, 0.28)
  } else if (/人物|名人|科学家|领袖|作家|运动员|演员|学者|企业家|诗人|哲学/.test(e.subName)) {
    box(g, ink, 0, 1.18, 0, 0.83, 0.33, 0.61)
    const marble = e.rank % 3 === 1 ? stone : ivory
    shape(g, foliage, stone, 0, 1.51, 0, 0.49, 0.245, 0.292)
    cyl(g, marble, 0, 1.76, 0, 0.156, 0.21, 0.42)
    shape(g, foliage, marble, 0, 2, 0.01, 0.265, 0.335, 0.267)
    shape(g, foliage, tan, 0, 2.176, -0.036, 0.29, 0.226, 0.276)
    for (const s of [-1, 1]) {
      rock(g, stone, 0.252 * s, 1.974, 0, 0.047, 0.083, 0.056)
      rock(g, stone, 0.103 * s, 2.05, 0.242, 0.086, 0.021, 0.038, 0, 0, s * 0.12)
      rock(g, tan, 0.103 * s, 2.006, 0.249, 0.052, 0.016, 0.023)
      shape(g, foliage, marble, 0.17 * s, 1.55, 0.212, 0.063, 0.26, 0.049, 0, 0, -s * 0.85)
    }
    rock(g, marble, 0, 1.963, 0.27, 0.037, 0.078, 0.058)
    rock(g, stone, 0, 1.88, 0.255, 0.066, 0.017, 0.015)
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
  ctx.fillText(c.group.subName, 256, 45, 460)
  if (c.districtTitle) {
    ctx.font = 'bold 25px Microsoft YaHei, sans-serif'
    ctx.fillStyle = '#e8bd70'
    ctx.fillText(c.range + ' · ' + c.address, 256, 79, 460)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const plate = new T.Mesh(new T.PlaneGeometry(4.08, 0.765), new T.MeshBasicMaterial({ map: texture }))
  plate.rotation.y = PI
  plate.position.set(c.x, 4.28, c.z - 16.92)
  gate.add(plate)
}
function gateway({ x, z, group }, model) {
  const color = climates[model].accent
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

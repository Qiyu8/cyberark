import { hasStalls } from './town-themes.js'
import { buildLandmark } from './town-landmarks.js'
import { cartPoint } from './districts.js'
import * as T from '../vendor/three.module.min.js'
import { entrances } from './rank-towns.js'
import { valleyHeight } from './town-valleys.js'

// Stay on paved streets and use the bridges, even where the river changes bank.
export function trail(c) {
  const seed = Number(c.address.slice(1))
  const flip = seed % 2 ? 1 : -1
  const first = seed % 3 === 0 ? 12 : 9
  const last = seed % 4 === 0 ? 13 : 9
  return [
    { x: c.x - first * flip, z: c.z, name: '石桥广场' },
    { x: c.x, z: c.z + (seed % 5 === 0 ? 13 : 8), name: '彩旗长街' },
    { x: c.x + last * flip, z: c.z, name: '河岸广场' },
    { ...entrances(c)[6], name: entrances(c)[6].title },
  ]
}

const ring = new T.TorusGeometry(1, 0.058, 8, 48)
const gem = new T.OctahedronGeometry(1)
const orb = new T.SphereGeometry(1, 14, 10)
const basket = new T.CylinderGeometry(0.38, 0.3, 0.49, 9)
const rod = new T.BoxGeometry()
const sun = new T.MeshBasicMaterial({ color: 0xffdc62 })
const mint = new T.MeshBasicMaterial({ color: 0x74fff4 })
const fabric = new T.MeshStandardMaterial({ flatShading: true })
const rope = new T.MeshLambertMaterial({ color: 0x91532d })
const wing = new T.MeshLambertMaterial({ color: 0xffedbc })
const islandColors = {
  temple: 0x3380b3,
  pyramid: 0x228c85,
  palace: 0xc44232,
  tower: 0xc04261,
  arena: 0xd67927,
}
const leaves = new T.DodecahedronGeometry(1, 0)
const axle = new T.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2)
const paint = new T.MeshLambertMaterial({ flatShading: true })
function square(c, model, group, seed) {
  const batches = new Map()
  const transform = new T.Object3D()
  function add(geo, color, x, y, z, w, h, d, tilt = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(tilt, 0, 0)
    transform.updateMatrix()
    if (!batches.has(geo)) batches.set(geo, [])
    batches.get(geo).push([transform.matrix.clone(), color])
  }
  const wood = 0x763e22,
    gold = 0xfaba48,
    cream = 0xffedbf
  const { x, z } = cartPoint(c)
  const tint = [0xb03d38, 0x187676, 0xbd5237, 0x484982][seed % 4]
  const base = valleyHeight(x, z, c.island)
  for (const side of [-1, 1]) {
    for (const face of [-1, 1]) {
      add(rod, wood, x + side * 0.94, base + 1.47, z + face * 0.39, 0.074, 2.28, 0.074)
      add(axle, wood, x + side * 0.76, base + 0.305, z + face * 0.485, 0.313, 0.313, 0.128)
      add(axle, gold, x + side * 0.76, base + 0.305, z + face * 0.56, 0.117, 0.117, 0.036)
      add(rod, cream, x + side * 0.76, base + 0.305, z + face * 0.554, 0.47, 0.034, 0.024)
    }
    add(rod, wood, x, base + 0.805, z + side * 0.42, 2.14, 0.32, 0.08)
    add(rod, gold, x, base + 0.982, z + side * 0.43, 2.19, 0.05, 0.1)
    for (let i = -4; i <= 4; i++) {
      const dye = i % 2 ? cream : tint
      add(rod, dye, x + i * 0.276, base + 2.48, z + side * 0.34, 0.278, 0.085, 0.76, side * 0.34)
      add(rod, dye, x + i * 0.276, base + 2.24, z + side * 0.69, 0.278, 0.24, 0.073)
      add(leaves, dye, x + i * 0.276, base + 2.12, z + side * 0.69, 0.15, 0.105, 0.051)
    }
  }
  add(rod, wood, x, base + 0.656, z, 2.1, 0.25, 0.86)
  add(rod, 0xcc8952, x, base + 0.92, z, 2, 0.11, 0.84)
  for (let i = -4; i <= 4; i++)
    for (let j = -1; j <= 1; j++) {
      const dye = [0xec4634, 0xffae25, 0x94bf49][Math.floor((i + 4) / 3)]
      add(leaves, dye, x + i * 0.21, base + 1.08, z + 0.217 * j, 0.124, 0.122, 0.122)
      if (!j) add(leaves, dye, x + i * 0.21, base + 1.25, z, 0.113, 0.11, 0.113)
    }
  const colors = {
    temple: [0x61854a, 0x91b649],
    pyramid: [0x347557, 0x73a849],
    tower: [0xba5e6d, 0xffad97],
    palace: [0x327957, 0x6c9c4b],
    arena: [0x346942, 0x699153],
  }[model]
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const a = c.x + side * 10,
        b = c.z + end * 4.6,
        y = valleyHeight(a, b, c.island)
      if (!hasStalls(c)) {
        const h = 2.2 + ((seed + side + end) % 4) * 0.18
        add(rod, wood, a, y + h / 2, b, 0.29, h, 0.29)
        for (let j = 0; j < 5; j++) {
          const angle = (j * Math.PI) / 2
          const tall = model === 'arena' || (model === 'temple' && side > 0)
          const width = tall ? 0.47 : 1.04
          add(
            leaves,
            colors[+(j === 4 || j === 1)],
            a + (j === 4 ? 0 : Math.cos(angle) * width * 0.73),
            y + h + (j === 4 ? 0.87 : 0),
            b + (j === 4 ? 0 : Math.sin(angle) * width * 0.73),
            width,
            tall ? 1.61 : 1.04,
            width,
          )
        }
      }
      const u = c.x + side * 2.25,
        v = c.z + end * 6.6
      add(rod, 0x263d3b, u, 1.22, v, 0.094, 2.51, 0.094)
      add(rod, tint, u, 2.34, v, 0.36, 0.096, 0.36)
      add(rod, cream, u, 2.6, v, 0.28, 0.42, 0.28)
      add(rod, tint, u, 2.85, v, 0.41, 0.1, 0.41)
      add(leaves, gold, u, 2.97, v, 0.116, 0.15, 0.116)
      add(rod, 0x304147, u, 0.23, v, 0.27, 0.52, 0.27)
    }
  }
  const parts = []
  for (const [geo, items] of batches) {
    const m = new T.InstancedMesh(geo, paint, items.length)
    items.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix)
      m.setColorAt(i, new T.Color(color))
    })
    m.castShadow = true
    m.receiveShadow = true
    group.add(m)
    parts.push(m)
  }
  return () => parts.forEach((m) => m.dispose())
}
export function streetLife(c, model) {
  const group = new T.Group()
  const balloon = new T.Group()
  group.add(balloon)
  function mesh(parent, geo, mat, x, y, z, w, h, d) {
    const piece = new T.Mesh(geo, mat)
    piece.position.set(x, y, z)
    piece.scale.set(w, h, d)
    parent.add(piece)
    return piece
  }
  const seed = Number(c.address.slice(1))
  // A striped festival balloon orbits the squares without getting in the walking path.
  const color = islandColors[model]
  const cloth = new T.InstancedMesh(orb, fabric, 12)
  const matrix = new T.Object3D()
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    matrix.position.set(Math.sin(a) * 0.68, 1.96, Math.cos(a) * 0.68)
    matrix.rotation.y = a
    matrix.scale.set(0.411, 1.24, 0.515)
    matrix.updateMatrix()
    cloth.setMatrixAt(i, matrix.matrix)
    cloth.setColorAt(i, new T.Color(i % 2 ? color : 0xffedb5))
  }
  balloon.add(cloth)
  mesh(balloon, orb, wing, 0, 1.98, 0, 1.04, 1.25, 1.04)
  mesh(balloon, basket, rope, 0, 0, 0, 1, 1, 1)
  mesh(balloon, basket, sun, 0, 0.22, 0, 1, 0.12, 1)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) mesh(balloon, rod, rope, i * 0.23, 0.7, j * 0.23, 0.03, 1.24, 0.03)
  const light = new T.Group()
  group.add(light)
  mesh(light, ring, sun, 0, 0, 0, 0.98, 0.98, 0.98)
  const spin = mesh(light, gem, mint, 0, 0, 0, 0.26, 0.44, 0.26)
  const stars = new T.InstancedMesh(gem, sun, 12)
  light.add(stars)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    matrix.rotation.set(0, 0, a)
    matrix.position.set(Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0)
    matrix.scale.set(0.06, 0.06, 0.06)
    matrix.updateMatrix()
    stars.setMatrixAt(i, matrix.matrix)
  }
  const feature = buildLandmark(c)
  group.add(feature.group)
  balloon.visible = model === 'pyramid' && seed % 3 === 1
  const releaseSquare = square(c, model, group, seed)
  const route = trail(c)
  return {
    group,
    trigger: feature.trigger,
    update(time, p, stage) {
      feature.update(time, p)
      balloon.position.set(
        c.x + Math.cos(time * 0.086 + seed) * 7,
        6.7 + Math.sin(time * 0.68 + seed) * 0.58,
        c.z + Math.sin(time * 0.086 + seed) * 6,
      )
      balloon.rotation.set(0, time * 0.08, 0.055 * Math.sin(time * 0.85))
      const target = route[stage]
      light.visible = !!target
      if (!target) return
      light.position.set(target.x, 1.34 + valleyHeight(target.x, target.z, c.island), target.z)
      light.rotation.y = Math.atan2(p.x - target.x, p.z - target.z)
      stars.rotation.z = time * 0.57
      spin.position.y = 0.16 * Math.sin(time * 3)
      spin.rotation.y = time * 2.6
    },
    dispose() {
      group.removeFromParent()
      releaseSquare()
      feature.dispose()
      cloth.dispose()
      stars.dispose()
    },
  }
}

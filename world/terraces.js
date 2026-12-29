import * as T from '../vendor/three.module.min.js'
import { SIZE, SHORE } from './districts.js'

// Piecewise linear contributions on each axis keep every court planar and
// adjacent edges coincident, including at the transition to the bridge.
function bank(x) {
  const u = Math.max(0, Math.abs(x) - SIZE / 2)
  return (1 - Math.cos(u * 0.024)) * 2.65 + (1 - Math.cos(u * 0.051)) * 1.1
}
function rise(z, id) {
  const u = z - SHORE
  if (id === 'giza') return 5.8 * (1 - Math.cos(u * 0.038)) + 2.7 * (1 - Math.cos(u * 0.017))
  if (id === 'paris' || id === 'beijing') return 0.45 * (1 - Math.cos(u * 0.033))
  return (1 - Math.cos(u * 0.036)) * 2.4 + (1 - Math.cos(u * 0.018)) * 2.3
}
export function courtPlane({ x, z, island }) {
  const west = bank(x - SIZE / 2),
    east = bank(x + SIZE / 2),
    north = rise(z - SIZE / 2, island),
    south = rise(z + SIZE / 2, island)
  const dx = (east - west) / SIZE,
    dz = (south - north) / SIZE
  return new T.Matrix4().set(
    1,
    0,
    0,
    0,
    dx,
    1,
    dz,
    (west + east + north + south) * 0.5 - x * dx - z * dz,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
  )
}
export function campusHeight(region, x, z) {
  if (!region || z < SHORE) return 0
  x = Math.min(region.width / 2, Math.max(-region.width / 2, x))
  z = Math.min(region.end, z)
  const a = (Math.floor(x / SIZE + 0.5) - 0.5) * SIZE,
    b = SHORE + Math.floor((z - SHORE) / SIZE) * SIZE
  return (
    bank(a) +
    ((bank(a + SIZE) - bank(a)) * (x - a)) / SIZE +
    rise(b, region.id) +
    ((rise(b + SIZE, region.id) - rise(b, region.id)) * (z - b)) / SIZE
  )
}

// Sweep a rolling strip round the exhibition gardens. Its inner edge is buried
// in the walks, while coves and headlands break the rectangular outer outline.
export function coastline(region, theme) {
  const positions = [],
    colors = [],
    indices = []
  const details = [],
    local = new T.Object3D()
  let seed = 173
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function detail(x, y, z, w, h, d, color) {
    local.position.set(x, y, z)
    local.scale.set(w, h, d)
    local.rotation.set(rand() * 0.24, rand() * 6, rand() * 0.19)
    local.updateMatrix()
    details.push([local.matrix.clone(), color])
  }
  const half = region.width / 2
  const meadow = new T.Color(theme.lawn),
    beach = new T.Color(theme.paving[1]),
    cliff = new T.Color(0x876952)
  const sideSteps = 12,
    segments = 8
  let column = 0
  function section(x, z, a) {
    const nx = Math.cos(a),
      nz = Math.sin(a)
    const phase = 0.067 * x + 0.043 * z + 1.57 * nx + 0.46 * nz
    const bridge = z === SHORE ? T.MathUtils.smoothstep(Math.abs(x), 3, 38) : 1
    const breadth =
      (14 + 6 * Math.sin(phase) + 3 * Math.cos(phase * 2.6) + 1.7 * Math.sin(phase * 7)) * bridge
    const level = campusHeight(region, x, z)
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        r = t * breadth
      const crest = Math.sin(t * Math.PI) * (0.32 + 0.13 * Math.sin(phase * 4)) * breadth
      const height = level - 0.16 + crest - (level + 2.85) * T.MathUtils.smoothstep(t, 0.37, 1)
      positions.push(x + nx * r, height, z + nz * r)
      const color = meadow
        .clone()
        .lerp(cliff, T.MathUtils.smoothstep(t, 0.24, 0.75))
        .lerp(beach, T.MathUtils.smoothstep(t, 0.71, 0.95))
      color.multiplyScalar(0.77 + 0.15 * Math.sin(phase * 2 + t * 9) + 0.09 * Math.sin(phase * 17 - t * 7))
      colors.push(color.r, color.g, color.b)
      if (breadth > 2 && i === 6) {
        const w = 1 + rand() * 2.1
        detail(
          x + nx * r,
          height - 0.56,
          z + nz * r,
          w,
          w * 0.7,
          w * 0.77,
          cliff.clone().lerp(beach, rand() * 0.72),
        )
      }
      if (i === 3 && breadth > 5 && rand() < 0.67) {
        const bx = x + nx * r,
          bz = z + nz * r
        const dry = theme.lawn === 0xeab967
        const shade = dry ? 0x8b9134 : theme.lawn === 0x95a34a ? 0xcc7027 : 0x457338
        const h = dry ? 0.4 + rand() * 0.7 : 1.3 + rand() * 2.9
        for (let j = 0; j < 4; j++) {
          const tone = new T.Color(shade).lerp(meadow, rand() * 0.53)
          detail(
            bx + rand() * 2 - 1,
            height + h * 0.36,
            bz + rand() * 2 - 1,
            1.4,
            h * 0.75 + rand() * 0.5,
            1.45,
            tone,
          )
        }
      }
      const k = positions.length / 3 - 1
      if (i && column) indices.push(k - 1, k, k - segments - 1, k - 1, k - segments - 1, k - segments - 2)
    }
    column++
  }
  const corners = [
    [-half, SHORE],
    [half, SHORE],
    [half, region.end],
    [-half, region.end],
  ]
  corners.forEach(([x, z], j) => {
    const [u, v] = corners[(j + 1) % 4]
    const angle = ((j - 1) * Math.PI) / 2
    const n = Math.round(Math.hypot(u - x, v - z) / SIZE) * sideSteps
    for (let i = 0; i <= n; i++) section(x + ((u - x) * i) / n, z + ((v - z) * i) / n, angle)
    for (let i = 1; i < 12; i++) section(u, v, angle + (i * Math.PI) / 24)
  })
  section(-half, SHORE, -Math.PI / 2)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(
    geometry,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true }),
  )
  const rocks = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshLambertMaterial({ flatShading: true }),
    details.length,
  )
  details.forEach(([matrix, color], i) => {
    rocks.setMatrixAt(i, matrix)
    rocks.setColorAt(i, color)
  })
  mesh.add(rocks)
  mesh.dispose = () => {
    rocks.dispose()
    rocks.geometry.dispose()
    rocks.material.dispose()
    geometry.dispose()
    mesh.material.dispose()
    mesh.removeFromParent()
  }
  mesh.receiveShadow = true
  return mesh
}

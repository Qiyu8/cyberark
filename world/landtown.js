import * as T from '../vendor/three.module.min.js'
import { passingClouds } from './outdoor-light.js'
import { climates } from './island-climates.js'
import { noiseMap, stoneFinish } from './surfaces.js'

const { sin, cos, abs, max, min, hypot, PI } = Math
const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b)
const color = (hex) => new T.Color(hex)
const profiles = {
  temple: {
    phase: 0.3,
    relief: 1.12,
    earth: 0xb1987c,
    rock: 0xd8ba8d,
    scrub: 0x557433,
    walls: [0xf9efdb, 0xfff8ef, 0xe8dec3],
    roof: 0x266fbc,
  },
  palace: {
    phase: 2.6,
    relief: 1.26,
    earth: 0x856358,
    rock: 0xa79c8f,
    scrub: 0x2e714a,
    walls: [0xb3382c, 0xe0d6b3, 0xeacdb0],
    roof: 0x245354,
  },
  pyramid: {
    phase: 1.7,
    relief: 1.38,
    earth: 0xb36e40,
    rock: 0xdf9e5c,
    scrub: 0xc9914e,
    walls: [0xd9a267, 0xedd09b, 0xe6b47d],
    roof: 0x985332,
  },
  arena: {
    phase: 4.6,
    relief: 0.98,
    earth: 0x996d5a,
    rock: 0xca9978,
    scrub: 0x556638,
    walls: [0xf1b68a, 0xf4d8a5, 0xd38c61],
    roof: 0xb95330,
  },
  tower: {
    phase: 6.3,
    relief: 0.91,
    earth: 0x927060,
    rock: 0xc2b5a0,
    scrub: 0x4b7039,
    walls: [0xe4c6a1, 0xf7e0c5, 0xe7d9c1],
    roof: 0x445165,
  },
}

// Keep the processional paving, exhibition plinths and causeway at their original levels.
export function groundHeight(model, x, z) {
  if (z >= 18) return 0
  if (shore(x, z) > 4.8) return 0
  const q = profiles[model]
  const u = abs(x)
  const verge =
    smooth(2.68, 5.9, abs(x - 0.48 * sin((z - 1) * 0.57))) * smooth(5, 7.3, z) * (1 - smooth(15, 18, z))
  const slopes = smooth(7.9, 12.1, u) * (1 - smooth(-0.4, 1.5, z)) + smooth(9.6, 12.7, u) * smooth(1.5, 3, z)
  const rear = smooth(12.5, 16, -z)
  const a = q.phase
  const folds =
    0.63 + 0.2 * cos(x * 0.73 + a + sin(z * 0.5)) + 0.14 * sin(z * 1.13 + a) + 0.055 * cos(2.4 * x + z * 0.75)
  return q.relief * folds * max(0.78 * verge, 1.65 * slopes, 2.05 * rear)
}
function shore(x, z) {
  return min(hypot(x, z + 4) - 15, hypot(x, z - 8) - 7.7, hypot(x, z - 14) - 6.6)
}

// A shared height field for the beaches and the outlying headlands.
function ground(group, model, material) {
  const p = profiles[model],
    theme = climates[model]
  const xyz = [],
    tints = [],
    indices = []
  function patch(cx, cz, rx, rz, n, m, sample) {
    const start = xyz.length / 3
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const x = cx + ((2 * j) / n - 1) * rx,
          z = cz + ((2 * i) / m - 1) * rz
        const [y, d] = sample(x, z)
        const a = p.phase
        const grain =
          sin(x * 1.2 + a) * cos(z * 0.96) + 0.5 * cos(z * 2.6 + x * 1.4) + 0.28 * sin(x * 7 + z * 4)
        const lawn = color(theme.lawn).lerp(color(p.scrub), 0.49 + grain * 0.19)
        const stone = color(p.rock).lerp(color(p.earth), 0.38 + 0.26 * sin(y * 6 + x * 0.53 + z * 0.31))
        const result = lawn
          .lerp(stone, smooth(0.08, 0.62, d + 0.11 * grain))
          .lerp(color(theme.paving[1]), smooth(-1.05, -0.55, -y - 1.67) * 0.6)
        xyz.push(x, y, z)
        tints.push(...result.multiplyScalar(1 + grain * 0.063).toArray())
        const k = start + i * (n + 1) + j
        if (i && j && max(y, xyz[(k - 1) * 3 + 1], xyz[(k - n - 1) * 3 + 1], xyz[(k - n - 2) * 3 + 1]) > -2.1)
          indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
  }
  patch(0, 1, 21, 26, 158, 196, (x, z) => {
    const d = shore(x, z),
      w =
        sin(x * 0.81 + z * 0.52 + p.phase) * 0.35 +
        cos(z * 1.47 - x * 0.32) * 0.24 +
        sin(x * 3.53 + z * 2.02) * 0.082
    const extension = (0.73 + w * 0.7) * (1 - smooth(15, 19, z))
    const offset = d - extension
    const face = smooth(-0.15, 1.8 + w, offset)
    const height = groundHeight(model, x, z)
    const bank = smooth(-0.52, 0.45, d) * (1 - smooth(15, 19, z))
    const y =
      height - 0.009 + 0.19 * bank + face * (0.22 * w - 1.43 - height) - 1.44 * smooth(1.1, 3.41 + w, offset)
    return [y, offset + 0.17]
  })
  for (const cap of caps) {
    const { x, z, r, h } = cap
    patch(x, z, r * 1.38, r * 1.38, 56, 56, (xx, zz) => {
      const d = hypot(xx - x, zz - z) / r
      const irregular =
        sin(xx * 0.7 + zz * 0.4) * 0.066 + 0.05 * cos(zz * 1.14) + 0.023 * sin(xx * 3 + zz * 2)
      const y =
        -2.75 +
        (h + 2.75) * (1 - smooth(0.28, 1.09, d + irregular)) +
        0.53 * sin(xx * 1.37 + zz * 0.41) * min(1, d)
      return [y, (d - 0.64 + irregular) * 2]
    })
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  mesh.receiveShadow = true
  group.add(mesh)
}
const caps = [
  { x: -14, z: -27.5, r: 10.8, h: 7.2, angle: 0.34 },
  { x: 22.3, z: 3.8, r: 7, h: 2.3, angle: -1.19 },
  { x: -23.5, z: 6.5, r: 8, h: 3.36, angle: 1.35 },
]
export function buildLandscape(scene, model) {
  const group = new T.Group()
  group.name = 'Coastal relief and settlements'
  const p = profiles[model]
  let seed = 33 + Math.round(p.phase * 300)
  function rnd() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const land = new T.MeshLambertMaterial({ vertexColors: true })
  land.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: noiseMap() }
    s.vertexShader =
      'varying vec3 terrainPos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nterrainPos=position;')
    s.fragmentShader =
      'uniform sampler2D grit; varying vec3 terrainPos;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 uvLand=terrainPos.xz+terrainPos.y*vec2(.16,.59);
    vec3 n=texture2D(grit,uvLand*.092).rgb-.5;
    diffuseColor.rgb*=1.+dot(n,vec3(.36,.21,.23))+.31*(texture2D(grit,uvLand*.013).r-.5);
  `,
      )
  }
  passingClouds(land)
  ground(group, model, land)
  const town = new T.MeshLambertMaterial()
  stoneFinish(town)
  passingClouds(town)
  const block = new T.BoxGeometry(),
    dome = new T.SphereGeometry(1, 12, 6, 0, 2 * PI, 0, PI / 2)
  const taper = new T.CylinderGeometry(0.24, 1, 1, 4).rotateY(PI * 0.25)
  const stone = new T.IcosahedronGeometry(1),
    meshes = new Map()
  const dummy = new T.Object3D()
  let ox = 0,
    oz = 0,
    angle = 0
  function add(geo, tint, x, y, z, w, h, d, ry = 0) {
    const u = cos(angle),
      v = sin(angle)
    dummy.position.set(ox + u * x + v * z, y, oz - v * x + u * z)
    dummy.rotation.set(0, angle + ry, 0)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    if (!meshes.has(geo)) meshes.set(geo, [])
    meshes.get(geo).push([dummy.matrix.clone(), color(tint)])
  }
  const box = (...args) => add(block, ...args)
  const sand = model === 'pyramid',
    china = model === 'palace',
    paris = model === 'tower',
    rome = model === 'arena',
    greek = model === 'temple'
  // Break the round footprint with shelves of outcropping stone and beach cobbles.
  for (let i = 0; i < 330; i++) {
    const a = i * 2.39996,
      r = i % 3 === 0 ? 15 : i % 3 === 1 ? 7.7 : 6.6,
      center = i % 3 === 0 ? -4 : i % 3 === 1 ? 8 : 14
    const x = sin(a) * (r + 1 + rnd() * 2),
      z = center + cos(a) * (r + 1 + rnd() * 2)
    if (shore(x, z) < 0.8 || z > 17.5) continue
    const size = 0.24 + rnd() ** 2 * 1.16
    add(
      stone,
      rnd() < 0.47 ? p.rock : p.earth,
      x,
      -1.83 + size * 0.26,
      z,
      size,
      size * (0.49 + rnd() * 0.79),
      size * 0.79,
      a,
    )
  }
  for (const cap of caps) {
    ox = cap.x
    oz = cap.z
    angle = cap.angle
    const footprints = []
    const big = cap === caps[0]
    const scale = cap.r * 0.27
    for (let j = -1; j <= (big ? 2 : 1); j++) {
      for (let i = -2; i <= 2; i++) {
        if (hypot(i, j) > 2.3 || (j === 2 && i === 0) || (!big && rnd() < 0.2)) continue
        const x = (i + rnd() * 0.22 - 0.11) * scale,
          z = (j + rnd() * 0.21 - 0.1) * scale
        const w = scale * (0.64 + rnd() * 0.3),
          d = scale * 0.75
        const floor = cap.h * (1 - 0.17 * max(0, hypot(i, j) - 1) ** 2) + 0.09 + rnd() * 0.38
        const stories = (paris ? 3 : 1) + Number(j <= 0) + Number(rnd() > 0.63)
        const h = stories * 1.14
        const wall = p.walls[Math.floor(rnd() * p.walls.length)]
        const trim = greek ? 0x2c6391 : china ? 0x862d1a : sand ? 0x487474 : 0x423f3c
        const ivory = 0xffe3bb
        const crown = floor + h
        footprints.push({ x, z, w, d })
        box(p.earth, x, (floor - 2) * 0.5, z, w + 0.18, floor + 2, d + 0.18)
        box(wall, x, floor + h * 0.5, z, w, h, d)
        box(ivory, x, crown, z, w + 0.14, 0.13, d + 0.14)
        for (let l = 0; l < stories; l++) {
          const y = floor + l * 1.14 + 0.53
          for (const s of [-1, 1]) {
            const door = !l && s === 1
            box(trim, x + s * w * 0.225, door ? y - 0.09 : y, z + d * 0.5, w * 0.17, door ? 0.91 : 0.5, 0.092)
            box(trim, x + s * w * 0.5, y, z, 0.05, 0.49, d * 0.21)
            if (paris || china)
              box(ivory, x + s * w * 0.225, y - 0.29, z + d * 0.5 + 0.04, w * 0.24, 0.07, 0.13)
          }
          if (paris) box(0x604a39, x, y - 0.23, z + d * 0.5 + 0.11, w * 0.9, 0.065, 0.08)
        }
        if (big && !i && !j) {
          // A distinctive silhouette at the crest of the old town.
          if (sand) {
            add(taper, 0xc7883d, x, crown + 2.57, z, 1.46, 5.15, 1.46)
            add(taper, 0xfdb233, x, crown + 5.46, z, 0.38, 0.64, 0.38)
          } else {
            const levels = china ? 3 : 2
            for (let k = 0; k < levels; k++) {
              const span = 2.04 - 0.31 * k,
                base = crown + 2.18 * k
              box(wall, x, base + 1.09, z, span, 2.18, span)
              for (const u of [-1, 1]) {
                box(trim, x + u * span * 0.5, base + 1, z, 0.06, 1.22, 0.55)
                box(trim, x, base + 1, z + u * span * 0.5, 0.55, 1.22, 0.06)
              }
              box(china ? 0xffbe39 : ivory, x, base + 1.85, z, span + 0.24, 0.15, span + 0.24)
              if (china) add(taper, p.roof, x, base + 2.21, z, span * 1.31, 0.85, span * 1.31)
            }
            const y = crown + levels * 2.18
            if (greek) add(dome, p.roof, x, y, z, 1.09, 1.47, 1.09)
            else if (!china) add(taper, p.roof, x, y + 1.18, z, 1.81, 2.36, 1.81)
            box(0xffbe43, x, y + (china ? 0.61 : 1.87), z, 0.092, 2.23, 0.092)
            if (!china) box(0xffbe43, x, y + 2.61, z, 0.82, 0.09, 0.09)
          }
        } else if (china || paris || rome) {
          const k = china ? 1.85 : 1.56
          const hRoof = paris ? 1.05 : china ? 0.84 : 0.69
          add(taper, p.roof, x, crown + hRoof * 0.5, z, w * k * 0.5, hRoof, d * k * 0.5)
          box(china ? 0xe6ae4b : p.roof, x, crown + hRoof, z, w * 0.42, 0.105, d * 0.17)
          if (paris) box(0xa04d32, x + w * 0.32, crown + 0.65, z, w * 0.11, 1.13, d * 0.17)
          if (china)
            for (const s of [-1, 1])
              box(0xc4391e, x + s * 0.45 * w, floor + h * 0.5, z + d * 0.51, 0.115, h, 0.11)
        } else if (greek && rnd() < 0.52) {
          add(dome, p.roof, x, crown + 0.04, z, w * 0.51, w * 0.54, d * 0.5)
        } else {
          for (const s of [-1, 1]) {
            box(wall, x + s * 0.48 * w, crown + 0.14, z, 0.11, 0.26, d)
            box(wall, x, crown + 0.14, z + s * 0.48 * d, w, 0.26, 0.11)
          }
          if (sand) box(p.roof, x, crown - 0.2, z + d * 0.52, w * 0.88, 0.11, 0.16)
        }
      }
    }
    // Narrow, descending harbour steps between the two nearest rows.
    if (big)
      for (let i = 0; i < 35; i++) {
        const y = cap.h - ((cap.h + 1.9) * i) / 35
        box(0xe4c59d, 0, (y - 2) * 0.5, scale * 1.43 + i * 0.28, 1.43, y + 2, 0.3)
      }
    for (let k = 0; k < 35; k++) {
      const a = k * 2.4,
        r = cap.r * (0.6 + 0.18 * rnd())
      const x = r * sin(a),
        z = r * cos(a)
      if (abs(x) < 1 && z > 0) continue
      const y = cap.h * (1 - smooth(0.31, 1.04, r / cap.r))
      const h = 0.92 + rnd() * 2.44
      if (footprints.some((b) => abs(x - b.x) < b.w * 0.5 + 0.4 && abs(z - b.z) < b.d * 0.5 + 0.4)) continue
      box(0x6c4631, x, (y - 1) * 0.5, z, 0.12, y + 3, 0.12)
      if (!sand)
        add(
          stone,
          china && k % 2 === 1 ? 0xe09ba1 : rome ? 0x365037 : 0x4c7244,
          x,
          y + h * 0.54,
          z,
          0.38,
          h * 0.62,
          0.44,
          a,
        )
      else for (let i = 0; i < 4; i++) add(stone, 0x718539, x, y + 0.9, z, 0.85, 0.12, 0.23, i * 0.78)
    }
  }
  for (const [geo, items] of meshes) {
    const mesh = new T.InstancedMesh(geo, town, items.length)
    items.forEach(([mat, tint], i) => {
      mesh.setMatrixAt(i, mat)
      mesh.setColorAt(i, tint)
    })
    mesh.receiveShadow = true
    group.add(mesh)
  }
  scene.add(group)
  return {
    group,
    dispose() {
      group.removeFromParent()
      for (const child of group.children)
        if (child.isInstancedMesh) child.dispose()
        else child.geometry.dispose()
      for (const geo of [block, taper, dome, stone]) geo.dispose()
      land.dispose()
      town.dispose()
    },
  }
}

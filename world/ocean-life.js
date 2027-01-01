import * as T from '../vendor/three.module.min.js'
import { reefFloor } from './reef-space.js'

export const leviathans = ['蓝鲸', '鲸鲨']

// Longitudinal sections from snout to tail stock, in local metres.
export function giantGeometry(shark) {
  const points = [],
    colors = [],
    triangles = []
  const color = new T.Color()
  function vertex(x, y, z, c, shade = 1) {
    points.push(x, y, z)
    color.setHex(c).multiplyScalar(shade)
    colors.push(color.r, color.g, color.b)
    return points.length / 3 - 1
  }
  const hide = shark ? 0x23516a : 0x417798,
    belly = 0xc4e3df
  const widths = shark
    ? [0.69, 0.94, 1, 0.99, 0.91, 0.78, 0.62, 0.44, 0.31, 0.19, 0.13]
    : [0.18, 0.89, 1.03, 1.12, 1.1, 1, 0.85, 0.68, 0.51, 0.29, 0.14]
  for (let i = 0; i <= 100; i++) {
    const x = 5 - i * 0.1,
      k = Math.min(9, Math.floor(i / 10))
    const r = T.MathUtils.lerp(widths[k], widths[k + 1], i / 10 - k)
    for (let j = 0; j < 48; j++) {
      const a = (j * Math.PI) / 24,
        u = Math.cos(a),
        v = Math.sin(a)
      const h = r * (0.54 + 0.48 * T.MathUtils.smoothstep(i, 0, 35))
      const dot = shark && i < 88 && (i + Math.floor(j / 3) * 2) % 5 === 0 && j % 3 === 0
      const throat = !shark && u < -0.22 && i < 45
      let c = u < -0.35 ? belly : dot ? 0xf3ffff : hide
      if (i < 19 && Math.abs(u + 0.13) < 0.06) c = 0x102430
      if (shark && i >= 18 && i <= 30 && i % 3 === 0 && Math.abs(u) < 0.32) c = 0x112f47
      const shade = throat ? (j % 2 ? 0.68 : 1) : 0.89 + 0.12 * Math.sin(i * 1.34 + j * 6.98)
      vertex(x, h * u, r * v, c, shade)
      if (i) {
        const b = i * 48 + j,
          d = i * 48 + ((j + 1) % 48)
        triangles.push(b, d, b - 48, d, d - 48, b - 48)
      }
    }
  }
  const nose = vertex(5.08, 0, 0, hide)
  for (let j = 0; j < 48; j++) triangles.push(nose, j, (j + 1) % 48)
  // Tapered, cambered flippers and flukes. Whales beat vertically, sharks laterally.
  function fin(root, tip, chord) {
    let last
    for (let i = 0; i <= 18; i++) {
      const t = i / 18,
        r = (1 - t) ** 0.72
      const x = T.MathUtils.lerp(root[0], tip[0], t) - 0.21 * Math.sin(t * Math.PI)
      const y = T.MathUtils.lerp(root[1], tip[1], t),
        z = T.MathUtils.lerp(root[2], tip[2], t)
      const vertical = Math.abs(tip[1] - root[1]) > Math.abs(tip[2] - root[2])
      const start = points.length / 3
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4,
          h = 0.115 * r * Math.sin(a)
        vertex(
          x + chord * r * Math.cos(a),
          y + (vertical ? 0 : h),
          z + (vertical ? h : 0),
          j > 4 && !vertical ? belly : hide,
        )
        if (i) {
          const n = (j + 1) % 8
          triangles.push(last + j, last + n, start + j, last + n, start + n, start + j)
        }
      }
      last = start
    }
  }
  for (const s of [-1, 1]) {
    fin([1.9, -0.29, 0.67 * s], [shark ? -0.13 : -0.82, -1.15, 2.52 * s], 0.74)
    if (shark) fin([-4.86, 0, 0], [-6.2, s === 1 ? 2.22 : -1.31, 0], 0.51)
    else fin([-4.85, 0, 0], [-6.05, 0.2, 2.16 * s], 0.73)
    const x = shark ? 4.15 : 3.21,
      z = shark ? 0.94 : 1.04
    for (const [rad, col, offset] of [
      [0.091, 0x092138, 0],
      [0.026, 0xdeffff, 0.028],
    ]) {
      const center = vertex(x + offset, 0.01 + offset, z * s, col)
      for (let i = 0; i <= 16; i++) {
        const a = (Math.PI * i) / 8
        vertex(x + offset + rad * Math.cos(a), 0.01 + offset + rad * Math.sin(a), (z + 0.025) * s, col)
        if (i) triangles.push(center, center + i, center + i + 1)
      }
    }
  }
  if (shark) fin([0, 0.48, 0], [-0.65, 1.96, 0], 0.74)
  else fin([-2.2, 0.49, 0], [-2.79, 1.05, 0], 0.36)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  return g
}

function giant(shark, clock) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.49 })
  mat.onBeforeCompile = (s) => {
    s.uniforms.tide = clock
    s.vertexShader =
      'uniform float tide;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float flex=smoothstep(0.,8.,2.-position.x);
      transformed.${shark ? 'z' : 'y'}+=flex*.94*sin(tide*${shark ? '2.1' : '1.55'}+.57*position.x);
    `,
      )
  }
  mat.customProgramCacheKey = () => (shark ? 'whale-shark' : 'blue-whale')
  const mesh = new T.Mesh(giantGeometry(shark), mat)
  mesh.scale.setScalar(shark ? 0.78 : 1.04)
  return mesh
}

export function migration(index, t, out) {
  const a = t * (index ? 0.112 : 0.095) + (index ? 2.6 : 0)
  const x = (index ? 22 : 9) + (index ? 5 : 6) * Math.cos(a)
  const z = -4 + (index ? 6 : 6.2) * Math.sin(a)
  out.position.set(x, (index ? -6.2 : -2.4) + 0.24 * Math.sin(2 * a), z)
  out.rotation.y = -Math.PI / 2 - a
  return out
}

// Each shoal follows a moving centre. Disturbance is applied to individuals,
// with a damped return to formation after the diver or a giant passes.
export function createShoals(size = 72) {
  return Array.from({ length: size * 3 }, (_, i) => ({
    school: Math.floor(i / size),
    angle: i * 2.39996,
    radius: Math.sqrt((((i * 31) % size) + 0.5) / size),
    pos: new T.Vector3(),
    velocity: new T.Vector3(),
    ready: false,
  }))
}

const goal = new T.Vector3(),
  delta = new T.Vector3(),
  force = new T.Vector3()
const spine = new T.Vector3(),
  closest = new T.Vector3()
function avoid(pos, point, range) {
  delta.subVectors(pos, point)
  const d = delta.length()
  if (d < range) force.addScaledVector(delta, (14 * (range - d)) / Math.max(d, 0.05))
}
export function stepShoals(flock, t, dt, diver, giants) {
  const groupSize = flock.length / 3
  for (let index = 0; index < flock.length; index++) {
    const f = flock[index]
    const j = f.school,
      a = t * 0.25 + j * 2.5,
      phase = f.angle + t * 0.77
    goal.set(
      [-3, 9, 21][j] + 6 * Math.sin(a) + 2.48 * f.radius * Math.cos(phase),
      [-3, -5.8, -10][j] + 1.4 * Math.cos(a) + 1.2 * f.radius * Math.sin(phase),
      -4 + 4 * Math.cos(a) + 1.28 * Math.sin(f.angle * 3 + t * 0.62),
    )
    if (!f.ready) {
      f.pos.copy(goal)
      f.ready = true
    }
    force.subVectors(goal, f.pos).multiplyScalar(5).addScaledVector(f.velocity, -3)
    // Sample neighbours within this school. Keep the work per fish bounded.
    for (const stride of [1, 3, 8, 13, 21, 34]) {
      const other = flock[j * groupSize + ((index + stride) % groupSize)]
      if (!other.ready) continue
      delta.subVectors(f.pos, other.pos)
      const d2 = delta.lengthSq()
      if (d2 < 0.32) force.addScaledVector(delta, (7 * (0.32 - d2)) / Math.max(d2, 0.04))
      if (d2 < 2.8) force.addScaledVector(delta.subVectors(other.velocity, f.velocity), 0.24)
    }
    avoid(f.pos, diver, 2.65)
    for (const m of giants) {
      spine.set(1, 0, 0).applyQuaternion(m.quaternion)
      const length = m.scale.x * 4
      const offset = T.MathUtils.clamp(delta.subVectors(f.pos, m.position).dot(spine), -length, length)
      closest.copy(m.position).addScaledVector(spine, offset)
      avoid(f.pos, closest, 2.8)
    }
    f.velocity.addScaledVector(force, dt).clampLength(0, 4.5)
  }
  for (const f of flock) {
    f.pos.addScaledVector(f.velocity, dt)
    f.pos.y = T.MathUtils.clamp(f.pos.y, reefFloor(f.pos.x, f.pos.z) + 0.58, -0.48)
  }
}

export function createOceanLife(scene, clock, reduced) {
  const giants = [giant(false, clock), giant(true, clock)]
  const flock = createShoals(reduced ? 32 : 72)
  const body = new T.SphereGeometry(1, 6, 4)
  const material = new T.MeshStandardMaterial({ metalness: 0.36, roughness: 0.27 })
  const school = new T.InstancedMesh(body, material, flock.length * 2)
  school.frustumCulled = false
  school.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const obj = new T.Object3D(),
    axis = new T.Vector3(1, 0, 0),
    dir = new T.Vector3()
  const colors = [0x9eeaff, 0xffdd85, 0x72cadf]
  flock.forEach((f, i) => {
    school.setColorAt(i * 2, new T.Color(colors[f.school]))
    school.setColorAt(i * 2 + 1, new T.Color(0x5fa7b7))
  })
  scene.add(...giants, school)
  return {
    giants,
    update(dt, p, time) {
      const t = reduced ? time * 0.38 : time
      giants.forEach((m, i) => migration(i, t, m))
      stepShoals(flock, t, dt, p, giants)
      flock.forEach((f, i) => {
        const r = 0.145 + 0.016 * (i % 5)
        dir.copy(f.velocity).normalize()
        if (!dir.lengthSq()) dir.copy(axis)
        obj.position.copy(f.pos)
        obj.quaternion.setFromUnitVectors(axis, dir)
        obj.scale.set(r, 0.27 * r, 0.16 * r)
        obj.updateMatrix()
        school.setMatrixAt(i * 2, obj.matrix)
        obj.position.addScaledVector(dir, -r)
        obj.position.z += 0.025 * Math.sin(t * 12 + i)
        obj.scale.set(0.29 * r, 0.26 * r, 0.055 * r)
        obj.updateMatrix()
        school.setMatrixAt(i * 2 + 1, obj.matrix)
      })
      school.instanceMatrix.needsUpdate = true
    },
    dispose() {
      for (const m of [...giants, school]) {
        scene.remove(m)
        m.geometry.dispose()
        m.material.dispose()
      }
      school.dispose()
    },
  }
}

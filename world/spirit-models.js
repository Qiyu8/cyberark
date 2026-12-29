import * as T from '../vendor/three.module.min.js'

// Bake each animated limb into a single vertex-coloured mesh.
const oval = new T.SphereGeometry(1, 12, 9).toNonIndexed()
const spike = new T.ConeGeometry(1, 2, 9).toNonIndexed()
const gem = new T.OctahedronGeometry(1)
const dark = 0x152339,
  ivory = 0xfff0cd,
  gold = 0xffbb42,
  rose = 0xff997d,
  white = 0xffffff
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })
const tau = Math.PI * 2
export function buildSpirit(def, evolved = false) {
  const { kind: k, color: c } = def
  const tint = (b, v) => new T.Color(c).lerp(new T.Color(b), v)
  const light = tint(white, 0.43),
    deep = tint(dark, 0.63)
  const accent = evolved ? 0xffdc69 : gold
  const group = new T.Group()
  group.name = evolved ? def.form : def.name
  const batches = new Map(),
    shapes = []
  function pivot(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  const main = pivot(group),
    eyes = pivot(main, 0, 0.83, 0.32)
  const part = new T.Object3D()
  function shape(parent, geo, col, x, y, z, a, b = a, d = a, roll = 0, xr = 0, yr = 0) {
    if (!batches.has(parent)) batches.set(parent, { position: [], normal: [], color: [] })
    const buf = batches.get(parent)
    part.position.set(x, y, z)
    part.scale.set(a, b, d)
    part.rotation.set(xr, yr, roll)
    part.updateMatrix()
    const copy = geo.clone().applyMatrix4(part.matrix)
    buf.position.push(...copy.attributes.position.array)
    buf.normal.push(...copy.attributes.normal.array)
    const color = new T.Color(col)
    for (let n = 0; n < copy.attributes.position.count; n++) buf.color.push(color.r, color.g, color.b)
    copy.dispose()
  }
  const ball = (p, ...args) => shape(p, oval, ...args)
  const horn = (p, ...args) => shape(p, spike, ...args)
  const jewel = (p, ...args) => shape(p, gem, ...args)
  const insect = ['butterfly', 'bee', 'beetle'].includes(k),
    bird = ['bird', 'griffin', 'owl'].includes(k)
  const aquatic = ['whale', 'ray', 'fish'].includes(k)
  const flight = ['dragon', 'bee', 'butterfly', 'bird', 'griffin', 'owl', 'beetle'].includes(k)
  const bob = flight || aquatic
  const paws = !insect && !aquatic && k !== 'snake'
  const wings = []
  const tail = pivot(main, 0, 0.42, -0.23)
  const body = k === 'bee' ? gold : c
  if (k === 'snake') {
    for (let i = 0; i < 3; i++)
      ball(main, i === 1 ? deep : c, 0.04 * Math.sin(i), 0.12 + 0.105 * i, 0, 0.39 - 0.045 * i, 0.12, 0.3)
    ball(main, c, 0, 0.55, 0, 0.17, 0.32, 0.16)
    ball(main, ivory, 0, 0.52, 0.098, 0.116, 0.24, 0.097)
  } else if (aquatic) {
    ball(main, c, 0, 0.68, -0.22, 0.4, k === 'ray' ? 0.18 : 0.31, 0.61)
    ball(main, ivory, 0, 0.6, -0.12, 0.35, 0.215, 0.5)
    ball(tail, c, 0, 0.25, -0.49, 0.17, 0.18, 0.45, 0, -0.11)
    horn(main, deep, 0, 1, -0.19, 0.04, 0.19, 0.16, 0, -0.44)
  } else {
    ball(main, body, 0, 0.43, -0.036, 0.317, 0.355, 0.302)
    ball(main, ivory, 0, 0.439, 0.098, 0.252, 0.279, 0.219)
    if (k === 'bee')
      for (let j = 0; j < 2; j++) ball(main, dark, 0, 0.29 + j * 0.16, -0.032, 0.319, 0.052, 0.32)
  }
  if (k === 'lion')
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      ball(main, i % 2 ? deep : c, Math.sin(a) * 0.384, 0.84 + 0.33 * Math.cos(a), 0, 0.147, 0.209, 0.198, -a)
    }
  if (k === 'turtle' || k === 'beetle') {
    ball(main, deep, 0, 0.43, -0.14, 0.411, 0.339, 0.323)
    for (let j = -1; j <= 1; j++) ball(main, j === 0 ? accent : c, j * 0.165, 0.43, -0.4, 0.1, 0.19, 0.067)
  }
  const head = k === 'lion' ? 0xffb155 : body
  ball(main, head, 0, 0.844, 0.039, 0.428, 0.364, 0.368)
  ball(main, ivory, 0, 0.752, 0.155, 0.367, 0.242, 0.273)
  for (const s of [-1, 1]) {
    if (k === 'owl') {
      ball(main, accent, s * 0.188, 0.86, 0.302, 0.216, 0.223, 0.076)
      ball(main, ivory, s * 0.188, 0.86, 0.324, 0.202, 0.209, 0.073)
      ball(main, c, s * 0.318, 1.095, 0.025, 0.082, 0.214, 0.109, -s * 0.69)
      ball(main, deep, s * 0.169, 1.042, 0.346, 0.166, 0.032, 0.045, s * 0.31)
    }
    if (paws) {
      ball(main, deep, s * 0.152, 0.152, 0.02, 0.115, 0.12, 0.117)
      ball(main, bird ? gold : ivory, s * 0.152, 0.088, 0.095, 0.119, 0.078, 0.135)
    }
    if (!flight && !aquatic && k !== 'snake') {
      ball(main, body, s * 0.276, 0.469, 0.116, 0.089, 0.18, 0.099, s * 0.35)
      ball(main, ivory, s * 0.318, 0.34, 0.141, 0.087, 0.081, 0.088)
    }
    if (flight || aquatic || k === 'turtle') {
      const w = pivot(main, s * 0.241, aquatic ? 0.626 : 0.541, -0.083)
      wings.push({ w, s })
      if (k === 'butterfly' || k === 'bee' || k === 'ray') {
        const ray = k === 'ray'
        for (let j = 0; j < 2; j++) {
          const y = ray ? 0 : j ? -0.066 : 0.31,
            z = ray ? -j * 0.29 : -0.04
          const angle = ray ? 0 : s * (j ? 1.14 : -0.91)
          ball(w, deep, s * 0.31, y, z, 0.23, ray ? 0.066 : 0.461, ray ? 0.282 : 0.075, angle)
          ball(
            w,
            k === 'bee' ? 0xb9f7ff : j ? light : c,
            s * 0.31,
            y,
            z + 0.04,
            0.202,
            ray ? 0.058 : 0.397,
            ray ? 0.24 : 0.065,
            angle,
          )
          ball(w, accent, s * 0.425, y + 0.015, z + 0.106, 0.076, ray ? 0.048 : 0.092, 0.027)
        }
      } else if (k === 'dragon') {
        for (let j = 0; j < 4; j++) {
          const a = s * (0.62 + j * 0.2)
          ball(
            w,
            j % 2 ? deep : c,
            s * (0.24 + 0.077 * j),
            0.28 - j * 0.085,
            -0.028 * j,
            0.106,
            0.397,
            0.048,
            -a,
          )
        }
        ball(w, accent, s * 0.335, 0.36, 0.017, 0.437, 0.045, 0.051, s * 0.63)
      } else {
        for (let j = 0; j < 4; j++) {
          const length = (bird ? 0.39 : 0.241) - j * 0.038
          ball(
            w,
            j === 0 ? accent : j % 2 ? deep : light,
            s * length,
            0.078 - j * 0.066,
            -j * 0.05,
            length + 0.04,
            0.096,
            0.087,
            s * (0.35 - j * 0.18),
          )
        }
        ball(w, c, s * 0.136, 0.02, 0, 0.213, 0.124, 0.127, s * 0.1)
      }
    }
    if (['fox', 'cat', 'wolf', 'dragon', 'deer'].includes(k)) {
      const h = k === 'fox' ? 0.22 : k === 'deer' ? 0.114 : 0.168
      horn(main, deep, s * 0.285, 1.139, 0.023, 0.15, h, 0.123, -s * 0.31)
      horn(main, rose, s * 0.289, 1.137, 0.084, 0.09, h * 0.7, 0.075, -s * 0.31)
    }
    if (['deer', 'dragon'].includes(k)) {
      for (let i = 0; i < 3; i++) {
        const side = i === 0 ? 0.158 : i === 1 ? 0.206 : 0.266
        ball(
          main,
          accent,
          s * side,
          1.22 + i * 0.08,
          -0.09,
          0.039,
          0.185 - i * 0.025,
          0.045,
          s * (i === 1 ? 0.36 : -0.41),
        )
      }
      ball(main, ivory, s * 0.259, 1.34, -0.085, 0.046, 0.117, 0.037, -s * 0.81)
    }
    if (k === 'deer') {
      ball(main, light, s * 0.39, 1.012, 0.021, 0.097, 0.2, 0.079, -s * 1.05)
      ball(main, rose, s * 0.415, 1.033, 0.067, 0.052, 0.146, 0.039, -s * 1.05)
      for (let j = 0; j < 3; j++)
        ball(main, ivory, s * (0.11 + 0.044 * j), 1.095 + 0.028 * (j % 2), 0.296, 0.025)
    }
    if (k === 'beetle') {
      ball(main, deep, s * 0.214, 1.151, 0.18, 0.12, 0.19, 0.078, -s * 0.59)
      ball(main, accent, s * 0.18, 1.215, 0.18, 0.089, 0.162, 0.062, -s * 0.59)
    }
    if (k === 'dragon') {
      for (let j = 0; j < 3; j++)
        horn(
          main,
          deep,
          s * (0.385 - 0.018 * j),
          0.78 + j * 0.077,
          0.02,
          0.085,
          0.186,
          0.091,
          -s * (1.42 - 0.22 * j),
        )
      ball(main, ivory, s * 0.078, 0.695, 0.38, 0.118, 0.077, 0.084)
      ball(main, deep, s * 0.074, 0.74, 0.445, 0.021, 0.019, 0.022)
    }
    if (k === 'griffin') {
      ball(main, ivory, s * 0.09, 1.16, 0.056, 0.086, 0.227, 0.1, -s * 0.43)
      ball(main, gold, s * 0.171, 1.056, 0.324, 0.159, 0.019, 0.039, s * 0.22)
    }
    if (k === 'fish') {
      for (let i = 0; i < 3; i++)
        ball(main, ivory, s * (0.302 + i * 0.019), 0.795 + i * 0.046, 0.285 - i * 0.039, 0.025)
    }
    if (k === 'wolf') {
      ball(main, deep, s * 0.16, 1.079, 0.322, 0.12, 0.032, 0.044, s * 0.41)
      horn(main, ivory, s * 0.23, 0.64, 0.252, 0.089, 0.156, 0.061, s * (Math.PI - 0.27))
    }
    if (k === 'cat' && def.world === 'paris') {
      for (let n = 0; n < 4; n++)
        ball(main, ivory, s * 0.091, 1.051 + n * 0.024, 0.349 - 0.018 * n, 0.101, 0.006, 0.017, s * 0.08)
      ball(main, deep, s * 0.078, 1.074, 0.352, 0.029, 0.02, 0.014)
    }
    if (k === 'snake') {
      ball(main, deep, s * 0.35, 0.815, -0.081, 0.167, 0.373, 0.109, -s * 0.35)
      ball(main, gold, s * 0.417, 0.855, 0.013, 0.051, 0.208, 0.049, -s * 0.35)
    }
    if (insect || k === 'fish' || k === 'bird') {
      ball(main, deep, s * 0.154, 1.213, 0.021, 0.022, 0.172, 0.021, -s * 0.52)
      ball(main, accent, s * 0.234, 1.36, 0.021, 0.051)
    }
    if (aquatic) {
      ball(tail, light, s * 0.136, 0.277, -0.777, 0.26, 0.052, 0.128, s * 0.25, 0.27, s * 0.58)
    }
    if (k === 'cat' || k === 'wolf') {
      for (let i = 0; i < 2; i++)
        ball(main, deep, s * 0.342, 0.746 - i * 0.059, 0.305, 0.124, 0.008, 0.011, s * (0.128 - i * 0.23))
    }
    // Glassy irises with a pair of catchlights and a warm lower crescent.
    const x = s * (k === 'owl' ? 0.185 : 0.154)
    ball(eyes, dark, x, 0, 0.084, 0.083, 0.107, 0.046)
    ball(eyes, deep, x, -0.036, 0.096, 0.068, 0.064, 0.04)
    ball(eyes, dark, x, 0.011, 0.113, 0.062, 0.076, 0.024)
    ball(eyes, white, x - 0.026, 0.038, 0.139, 0.024)
    ball(eyes, white, x + 0.029, -0.026, 0.138, 0.011)
    ball(main, rose, s * 0.24, 0.704, 0.348, 0.055, 0.03, 0.022)
  }
  if (!aquatic && paws && !bird) {
    for (let j = 0; j < (k === 'fox' && evolved ? 3 : 1); j++) {
      const x = (j - 1) * 0.22
      ball(tail, c, x, 0.138, -0.222, 0.141, 0.252, 0.213, x, 0.68)
      ball(tail, ivory, x, 0.309, -0.317, 0.096, 0.135, 0.077, x, 0.68)
    }
  }
  if (bird) horn(main, gold, 0, 0.767, 0.466, 0.066, 0.116, 0.067, 0, Math.PI * 0.506)
  else {
    if (!insect && !aquatic && k !== 'dragon') ball(main, dark, 0, 0.74, 0.431, 0.041, 0.026, 0.023)
    for (const s of [-1, 1]) ball(main, dark, 0.033 * s, 0.688, 0.411, 0.034, 0.009, 0.011, s * 0.34)
  }
  // A breast medallion and crest echo each species' native culture.
  ball(main, deep, 0, 0.48, 0.291, 0.104, 0.103, 0.044)
  jewel(main, accent, 0, 0.486, 0.334, 0.067, 0.089, 0.032)
  jewel(main, light, 0, 1.049, 0.342, 0.039, 0.081, 0.041)
  if (evolved) {
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7
      jewel(
        main,
        j % 2 ? accent : ivory,
        Math.sin(a) * 0.192,
        1.209,
        0.027 + Math.cos(a) * 0.159,
        0.057,
        0.107,
        0.052,
        -Math.sin(a) * 0.32,
      )
    }
    for (let s of [-1, 1])
      for (let i = 0; i < 3; i++)
        jewel(main, accent, s * (0.42 + 0.035 * i), 0.673 + 0.127 * i, -0.059, 0.047, 0.103, 0.057, -s * 0.48)
  }
  for (const [parent, data] of batches) {
    const geo = new T.BufferGeometry()
    for (const [key, values] of Object.entries(data))
      geo.setAttribute(key, new T.Float32BufferAttribute(values, 3))
    const m = new T.Mesh(geo, paint)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    shapes.push(geo)
  }
  batches.clear()
  const scale = (evolved ? 1.1 : 1) * (k === 'deer' ? 0.91 : 1)
  main.scale.setScalar(scale)
  return {
    group,
    update(t) {
      const beat = t * (k === 'bee' ? 14 : 5.2)
      main.position.y = (bob ? 0.108 : 0.032) + Math.sin(t * 2.82) * (bob ? 0.086 : 0.024)
      main.rotation.z = 0.041 * Math.sin(t * 1.92)
      eyes.scale.y = Math.max(0.069, Math.min(1, Math.abs(Math.sin(t * 0.982 + 0.65)) * 18))
      tail.rotation.y = 0.57 * Math.sin(t * 3.5)
      for (const { w, s } of wings) w.rotation.z = s * ((flight ? 0.52 : 0.25) * Math.sin(beat) - 0.14)
    },
    dispose() {
      group.removeFromParent()
      shapes.forEach((g) => g.dispose())
    },
  }
}

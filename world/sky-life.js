import * as T from '../vendor/three.module.min.js'
const tau = Math.PI * 2
const V = (...p) => new T.Vector3(...p)
export function creatures(scene, k) {
  const kun = k.node(scene),
    b = k.batch(kun)
  // Tail narrows continuously into the flukes. Local forward is -Z.
  const skin = k.geom(new T.SphereGeometry(1, 40, 32)),
    p = skin.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      y = p.getY(i),
      t = T.MathUtils.smoothstep(z, -0.35, 0.95)
    const c = new T.Color(0x123762)
      .lerp(new T.Color(0x30a8ad), 0.7 * (1 - Math.abs(y)))
      .lerp(new T.Color(0xe9edda), T.MathUtils.smoothstep(-y, 0.08, 0.24))
    colors.push(c.r, c.g, c.b)
    p.setXYZ(i, p.getX(i) * (5.4 - 4.44 * t), y * (4.1 - 3.15 * t) + t * 0.58, z * 13)
  }
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const rest = p.array.slice()
  const body = new T.Mesh(skin, k.mat(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.43 })))
  kun.add(body)
  const tail = k.node(kun),
    tb = k.batch(tail)
  for (const s of [-1, 1]) {
    tb.shape(k.ball, 0x227983, s * 3.3, 0, 1.55, 4.6, 0.41, 1.65, false, [0, -s * 0.44, 0])
    b.shape(k.ball, 0xffdf89, 4.24 * s, 0.1, -7.8, 0.35, 0.31, 0.56, true)
    b.shape(k.ball, 0x163f58, 4.49 * s, 0.11, -7.87, 0.13, 0.22, 0.21)
    for (let i = 0; i < 18; i++) {
      const z = -9 + i * 0.62
      const r = Math.sqrt(1 - (z / 13) ** 2)
      b.shape(
        k.ball,
        0x6afff1,
        s * r * (5.4 - 4.44 * T.MathUtils.smoothstep(z / 13, -0.35, 0.95)) * 0.95,
        r * 1.42,
        z,
        0.09 + (i % 3) * 0.042,
        0.1,
        0.18,
        true,
      )
    }
  }
  b.shape(k.gem, 0x225071, 0, 3, 2, 0.44, 2.5, 2.2, false, [0.53, 0, 0])
  b.flush()
  tb.flush()
  const fins = [-1, 1].map((s) => {
    const g = k.node(kun, 4 * s, -1, -5),
      f = k.batch(g)
    f.shape(k.ball, 0x176179, 3.5 * s, 0, 3.3, 1.9, 0.45, 6, false, [0, s * 0.8, 0])
    f.shape(k.ball, 0x85efed, 4.6 * s, 0, 2.05, 0.28, 0.13, 4.9, true, [0, s * 0.8, 0])
    f.flush()
    return g
  })
  const flock = k.node(scene)
  const crane = k.node(flock),
    c = k.batch(crane)
  c.shape(k.ball, 0xfff2df, 0, 0, 0, 0.16, 0.155, 0.47)
  c.line(0xfff2df, V(0, 0.04, -0.23), V(0, 0.14, -0.95), 0.06)
  c.shape(k.ball, 0x252231, 0, 0.14, -0.98, 0.08, 0.09, 0.15)
  c.shape(k.ball, 0xd33428, 0, 0.21, -1, 0.06)
  c.line(0xfcd174, V(0, 0.14, -1.06), V(0, 0.12, -1.38), 0.05, true)
  for (const s of [-1, 1]) c.line(0x423030, V(0.055 * s, 0, 0.2), V(0.076 * s, 0, 0.99), 0.021)
  c.flush()
  for (const s of [-1, 1]) {
    const wing = k.node(crane),
      w = k.batch(wing)
    w.shape(k.ball, 0xfff6e0, 0.52 * s, 0, 0, 0.65, 0.046, 0.29)
    for (let j = 0; j < 6; j++)
      w.shape(k.ball, 0x1b2336, (1.15 - j * 0.048) * s, 0, j * 0.087 - 0.18, 0.38, 0.034, 0.081, false, [
        0,
        -s * j * 0.115,
        0,
      ])
    w.flush()
  }
  const birds = Array.from({ length: 9 }, (_, i) => {
    const bird = i ? crane.clone() : crane
    flock.add(bird)
    bird.position.set((i % 2 ? -1 : 1) * Math.ceil(i / 2) * 2.8, Math.sin(i * 7), i * 1.44)
    return bird
  })
  return (t) => {
    const a = t * 0.083 - 0.41
    kun.position.set(72 * Math.sin(a), 35 + 5 * Math.sin(a * 2), -57 * Math.cos(a))
    kun.rotation.set(0.08 * Math.sin(a * 2), -a - Math.PI / 2, 0.11 * Math.cos(a), 'YXZ')
    const wave = (z) => Math.sin(t * 1.66 - z * 0.21) * T.MathUtils.smoothstep(z, 0, 13) * 2.2
    for (let i = 0; i < p.count; i++) p.setY(i, rest[i * 3 + 1] + wave(rest[i * 3 + 2]))
    p.needsUpdate = true
    skin.computeVertexNormals()
    tail.position.set(0, 0.58 + wave(12), 12)
    tail.rotation.x = 0.37 * Math.cos(t * 1.66 - 2.52)
    fins.forEach((g, i) => (g.rotation.z = (i ? 1 : -1) * (0.26 * Math.sin(t * 1.66) - 0.14)))
    const h = t * 0.17 - 0.75
    flock.position.set(35 * Math.sin(h), 24 + 3 * Math.cos(2 * h), 4 + 35 * Math.cos(h))
    flock.rotation.y = h - Math.PI / 2
    birds.forEach((bird, i) => {
      const flap = 0.61 * Math.sin(t * 4.5 + i * 1.1)
      bird.children.at(-1).rotation.z = flap
      bird.children.at(-2).rotation.z = -flap
    })
  }
}

export function climate(t) {
  const phase = (t * tau) / 300
  const day = Math.cos(phase)
  return {
    night: T.MathUtils.smoothstep(-day, -0.35, 0.64),
    noon: T.MathUtils.smoothstep(day, 0.05, 1),
    rain: T.MathUtils.smoothstep(Math.sin((t * tau) / 113), 0.55, 0.98),
    phase,
  }
}
export function weather(scene, k, sun, hd) {
  const lights = scene.children.filter((o) => o.isHemisphereLight)
  const base = lights.map((o) => o.intensity)
  const power = sun.intensity
  const points = []
  for (let i = 0; i < 950; i++) {
    const x = (Math.random() - 0.5) * 32,
      z = (Math.random() - 0.5) * 32,
      y = Math.random() * 26
    points.push(x, y, z, x + 0.045, y - 0.48, z)
  }
  const geo = k.geom(new T.BufferGeometry())
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const rain = new T.LineSegments(
    geo,
    k.mat(new T.LineBasicMaterial({ color: 0xc5ddff, transparent: true, depthWrite: false })),
  )
  scene.add(rain)
  let start = Math.random() * 300
  return (t, camera, reduced, skip, sheltered) => {
    start += skip
    const w = climate(start + t)
    sun.intensity = power * (1 - 0.66 * w.night) * (1 - 0.65 * w.rain)
    sun.color.set(0xffce91).lerp(new T.Color(0xfff7dd), w.noon).lerp(new T.Color(0xb2caff), w.night)
    lights.forEach((l, i) => (l.intensity = base[i] * (1 - 0.39 * w.night)))
    scene.fog.color
      .set(hd ? 0xc1937b : 0xf2ced6)
      .lerp(new T.Color(0x253765), w.night)
      .lerp(new T.Color(0x65768f), w.rain * 0.52)
    rain.visible = !sheltered && w.rain > 0.01
    if (rain.visible) {
      rain.position.copy(camera.position)
      rain.position.y -= 13
      rain.material.opacity = w.rain * (reduced ? 0.09 : 0.34)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i += 2) {
        const y = (points[i * 3 + 1] + 26 - ((t * (reduced ? 5 : 18)) % 26)) % 26
        p.setY(i, y)
        p.setY(i + 1, y - 0.48)
      }
      p.needsUpdate = true
    }
    return w
  }
}

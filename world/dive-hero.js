import * as T from '../vendor/three.module.min.js'

const { sin, cos, PI } = Math
const v = (...args) => new T.Vector3(...args)
const black = 0x0b1421,
  slate = 0x263648,
  blue = 0x125e7a,
  yellow = 0xffb323,
  orange = 0xde561a,
  silver = 0xacc7ce,
  ice = 0x77fbff,
  white = 0xf0eee1

// All lengths are in metres. The local spine points toward -Z, the tank is on +Y.
// Cross-sections are [z, half width, half height, centre y] in ascending z.
function sections(rows, n = 18) {
  const pos = [],
    index = []
  rows.forEach(([z, w, h, y = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = (2 * PI * j) / n
      pos.push(w * cos(a), y + h * sin(a), z)
      if (i) {
        const k = i * n + j,
          b = i * n + ((j + 1) % n)
        index.push(k - n, b - n, k, b - n, b, k)
      }
    }
  })
  const end = (rows.length - 1) * n
  for (let j = 1; j < n - 1; j++) index.push(0, j + 1, j, end, end + j, end + j + 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Bake fittings into the rigid part they travel with, rather than drawing each
// stitch, buckle, finger and gauge as a separate object.
function builder() {
  const pools = new Map()
  const color = new T.Color(),
    pt = v(),
    nor = v()
  const transform = new T.Matrix4(),
    normal = new T.Matrix3()
  const ellipsoid = new T.SphereGeometry(1, 20, 14)
  const block = new T.BoxGeometry()
  const pipe = new T.CylinderGeometry(1, 1, 1, 20)
  function put(parent, g, col, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    if (!pools.has(parent)) pools.set(parent, { position: [], normal: [], color: [], index: [] })
    const dst = pools.get(parent),
      start = dst.position.length / 3
    color.setHex(col)
    transform.compose(v(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), v(w, h, d))
    normal.getNormalMatrix(transform)
    const a = g.attributes
    for (let j = 0; j < a.position.count; j++) {
      pt.fromBufferAttribute(a.position, j).applyMatrix4(transform)
      nor.fromBufferAttribute(a.normal, j).applyNormalMatrix(normal)
      dst.position.push(pt.x, pt.y, pt.z)
      dst.normal.push(nor.x, nor.y, nor.z)
      dst.color.push(color.r, color.g, color.b)
    }
    for (const i of g.index.array) dst.index.push(i + start)
    if (g !== ellipsoid && g !== pipe && g !== block) g.dispose()
  }
  function tube(p, col, r, ...points) {
    const path = new T.CatmullRomCurve3(points.map((a) => v(...a)))
    put(p, new T.TubeGeometry(path, Math.max(6, points.length * 4), r, 7, false), col)
  }
  function finish(material) {
    for (const [parent, data] of pools) {
      const g = new T.BufferGeometry()
      for (const k of ['position', 'normal', 'color'])
        g.setAttribute(k, new T.Float32BufferAttribute(data[k], 3))
      g.setIndex(data.index)
      const mesh = new T.Mesh(g, material)
      mesh.name = parent.name + ' skin'
      parent.add(mesh)
    }
    pools.clear()
    for (const g of [ellipsoid, pipe, block]) g.dispose()
  }
  return {
    put,
    finish,
    tube,
    ball: (p, ...a) => put(p, ellipsoid, ...a),
    box: (p, ...a) => put(p, block, ...a),
    cyl: (p, ...a) => put(p, pipe, ...a),
  }
}

function joint(parent, name, x = 0, y = 0, z = 0) {
  const bone = new T.Group()
  bone.position.set(x, y, z)
  bone.name = name
  parent.add(bone)
  return bone
}

export function createDiveHero(scene) {
  const group = joint(scene, 'Reef diver')
  const body = joint(group, 'Harness')
  const { put, finish, tube, box, ball, cyl } = builder()
  const tick = { value: 0 }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.47, metalness: 0.13 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.swimTime = tick
    shader.vertexShader =
      'varying vec3 swimWorld;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
      swimWorld=(modelMatrix*vec4(transformed,1.)).xyz;`,
      )
    shader.fragmentShader =
      'varying vec3 swimWorld; uniform float swimTime;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec2 uvD=swimWorld.xz+vec2(.36,.16)*swimWorld.y;
      uvD+=.12*sin(uvD.yx*6.1+.68*swimTime);
      float beam=abs(sin(uvD.x*4.5+swimTime)+.86*sin(uvD.y*5.1-.65*swimTime));
      float sun=exp(.087*min(swimWorld.y,0.));
      float facing=abs(dot(normal,normalize(vViewPosition)));
      outgoingLight*=mix(vec3(.45,.63,.82),vec3(.98,1.,1.),sun);
      outgoingLight+=vec3(.055,.21,.25)*pow(1.-facing,3.)+vec3(.18,.49,.49)*sun*exp(-8.*beam)*max(0.,normal.y);
      outgoingLight+=vec3(.06,.88,.99)*smoothstep(.8,.99,vColor.g)*smoothstep(.88,1.,vColor.b)*(1.-smoothstep(.4,.8,vColor.r));
      #include <opaque_fragment>`,
      )
  }

  put(
    body,
    sections([
      [-0.56, 0.09, 0.086],
      [-0.51, 0.179, 0.119],
      [-0.448, 0.212, 0.135],
      [-0.34, 0.206, 0.142],
      [-0.2, 0.165, 0.118],
      [-0.055, 0.143, 0.102],
      [0.04, 0.168, 0.119],
      [0.134, 0.138, 0.09],
    ]),
    black,
  )
  ball(body, black, 0, 0, 0.077, 0.164, 0.119, 0.106)
  put(
    body,
    sections([
      [-0.068, 0.157, 0.114],
      [-0.013, 0.16, 0.117],
    ]),
    slate,
  )
  box(body, silver, 0, -0.115, -0.039, 0.077, 0.019, 0.049)
  box(body, black, 0, -0.123, -0.039, 0.053, 0.01, 0.031)
  // Buoyancy jacket, tank cradle and buckle webbing.
  for (const s of [-1, 1]) {
    ball(body, slate, 0.142 * s, 0.069, -0.302, 0.088, 0.102, 0.204)
    ball(body, blue, 0.179 * s, 0.078, -0.303, 0.05, 0.098, 0.17)
    tube(
      body,
      yellow,
      0.009,
      [s * 0.17, 0.126, -0.454],
      [s * 0.206, 0.144, -0.36],
      [s * 0.203, 0.126, -0.202],
      [s * 0.165, 0.09, -0.11],
    )
    tube(
      body,
      slate,
      0.038,
      [s * 0.108, 0.112, -0.394],
      [s * 0.144, 0.069, -0.516],
      [s * 0.134, -0.076, -0.51],
      [s * 0.103, -0.137, -0.34],
      [s * 0.12, -0.085, -0.133],
    )
    box(body, black, 0.151 * s, 0, -0.101, 0.064, 0.148, 0.118)
    box(body, yellow, 0.178 * s, 0.004, -0.101, 0.022, 0.04, 0.098)
    box(body, silver, 0.107 * s, -0.143, -0.34, 0.054, 0.024, 0.056)
  }
  box(body, black, 0, 0.138, -0.25, 0.19, 0.08, 0.52)
  const tank = joint(body, 'Air cylinder', 0, 0.218, -0.232)
  put(
    tank,
    sections(
      [
        [-0.307, 0.034, 0.034],
        [-0.296, 0.061, 0.061],
        [-0.272, 0.082, 0.082],
        [-0.253, 0.089, 0.089],
        [0.232, 0.089, 0.089],
        [0.254, 0.085, 0.085],
        [0.27, 0.062, 0.062],
      ],
      32,
    ),
    yellow,
  )
  for (const z of [-0.167, 0.113]) {
    cyl(tank, black, 0, 0, z, 0.094, 0.053, 0.094, PI / 2)
    cyl(tank, slate, 0, 0, z, 0.096, 0.027, 0.096, PI / 2)
    box(tank, silver, 0.091, 0, z, 0.015, 0.049, 0.045)
  }
  cyl(tank, slate, 0, 0, 0.249, 0.095, 0.064, 0.095, PI / 2)
  cyl(tank, black, 0, 0, 0.284, 0.082, 0.011, 0.082, PI / 2)
  cyl(tank, ice, 0, 0, 0.292, 0.041, 0.007, 0.041, PI / 2)
  cyl(tank, slate, 0, 0, 0.298, 0.031, 0.006, 0.031, PI / 2)
  box(tank, black, 0, 0.089, -0.044, 0.052, 0.006, 0.168)
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1])
      box(tank, white, 0.011 * s, 0.094, -0.086 + i * 0.038, 0.03, 0.004, 0.009, 0, -s * 0.54)
  cyl(tank, silver, 0, 0, -0.323, 0.029, 0.048, 0.029, PI / 2)
  cyl(tank, silver, 0, 0, -0.351, 0.028, 0.117, 0.028, 0, 0, PI / 2)
  cyl(tank, black, -0.061, 0, -0.351, 0.038, 0.046, 0.038, 0, 0, PI / 2)
  cyl(tank, orange, -0.09, 0, -0.351, 0.032, 0.014, 0.032, 0, 0, PI / 2)
  // The regulator connects the first stage to the mask and the reserve hose.
  tube(
    body,
    black,
    0.017,
    [0.058, 0.218, -0.583],
    [0.203, 0.21, -0.571],
    [0.288, 0.095, -0.567],
    [0.26, -0.091, -0.631],
    [0.123, -0.144, -0.773],
    [0.022, -0.11, -0.83],
  )
  tube(
    body,
    black,
    0.015,
    [-0.04, 0.22, -0.578],
    [-0.192, 0.238, -0.52],
    [-0.264, 0.177, -0.41],
    [-0.23, 0.078, -0.218],
    [-0.157, 0.089, -0.069],
  )
  tube(
    body,
    yellow,
    0.009,
    [0.026, 0.236, -0.573],
    [0.151, 0.233, -0.436],
    [0.192, 0.204, -0.205],
    [0.145, 0.104, -0.071],
  )
  const hood = joint(body, 'Hood', 0, 0, -0.651)
  ball(hood, black, 0, 0, 0.092, 0.096, 0.087, 0.11)
  ball(hood, slate, 0, 0.014, -0.016, 0.132, 0.14, 0.157)
  ball(hood, black, 0, 0.017, -0.039, 0.124, 0.141, 0.14)
  ball(hood, 0xd18b62, 0, -0.021, -0.094, 0.113, 0.119, 0.082)
  cyl(hood, black, 0, 0.012, -0.015, 0.135, 0.037, 0.146)
  for (const s of [-1, 1]) {
    ball(hood, black, 0.058 * s, 0.015, -0.145, 0.084, 0.072, 0.049)
    ball(hood, yellow, 0.058 * s, 0.015, -0.155, 0.078, 0.063, 0.045)
    ball(hood, 0x043046, 0.058 * s, 0.015, -0.163, 0.071, 0.057, 0.041)
    ball(hood, 0x157588, 0.06 * s, 0.028, -0.18, 0.057, 0.035, 0.025)
    ball(hood, ice, 0.075 * s, 0.042, -0.199, 0.024, 0.006, 0.005, 0, 0, s * 0.18)
    box(hood, silver, s * 0.132, 0.01, -0.057, 0.019, 0.04, 0.054)
    tube(
      hood,
      blue,
      0.011,
      [s * 0.056, 0.121, -0.091],
      [s * 0.054, 0.147, -0.023],
      [s * 0.054, 0.128, 0.061],
      [s * 0.05, 0.084, 0.088],
    )
  }
  ball(hood, black, 0, -0.034, -0.174, 0.031, 0.04, 0.034)
  cyl(hood, black, 0, -0.102, -0.181, 0.052, 0.051, 0.052, PI / 2)
  cyl(hood, silver, 0, -0.102, -0.21, 0.038, 0.009, 0.038, PI / 2)
  cyl(hood, slate, 0, -0.102, -0.218, 0.026, 0.013, 0.026, PI / 2)
  const breath = joint(hood, 'Exhaust', -0.042, -0.091, -0.197)
  const limbs = []
  let tip
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'Left ' : 'Right '
    const arm = joint(body, side + 'shoulder', 0.216 * s, 0, -0.419)
    const forearm = joint(arm, side + 'elbow', 0, 0, 0.299)
    const wrist = joint(forearm, side + 'wrist', 0, 0, -0.26)
    ball(arm, blue, 0, 0, 0, 0.082, 0.083, 0.102)
    put(
      arm,
      sections([
        [-0.04, 0.072, 0.072],
        [0.066, 0.081, 0.081],
        [0.14, 0.07, 0.071],
        [0.256, 0.054, 0.055],
        [0.305, 0.048, 0.049],
      ]),
      slate,
    )
    cyl(arm, yellow, 0, 0, 0.08, 0.081, 0.034, 0.081, PI / 2)
    ball(forearm, black, 0, 0, 0, 0.063, 0.062, 0.061)
    put(
      forearm,
      sections([
        [-0.272, 0.041, 0.037],
        [-0.2, 0.046, 0.042],
        [-0.088, 0.061, 0.061],
        [0.006, 0.049, 0.051],
      ]),
      black,
    )
    cyl(forearm, blue, 0, 0, -0.153, 0.056, 0.06, 0.056, PI / 2)
    cyl(forearm, slate, 0, 0, -0.222, 0.051, 0.052, 0.051, PI / 2)
    ball(wrist, black, 0, 0, -0.058, 0.049, 0.032, 0.083)
    ball(wrist, yellow, 0, 0.016, -0.052, 0.046, 0.021, 0.053)
    for (let j = 0; j < 4; j++)
      ball(wrist, slate, s * (j - 1.5) * 0.019, 0, -0.121, 0.012, 0.018, 0.054 - 0.004 * Math.abs(1 - j))
    ball(wrist, black, -s * 0.046, -0.007, -0.066, 0.018, 0.02, 0.047, 0, s * 0.48)
    if (s < 0) {
      cyl(forearm, silver, 0, 0.046, -0.222, 0.036, 0.023, 0.036)
      cyl(forearm, ice, 0, 0.059, -0.222, 0.027, 0.005, 0.027)
      box(forearm, black, 0, 0.064, -0.222, 0.032, 0.006, 0.008)
    } else {
      // Retractable pneumatic spear, guides and hand guard.
      const gun = joint(wrist, 'Speargun', 0.019, 0.046, -0.071)
      cyl(gun, slate, 0, 0, -0.166, 0.024, 0.572, 0.024, PI / 2)
      cyl(gun, silver, 0, 0.024, -0.243, 0.006, 0.662, 0.006, PI / 2)
      for (const z of [0.105, -0.068, -0.42]) cyl(gun, yellow, 0, 0, z, 0.028, 0.044, 0.028, PI / 2)
      box(gun, black, 0, -0.049, -0.008, 0.032, 0.102, 0.04, -0.2)
      for (const k of [-1, 1])
        tube(gun, orange, 0.005, [k * 0.018, 0.019, 0.05], [k * 0.031, 0, -0.084], [k * 0.026, 0, -0.417])
      put(gun, new T.ConeGeometry(0.015, 0.09, 10), silver, 0, 0.024, -0.612, 1, 1, 1, -PI / 2)
      tip = joint(gun, 'Spear tip', 0, 0.024, -0.657)
    }

    const thigh = joint(group, side + 'hip', 0.091 * s, 0, 0.068)
    const shin = joint(thigh, side + 'knee', 0, 0, 0.405)
    const ankle = joint(shin, side + 'ankle', 0, 0, 0.4)
    put(
      thigh,
      sections([
        [-0.038, 0.078, 0.087],
        [0.052, 0.098, 0.109],
        [0.16, 0.092, 0.093],
        [0.32, 0.071, 0.071],
        [0.409, 0.063, 0.063],
      ]),
      black,
    )
    tube(thigh, blue, 0.014, [s * 0.09, 0.026, 0.048], [s * 0.09, 0.024, 0.166], [s * 0.065, 0.024, 0.36])
    cyl(thigh, slate, 0, 0, 0.242, 0.087, 0.039, 0.085, PI / 2)
    box(thigh, slate, s * 0.082, 0.007, 0.192, 0.039, 0.104, 0.155)
    box(thigh, orange, s * 0.104, 0.008, 0.142, 0.009, 0.071, 0.023)
    ball(shin, slate, 0, 0, 0, 0.073, 0.073, 0.087)
    ball(shin, black, 0, -0.052, 0.003, 0.056, 0.03, 0.075)
    put(
      shin,
      sections([
        [0, 0.061, 0.061],
        [0.118, 0.069, 0.074, 0.014],
        [0.172, 0.065, 0.07, 0.011],
        [0.34, 0.044, 0.044],
        [0.415, 0.043, 0.04],
      ]),
      black,
    )
    for (const z of [0.314, 0.353]) cyl(shin, z < 0.32 ? blue : yellow, 0, 0, z, 0.05, 0.019, 0.05, PI / 2)
    ball(ankle, slate, 0, 0, 0.062, 0.065, 0.064, 0.124)
    ball(ankle, black, 0, -0.027, 0.137, 0.077, 0.048, 0.125)
    put(
      ankle,
      sections(
        [
          [0.047, 0.05, 0.014],
          [0.159, 0.087, 0.021],
          [0.355, 0.112, 0.011],
          [0.54, 0.119, 0.007],
        ],
        14,
      ),
      yellow,
      0,
      -0.058,
      0,
    )
    for (const k of [-1, 1]) {
      tube(
        ankle,
        black,
        0.011,
        [k * 0.061, -0.032, 0.093],
        [k * 0.087, -0.055, 0.18],
        [k * 0.102, -0.058, 0.338],
        [k * 0.118, -0.058, 0.539],
      )
      tube(
        ankle,
        orange,
        0.006,
        [k * 0.047, -0.037, 0.177],
        [k * 0.044, -0.043, 0.33],
        [k * 0.032, -0.05, 0.492],
      )
    }
    put(
      ankle,
      sections([
        [0.221, 0.023, 0.012],
        [0.394, 0.018, 0.008],
        [0.542, 0.049, 0.007],
      ]),
      slate,
      0,
      -0.052,
      0,
    )
    limbs.push({ s, thigh, shin, ankle, arm, forearm, wrist })
  }
  finish(material)
  const muzzle = v(),
    bubbles = v(),
    direction = v(),
    right = v(),
    up = v(),
    worldUp = v(0, 1, 0)
  const pose = new T.Matrix4(),
    orientation = new T.Quaternion()
  let phase = 0,
    intensity = 0,
    bank = 0,
    initialized = false
  function update(time, dt, p, forward, speed, strike = 0) {
    tick.value = time
    const dtSafe = Math.min(0.12, Math.max(0, dt))
    const damp = T.MathUtils.damp
    intensity = damp(intensity, T.MathUtils.clamp(speed, 0, 1), 6, dtSafe)
    phase += dtSafe * (2.55 + 4.4 * intensity)
    direction.copy(forward)
    if (direction.lengthSq() < 1e-8) direction.set(1, 0, 0)
    direction.normalize()
    if (Math.abs(direction.y) > 0.9999) direction.x += 0.016
    direction.normalize()
    right.crossVectors(direction, worldUp).normalize()
    up.crossVectors(right, direction).normalize()
    orientation.setFromRotationMatrix(pose.makeBasis(right, up, direction.negate()))
    bank = damp(bank, Math.sin(phase) * 0.064 * intensity, 4, dtSafe)
    if (!initialized) group.quaternion.copy(orientation)
    else group.quaternion.slerp(orientation, 1 - Math.exp(-dtSafe * 12))
    initialized = true
    group.position.set(p.x, p.y + 0.019 * sin(time * 2.14), p.z)
    body.rotation.z = bank
    body.rotation.y = sin(phase) * 0.045 * intensity
    hood.rotation.x = -0.13 + 0.035 * sin(time * 1.7)
    hood.rotation.y = 0.093 * sin(time * 1.21)
    for (const { s, thigh, shin, ankle, arm, forearm, wrist } of limbs) {
      const kick = phase + (s < 0 ? PI : 0)
      const strength = 0.28 + 0.72 * intensity
      thigh.rotation.x = 0.115 + strength * 0.316 * sin(kick)
      thigh.rotation.y = s * (0.084 + 0.022 * sin(kick + 0.1))
      shin.rotation.x = -0.096 - strength * 0.395 * (0.5 + 0.5 * sin(kick - 0.84))
      ankle.rotation.x = 0.118 + 0.33 * strength * sin(kick - 1.56)
      ankle.rotation.y = s * 0.095
      ankle.rotation.z = s * 0.085
      const action = s < 0 ? T.MathUtils.clamp(strike, 0, 1) : 0
      const stroke = sin(kick * 0.5) * (0.075 + 0.11 * intensity)
      arm.rotation.set(1.04 + stroke + action * 1.68, s * (0.33 + 0.072 * cos(kick)), 0)
      forearm.rotation.set(-1.18 - stroke * 0.78 - action * 1.21, s * 0.06, 0)
      wrist.rotation.x = 0.08 - 0.47 * action
      wrist.rotation.y = -s * 0.12
    }
    group.updateMatrixWorld(true)
    muzzle.setFromMatrixPosition(tip.matrixWorld)
    bubbles.setFromMatrixPosition(breath.matrixWorld)
  }
  function dispose() {
    group.removeFromParent()
    group.traverse((m) => m.geometry?.dispose())
    material.dispose()
    group.clear()
  }
  return { group, update, muzzle, bubbles, dispose }
}

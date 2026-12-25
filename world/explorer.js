import { outfitFabric } from './surfaces.js'
import * as T from '../vendor/three.module.min.js'

// Join immobile details in joint-local space. A joint can contain ribbons,
// clasps and individual hairs without issuing a draw call per ornament.
function bindJoint(joint, finish, brass) {
  const points = [],
    normals = [],
    uvs = [],
    colors = [],
    indices = [],
    surfaces = []
  const position = new T.Vector3(),
    normalMatrix = new T.Matrix3()
  for (const part of [...joint.children]) {
    if (!part.isMesh) continue
    part.updateMatrix()
    normalMatrix.getNormalMatrix(part.matrix)
    const { position: pos, normal, uv } = part.geometry.attributes
    const start = points.length / 3
    const pigment = part.material.color
    for (let i = 0; i < pos.count; i++) {
      position.fromBufferAttribute(pos, i).applyMatrix4(part.matrix).toArray(points, points.length)
      position.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix).toArray(normals, normals.length)
      uvs.push(uv.getX(i), uv.getY(i))
      colors.push(pigment.r, pigment.g, pigment.b)
      surfaces.push(part.material.map ? 1 : 0, pigment.getHex() === brass ? 1 : 0)
    }
    const order = part.geometry.index
    for (let i = 0; i < (order?.count ?? pos.count); i++) indices.push(start + (order ? order.getX(i) : i))
    joint.remove(part)
  }
  if (!indices.length) return
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('finish', new T.Float32BufferAttribute(surfaces, 2))
  geometry.setIndex(indices)
  const mesh = new T.Mesh(geometry, finish)
  mesh.castShadow = mesh.receiveShadow = true
  joint.add(mesh)
}

function costume(fabric) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    map: fabric,
    roughness: 0.77,
    metalness: 0,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 finish; varying vec2 weave;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     weave=finish;
   `,
      )
    shader.fragmentShader =
      'varying vec2 weave;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     diffuseColor.rgb *= mix(vec3(1.), texture2D(map,vMapUv).rgb, weave.x);
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
     #include <roughnessmap_fragment>
     roughnessFactor=mix(roughnessFactor,.28,weave.y);
   `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
     #include <metalnessmap_fragment>
     metalnessFactor=.36*weave.y;
   `,
        )
  }
  return material
}

// All joints use local coordinates. The explorer looks down the negative Z axis.
export function explorer(scene) {
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    return g
  }
  const fabric = outfitFabric()
  const paints = new Map(),
    sphere = new T.SphereGeometry(1, 16, 10)
  function mesh(parent, geo, color, x, y, z) {
    if (!paints.has(color))
      paints.set(
        color,
        new T.MeshStandardMaterial({
          color,
          map: [brass, skin, 0xffffff, 0x382135].includes(color) ? null : fabric,
          roughness: color === brass ? 0.32 : 0.78,
          metalness: color === brass ? 0.42 : 0,
        }),
      )
    const m = new T.Mesh(geo, paints.get(color))
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }
  const ball = (g, color, x, y, z, w, h, d, angle = 0) => {
    const m = mesh(g, sphere, color, x, y, z)
    m.scale.set(w, h, d)
    m.rotation.z = angle
    return m
  }
  const lathe = (g, color, profile, zScale = 1) => {
    const geo = new T.LatheGeometry(
      profile.map(([y, x]) => new T.Vector2(x, y)),
      48,
    )
    const { position } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i),
        a = Math.atan2(x, z)
      if (g === head) {
        const edge = T.MathUtils.smoothstep(Math.hypot(x, z), 0.36, 0.54)
        position.setY(i, y + edge * (0.054 * Math.cos(2 * a + 0.6) + 0.027 * Math.sin(3 * a)) + 0.02 * x)
      } else if (g === body) {
        const w =
          1 +
          (0.038 * Math.sin(11 * a + 3 * y) + 0.024 * Math.sin(6 * a - 2 * y)) *
            (1 - T.MathUtils.smoothstep(y, -0.1, 0.21))
        position.setXYZ(i, x * w, y + 0.011 * Math.sin(3 * a), z * w)
      }
    }
    geo.computeVertexNormals()
    const m = mesh(g, geo, color, 0, 0, 0)
    m.scale.z = zScale
    return m
  }
  // Swept, tapered volumes for curled locks, plume barbs and long wingtips.
  function taper(parent, color, control, radius, depth = 1, segments = 10) {
    const path = new T.CatmullRomCurve3(control.map((x) => new T.Vector3(...x)))
    const geo = new T.TubeGeometry(path, segments, radius, 7)
    const pos = geo.attributes.position
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        center = path.getPointAt(t)
      const w = 0.025 + 0.975 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.37)), 0.68)
      for (let k = 0; k <= 7; k++) {
        const j = i * 8 + k
        pos.setXYZ(
          j,
          center.x + (pos.getX(j) - center.x) * w,
          center.y + (pos.getY(j) - center.y) * w,
          center.z + (pos.getZ(j) - center.z) * w * depth,
        )
      }
    }
    geo.computeVertexNormals()
    return mesh(parent, geo, color, 0, 0, 0)
  }
  const brass = 0xffbf4c,
    navy = 0x123552,
    teal = 0x157f83,
    ivory = 0xffedc9,
    leather = 0x653426,
    skin = 0xffb37d,
    hair = 0x432336,
    red = 0xda2933
  const player = group(scene),
    body = group(player, 0, 0.747),
    head = group(body, 0, 0.86)
  body.scale.set(0.94, 1, 0.94)
  head.scale.set(0.9, 0.87, 0.9)
  lathe(
    body,
    teal,
    [
      [-0.14, 0],
      [-0.14, 0.36],
      [-0.08, 0.355],
      [0.14, 0.255],
      [0.33, 0.31],
      [0.47, 0.32],
      [0.55, 0.22],
      [0.56, 0],
    ],
    0.81,
  )
  lathe(
    body,
    brass,
    [
      [-0.13, 0.364],
      [-0.094, 0.36],
    ],
    0.82,
  )
  lathe(
    body,
    leather,
    [
      [0.055, 0.303],
      [0.14, 0.275],
    ],
    0.83,
  )
  ball(head, skin, 0, 0, -0.025, 0.347, 0.351, 0.325)
  ball(head, hair, 0, 0.06, 0.074, 0.381, 0.36, 0.325)
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.18
    const strand = (angle, radius, y) => [Math.sin(angle) * radius, y, Math.cos(angle) * radius]
    const length = 0.26 + 0.045 * Math.cos(5 * i) - 0.08 * Math.pow(i / 9, 2)
    taper(
      head,
      [0x462732, 0x693830, 0x542533][(i + 9) % 3],
      [
        strand(a - 0.26, 0.311, 0.23),
        strand(a - 0.15, 0.362, 0.084),
        strand(a, 0.372, -0.073),
        strand(a + 0.084, 0.346, -0.176),
        strand(a - 0.05, 0.34 + 0.04 * Math.cos(i * 6), -length),
      ],
      0.074,
    )
    taper(
      head,
      0x95533d,
      [strand(a - 0.14, 0.423, 0.07), strand(a, 0.448, -0.057), strand(a + 0.1, 0.39, -0.18)],
      0.008,
      1,
      6,
    )
  }
  for (const s of [-1, 1]) {
    ball(head, skin, 0.327 * s, -0.045, -0.061, 0.07, 0.09, 0.054)
    ball(head, 0x382135, 0.132 * s, -0.027, -0.322, 0.038, 0.067, 0.027)
    ball(head, 0xffffff, 0.132 * s - 0.009, -0.006, -0.346, 0.013, 0.016, 0.009)
    ball(head, 0xf38b71, 0.201 * s, -0.099, -0.269, 0.046, 0.023, 0.021)
    ball(head, hair, 0.141 * s, 0.086, -0.312, 0.065, 0.014, 0.015, -0.12 * s)
    ball(head, hair, 0.26 * s, 0.15, -0.19, 0.093, 0.207, 0.101, s * 0.5)
  }
  ball(head, 0x913634, 0, -0.14, -0.324, 0.042, 0.012, 0.009)
  // Curved brim, leather crown band, brass-rimmed flight goggles and layered plume.
  lathe(head, 0xe49037, [
    [0.126, 0],
    [0.12, 0.36],
    [0.104, 0.49],
    [0.13, 0.566],
    [0.16, 0.56],
    [0.181, 0.43],
    [0.24, 0.387],
    [0.36, 0.332],
    [0.423, 0.28],
    [0.435, 0.16],
    [0.46, 0],
  ])
  lathe(head, leather, [
    [0.198, 0.415],
    [0.279, 0.389],
  ])
  lathe(head, brass, [
    [0.127, 0.567],
    [0.145, 0.569],
    [0.158, 0.565],
  ])
  for (const s of [-1, 1]) {
    ball(head, brass, s * 0.144, 0.302, -0.365, 0.125, 0.116, 0.055)
    ball(head, navy, s * 0.144, 0.302, -0.395, 0.103, 0.094, 0.049)
    ball(head, 0x54b8dc, s * 0.144, 0.322, -0.429, 0.068, 0.043, 0.016, -0.25)
    ball(head, ivory, s * 0.144 - 0.024, 0.342, -0.443, 0.024, 0.011, 0.007)
  }
  ball(head, leather, 0, 0.3, -0.386, 0.069, 0.023, 0.024)
  const plume = group(head, -0.31, 0.235, 0.202)
  const stem = (t) => [-0.19 * t - 0.124 * t * t, 0.49 * t - 0.085 * t * t, 0.045 * t]
  taper(plume, red, [stem(0), stem(0.28), stem(0.68), stem(1)], 0.078, 0.25)
  for (let i = 1; i <= 11; i++) {
    for (const side of [-1, 1]) {
      const t = i / 13
      const [x, y, z] = stem(t),
        w = 0.084 * Math.sin(Math.PI * t) ** 0.61
      taper(
        plume,
        i > 9 ? brass : i % 2 ? 0xf54023 : 0xcd2128,
        [
          [x, y, z],
          [x + side * w * 0.48 - 0.021, y + 0.057 + side * w * 0.21, z],
          [x + side * w - 0.066, y + 0.104 + side * w * 0.55, z],
        ],
        0.027,
        0.58,
        5,
      )
    }
  }
  taper(
    plume,
    0xffb637,
    [0, 0.36, 0.65, 1].map((t) => {
      const [x, y, z] = stem(t)
      return [x, y, z + 0.02]
    }),
    0.009,
  )
  // Tooled crown band, buckle and rivets.
  for (let i = -10; i <= 10; i++) {
    const a = i * 0.18
    ball(head, i % 3 ? 0xb77847 : brass, Math.sin(a) * 0.402, 0.237, Math.cos(a) * 0.402, 0.013, 0.013, 0.013)
  }
  ball(head, brass, 0, 0.235, 0.405, 0.074, 0.043, 0.012)
  ball(head, navy, 0, 0.235, 0.414, 0.053, 0.025, 0.009)
  ball(plume, brass, 0, 0, 0.02, 0.065, 0.065, 0.045)
  ball(body, red, 0, 0.55, 0, 0.367, 0.117, 0.31)
  ball(body, 0xff4a37, 0, 0.49, 0.01, 0.354, 0.085, 0.303, 0.11)
  const pack = group(body, 0, 0.235, 0.276)
  ball(pack, leather, 0, 0, 0, 0.274, 0.278, 0.173)
  ball(pack, 0xae562e, 0, -0.014, 0.026, 0.261, 0.242, 0.162)
  ball(pack, 0xd77d3d, 0, 0.088, 0.069, 0.27, 0.135, 0.146)
  ball(pack, brass, 0, 0.037, 0.213, 0.079, 0.079, 0.017)
  ball(pack, navy, 0, 0.037, 0.23, 0.061, 0.061, 0.012)
  for (let i = 0; i < 4; i++) ball(pack, brass, 0, 0.037, 0.245, 0.012, 0.053, 0.006, (i * Math.PI) / 4)
  const scroll = mesh(pack, new T.CylinderGeometry(0.075, 0.075, 0.64, 24), ivory, 0, 0.253, 0.048)
  scroll.rotation.z = Math.PI / 2
  const joints = []
  const collar = lathe(
    body,
    0xcc252b,
    [
      [0.466, 0.31],
      [0.481, 0.36],
      [0.51, 0.37],
      [0.526, 0.36],
    ],
    0.91,
  )
  collar.rotation.z = 0.081
  collar.position.x = 0.041
  const lining = lathe(
    body,
    0xff9331,
    [
      [0.47, 0.363],
      [0.48, 0.363],
    ],
    0.92,
  )
  lining.rotation.z = 0.081
  lining.position.x = 0.041
  taper(
    body,
    ivory,
    [
      [0, 0.13, -0.22],
      [0, 0.32, -0.255],
      [0, 0.47, -0.27],
    ],
    0.013,
  )
  ball(body, brass, 0, 0.096, -0.245, 0.073, 0.049, 0.012)
  ball(body, navy, 0, 0.096, -0.254, 0.05, 0.03, 0.009)
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.122
    ball(
      pack,
      0xffc977,
      0.263 * Math.sin(a),
      0.084 - 0.118 * Math.cos(a),
      0.071 + 0.123 * Math.cos(a),
      0.007,
      0.007,
      0.007,
    )
  }
  for (const s of [-1, 1]) {
    for (const x of [0.18, 0.298])
      mesh(
        pack,
        new T.CylinderGeometry(0.081, 0.081, 0.035, 20),
        x > 0.2 ? brass : leather,
        s * x,
        0.253,
        0.048,
      ).rotation.z = Math.PI / 2
    const strap = new T.CatmullRomCurve3([
      new T.Vector3(0.158 * s, 0.2, 0.117),
      new T.Vector3(0.158 * s, 0.07, 0.183),
      new T.Vector3(0.158 * s, -0.055, 0.154),
      new T.Vector3(0.158 * s, -0.163, 0.11),
    ])
    mesh(pack, new T.TubeGeometry(strap, 10, 0.021, 6, false), leather, 0, 0, 0)
    ball(pack, brass, 0.158 * s, -0.024, 0.179, 0.032, 0.034, 0.012)
    ball(pack, brass, 0.158 * s, 0.142, 0.174, 0.014, 0.014, 0.011)
    const shoulder = new T.CatmullRomCurve3([
      new T.Vector3(s * 0.207, 0.096, -0.164),
      new T.Vector3(s * 0.18, 0.292, -0.206),
      new T.Vector3(s * 0.204, 0.46, -0.195),
      new T.Vector3(s * 0.242, 0.507, 0.014),
      new T.Vector3(s * 0.181, 0.363, 0.228),
    ])
    mesh(body, new T.TubeGeometry(shoulder, 14, 0.031, 8), leather, 0, 0, 0)
    ball(body, brass, 0.181 * s, 0.281, -0.227, 0.043, 0.027, 0.016)
    ball(body, leather, 0.181 * s, 0.281, -0.241, 0.025, 0.012, 0.006)
    const pouch = group(pack, s * 0.232, -0.084, 0.027)
    pouch.rotation.z = s * 0.135
    lathe(
      pouch,
      0x763926,
      [
        [-0.14, 0],
        [-0.132, 0.068],
        [-0.1, 0.088],
        [0.074, 0.081],
        [0.082, 0],
      ],
      1.35,
    )
    lathe(
      pouch,
      0xbb622d,
      [
        [0.024, 0.09],
        [0.061, 0.095],
        [0.091, 0.077],
        [0.096, 0],
      ],
      1.39,
    )
    ball(pouch, brass, 0, 0.035, 0.124, 0.019, 0.019, 0.011)
    const thigh = group(body, 0.145 * s, -0.018),
      knee = group(thigh, 0, -0.341)
    lathe(
      thigh,
      navy,
      [
        [-0.396, 0],
        [-0.369, 0.095],
        [-0.33, 0.113],
        [-0.286, 0.119],
        [-0.26, 0.104],
        [-0.247, 0.122],
        [-0.219, 0.115],
        [-0.11, 0.131],
        [0.038, 0.142],
        [0.044, 0],
      ],
      1.09,
    )
    lathe(
      knee,
      leather,
      [
        [-0.327, 0],
        [-0.286, 0.107],
        [-0.2, 0.101],
        [-0.183, 0.122],
        [-0.156, 0.11],
        [-0.096, 0.116],
        [0.014, 0.116],
        [0.02, 0],
      ],
      1.07,
    )
    lathe(
      knee,
      0xcd7537,
      [
        [-0.208, 0.112],
        [-0.193, 0.115],
      ],
      1.08,
    )
    lathe(
      knee,
      brass,
      [
        [-0.113, 0.118],
        [-0.099, 0.12],
      ],
      1.08,
    )
    ball(knee, leather, 0, -0.117, 0, 0.111, 0.189, 0.111)
    ball(knee, 0x9d5431, 0, -0.051, 0, 0.126, 0.063, 0.126)
    lathe(
      knee,
      brass,
      [
        [-0.049, 0.127],
        [-0.027, 0.127],
      ],
      1.014,
    )
    ball(knee, leather, 0, -0.262, -0.047, 0.126, 0.088, 0.195)
    ball(knee, 0x281e2c, 0, -0.343, -0.047, 0.128, 0.045, 0.195)
    const arm = group(body, 0.327 * s, 0.422),
      elbow = group(arm, 0, -0.215)
    ball(arm, ivory, 0, -0.09, 0, 0.119, 0.18, 0.126)
    ball(arm, teal, 0, -0.023, 0, 0.129, 0.134, 0.137)
    lathe(arm, 0x145768, [
      [-0.14, 0.126],
      [-0.09, 0.135],
    ])
    lathe(arm, brass, [
      [-0.137, 0.128],
      [-0.124, 0.13],
    ])
    ball(arm, brass, s * 0.131, -0.035, 0, 0.013, 0.045, 0.045)
    ball(elbow, ivory, 0, -0.069, 0, 0.095, 0.155, 0.098)
    ball(elbow, leather, 0, -0.18, 0, 0.099, 0.123, 0.104)
    ball(elbow, brass, 0, -0.134, 0, 0.106, 0.028, 0.108)
    ball(elbow, 0x9f5331, -0.066 * s, -0.217, -0.059, 0.047, 0.064, 0.049)
    const wing = group(pack, 0.13 * s, 0.148, -0.038)
    // Individually tapered, overlapping flight feathers with two rows of coverts.
    for (let i = 0; i < 12; i++) {
      const u = i / 11,
        length = 2.14 - 1.45 * u
      const base = s * (0.23 + 0.57 * (1 - u))
      const feather = (color, reach, y, width, height, offset = 0) => {
        const line = (t) => {
          const r = t * reach * length
          return [
            base + s * (r * Math.cos(0.14 + 1.14 * u) - 0.11),
            0.26 * (1 - u) + y + r * (0.21 - 0.47 * u) - 0.076 * r * r,
            0.03 * i + offset + r * Math.sin(0.14 + 1.14 * u) + r * r * 0.076,
          ]
        }
        const model = taper(wing, color, [line(0), line(0.3), line(0.65), line(1)], width, height / width)
        return model
      }
      feather(i % 2 ? 0xffdda9 : ivory, 1.085, 0, 0.074, 0.211)
      feather(i % 2 ? 0x218999 : 0x125a7c, 0.73, 0.068, 0.075, 0.189)
      feather(i % 2 ? brass : 0xee8d28, 0.55, 0.115, 0.072, 0.159)
      feather(0xffefbb, 0.49, 0.18, 0.02, 0.019)
    }
    ball(wing, 0xad511b, s * 0.38, 0.165, 0.062, 0.49, 0.108, 0.172, s * 0.19)
    ball(wing, brass, s * 0.355, 0.194, 0.094, 0.477, 0.108, 0.172, s * 0.21)
    ball(wing, navy, s * 0.39, 0.26, 0.089, 0.35, 0.058, 0.132, s * 0.225)
    joints.push({ s, arm, elbow, thigh, knee, wing })
  }
  const finish = costume(fabric)
  const groups = []
  body.traverse((o) => {
    if (o.isGroup) groups.push(o)
  })
  groups.forEach((g) => bindJoint(g, finish, brass))
  const cloth = new T.PlaneGeometry(1, 1, 2, 20)
  const ribbon = mesh(body, cloth, red, 0, 0, 0)
  ribbon.material = ribbon.material.clone()
  ribbon.material.side = T.DoubleSide
  ribbon.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float hem=min(fract(vMapUv.x*.5),1.-fract(vMapUv.x*.5));
      if((hem<.11 && hem>.045)||abs(vMapUv.y-.14)<.016) diffuseColor.rgb=vec3(1.,.57,.13);
    `,
    )
  }
  ribbon.frustumCulled = false
  const points = cloth.attributes.position
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.44, 32),
    new T.MeshBasicMaterial({ color: 0x47251c, transparent: true, opacity: 0.23, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.004
  player.add(shadow)
  let lastTime,
    motion = 0
  return {
    player,
    animate(t, step, moving, flight, bank) {
      const dt = lastTime === undefined ? 0 : Math.min(0.12, Math.max(0, t - lastTime))
      lastTime = t
      motion += ((moving ? 1 : 0) - motion) * (1 - Math.exp(-dt * 12))
      const stride = motion * (1 - flight)
      shadow.visible = flight < 0.02
      body.position.y =
        0.747 +
        0.045 * stride * Math.abs(Math.sin(step)) +
        0.012 * Math.sin(t * 2.8) +
        flight * (0.1 + 0.084 * Math.sin(t * 3))
      body.rotation.x = -0.11 * stride - flight * (0.42 + 0.53 * motion)
      body.rotation.z = bank + 0.032 * Math.sin(step) * stride + 0.013 * Math.cos(t * 2.4) * (1 - flight)
      body.rotation.y = -0.093 * stride * Math.sin(step)
      pack.rotation.z = -0.038 * Math.sin(step) * stride
      pack.rotation.x = 0.026 * Math.sin(t * 2.8) + 0.07 * Math.sin(2 * step) * stride
      head.rotation.x = 0.035 * Math.sin(t * 2.6) + flight * 0.43
      head.rotation.y = 0.066 * stride * Math.sin(step) + 0.085 * Math.sin(t * 1.7) * (1 - stride)
      plume.rotation.z = 0.11 * Math.cos(t * 5)
      for (let i = 0; i <= 20; i++) {
        const u = i / 20,
          wave = Math.sin(7 * u - 4 * t),
          lift = Math.max(stride * 0.65, flight)
        for (let j = -1; j <= 1; j++) {
          const v = u - (i === 20 && !j ? 0.072 : 0)
          points.setXYZ(
            i * 3 + j + 1,
            -0.22 - v * (0.58 + 0.12 * wave) + j * 0.097,
            0.52 - v * (0.77 - 0.65 * lift) + v * 0.085 * Math.sin(9 * v - 5 * t) - j * 0.067,
            0.16 + v * (0.42 + 0.73 * lift) + j * 0.04 * wave,
          )
        }
      }
      points.needsUpdate = true
      cloth.computeVertexNormals()
      for (const { s, arm, elbow, thigh, knee, wing } of joints) {
        const phase = s * Math.sin(step) * stride
        thigh.rotation.x = phase * 0.65 - 0.22 * flight
        knee.rotation.x = -Math.max(0, s * Math.cos(step)) * 0.93 * stride - 0.24 * flight
        arm.rotation.z = s * (0.17 + 0.04 * Math.sin(t * 3) + flight * 1.27)
        arm.rotation.x = -phase * 0.66
        elbow.rotation.x = 0.17 + 0.46 * stride
        wing.visible = flight > 0.01
        wing.scale.setScalar(flight)
        const beat = t * 3.8
        wing.rotation.z = s * (0.31 * Math.sin(beat) + 0.09 * Math.sin(beat * 2) + 0.18)
        wing.rotation.y = s * (0.09 * Math.cos(beat) - 0.15 * (1 - flight))
        wing.rotation.x = 0.097 * Math.sin(beat + 0.78)
      }
    },
  }
}

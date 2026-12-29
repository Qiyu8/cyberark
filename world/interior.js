import { floorPlan } from './hall-levels.js'
import { steppedHall, libraryFloor, bookSpiral, observatory } from './hall-architecture.js'
import { hallTheme } from './hall-themes.js'
import { hallDecor } from './hall-decor.js'
import * as T from '../vendor/three.module.min.js'
import { townStyle } from './rank-towns.js'
import { stoneFinish } from './surfaces.js'

const pi = Math.PI
const brass = 0x976539,
  coal = 0x172332,
  wood = 0x57372d,
  cream = 0xffedc6
const hex = (c) => '#' + c.toString(16).padStart(6, '0')

// All four walls carry the same enamel and gilt crest, but its engraving follows the ranking.
function crest(canvas, theme, title, style) {
  const ctx = canvas.getContext('2d')
  const [ink] = style
  const grad = ctx.createLinearGradient(0, 0, 0, 480)
  grad.addColorStop(0, hex(ink))
  grad.addColorStop(1, '#0a1621')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1536, 480)
  ctx.lineWidth = 4
  ctx.strokeStyle = '#c59049'
  ctx.strokeRect(13, 13, 1510, 454)
  ctx.lineWidth = 1
  ctx.strokeRect(22, 22, 1492, 436)
  ctx.fillStyle = '#edcb86'
  for (const i of [60, 1476])
    for (const j of [59, 421]) {
      ctx.save()
      ctx.translate(i, j)
      ctx.rotate(pi / 4)
      ctx.fillRect(-14, -14, 28, 28)
      ctx.restore()
    }
  ctx.save()
  ctx.translate(768, 143)
  ctx.strokeStyle = '#f6ce80'
  ctx.lineWidth = 4
  for (let i = 0; i < 48; i++) {
    ctx.rotate(pi / 24)
    const length = i % 6 === 0 ? 35 : i % 2 ? 9 : 19
    ctx.fillRect(0, -73 - length, 2, length)
  }
  ctx.beginPath()
  ctx.arc(0, 0, 67, 0, 2 * pi)
  ctx.stroke()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  const emblems = {
    book: 'M0 -22Q-14 -36 -44 -31V26Q-12 20 0 34Q12 20 44 26V-31Q14 -36 0 -22V34M-35 -17L-13 -13M-35 -5L-13 -1M35 -17L13 -13M35 -5L13 -1',
    music:
      'M-16 25V-22L33 -34V13M-16 -9L33 -21M-16 25A13 10 0 1 1 -42 25A13 10 0 1 1 -16 25M33 13A13 10 0 1 1 7 13A13 10 0 1 1 33 13',
    portrait: 'M0 -40A19 19 0 1 1 0 -2A19 19 0 1 1 0 -40M-39 35Q-38 -3 0 3Q38 -3 39 35Z',
    film: 'M-40 -32H40V32H-40ZM-12 -17L17 0L-12 17ZM-40 -22H40M-40 22H40',
    art: 'M-46 -32H46V32H-46ZM-44 25L-15 -9L4 14L17 0L45 30M32 -14A6 6 0 1 1 20 -14A6 6 0 1 1 32 -14',
    nature: 'M-24 31Q-58 -32 37 -42Q50 32 -24 31L-37 45M-24 31L20 -21M-7 10V-16M-7 10H18',
    history: 'M-47 -19L0 -44L47 -19ZM-42 -9H42M-30 -9V26M-10 -9V26M10 -9V26M30 -9V26M-42 26H42M-46 36H46',
    science:
      'M-16 -41H16M-10 -41V-10L-37 30Q-40 37 -30 37H30Q40 37 37 30L10 -10V-41M-22 10H22M-5 23H-2M7 30H9',
    games:
      'M-50 19L-42 -15Q-36 -38 -14 -24H14Q36 -38 42 -15L50 19Q43 47 17 16H-17Q-42 47 -50 19ZM-32 -4H-12M-22 -14V6M20 3H23M30 -8H33',
    sport:
      'M-25 -38H25Q25 10 0 13Q-25 10 -25 -38ZM25 -30H45Q45 -2 18 0M-25 -30H-45Q-45 -2 -18 0M0 13V35M-22 37H22',
    market: 'M-44 -11L-23 -35H23L44 -11L0 39ZM-44 -11H44M-18 -11L0 39L18 -11L0 -35L-18 -11',
    forum: 'M-43 -33H43V17H0L-23 39V17H-43ZM-26 -15H26M-26 -2H9',
  }
  ctx.stroke(new Path2D(emblems[theme.type] || emblems.book))
  ctx.restore()
  ctx.fillStyle = '#fff2ca'
  ctx.textAlign = 'center'
  ctx.font = 'bold 114px SimSun, STSong, serif'
  ctx.fillText(title, 768, 371, 1410)
  for (const s of [-1, 1]) {
    ctx.save()
    ctx.translate(768 + s * 460, 143)
    ctx.fillStyle = '#cb974c'
    ctx.fillRect(-250, -1.5, 500, 3)
    ctx.rotate(pi / 4)
    ctx.fillRect(-11, -11, 22, 22)
    ctx.restore()
  }
}

// Backlit patterned glazing is painted once per room and reused in every bay.
function glass(canvas, style, seed) {
  const ctx = canvas.getContext('2d')
  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, hex(style[0]))
  grad.addColorStop(0.4, '#6795ab')
  grad.addColorStop(0.82, '#ffe5a1')
  grad.addColorStop(1, '#cc8756')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 512)
  ctx.fillStyle = '#fff7c7'
  ctx.beginPath()
  ctx.arc(128, 136, 41, 0, pi * 2)
  ctx.fill()
  ctx.strokeStyle = '#ffe0ab'
  ctx.lineWidth = 2
  for (let i = 0; i < 32; i++) {
    const a = (i * pi) / 16
    ctx.beginPath()
    ctx.moveTo(128 + 50 * Math.cos(a), 136 + 50 * Math.sin(a))
    ctx.lineTo(128 + 106 * Math.cos(a), 136 + 106 * Math.sin(a))
    ctx.stroke()
  }
  for (let n = 0; n < 3; n++) {
    ctx.fillStyle = ['#a9ae90', '#708879', '#385d5b'][n]
    ctx.beginPath()
    for (let i = 0; i <= 32; i++)
      ctx.lineTo(8 * i, 345 + 46 * n + 37 * Math.sin(i * 0.18 + (seed % 9) + n * 9) + 8 * Math.cos(i * 1.67))
    ctx.lineTo(256, 512)
    ctx.lineTo(0, 512)
    ctx.fill()
  }
  ctx.strokeStyle = '#493531'
  ctx.lineWidth = 6
  ctx.fillStyle = '#493531'
  for (const x of [22, 67, 189, 234]) ctx.fillRect(x, 0, 4, 512)
  for (const y of [20, 136, 272, 391, 483]) ctx.fillRect(0, y, 256, 4)
  ctx.beginPath()
  ctx.arc(128, 136, 107, 0, 2 * pi)
  ctx.stroke()
}

export function buildInterior(c, model) {
  const group = new T.Group()
  group.position.set(c.x, 0, c.z)
  const title = c.group?.subName || '方舟典藏'
  group.name = title
  const theme = townStyle(c, model) || { type: 'book', seed: 0, accent: 0x884233 }
  const h = hallTheme(c)
  group.userData.theme = h.id
  const { ink, stone, carpet, trim: gold } = h
  const style = [ink, stone, carpet]
  const emblem = { type: h.id }
  const materials = [],
    geometries = [],
    textures = [],
    batches = []
  function material(mat) {
    materials.push(mat)
    return mat
  }
  function geometry(geo) {
    geometries.push(geo)
    return geo
  }
  const plaster = material(new T.MeshStandardMaterial({ roughness: 0.79 }))
  stoneFinish(plaster)
  const gilt = material(new T.MeshStandardMaterial({ roughness: 0.37, metalness: 0.28 }))
  const luminous = material(new T.MeshBasicMaterial())
  const cube = geometry(new T.BoxGeometry())
  const pillar = geometry(new T.CylinderGeometry(0.47, 0.5, 1, 16))
  const sphere = geometry(new T.SphereGeometry(0.5, 12, 8))
  const hoop = geometry(new T.TorusGeometry(1, 0.028, 6, 48))
  const plane = geometry(new T.PlaneGeometry())
  const decor = hallDecor(h, { sphere, hoop, pillar, luminous, gilt, cube })
  function panel(w, h, paint) {
    if (!globalThis.document) return luminous
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    paint(canvas)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    textures.push(tex)
    return material(new T.MeshBasicMaterial({ map: tex }))
  }
  const plaque = panel(1536, 480, (canvas) => crest(canvas, emblem, title, style))
  const exit = panel(512, 112, (canvas) => {
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#13534f'
    ctx.fillRect(0, 0, 512, 112)
    ctx.strokeStyle = '#f5cc83'
    ctx.lineWidth = 5
    ctx.strokeRect(4, 4, 504, 104)
    ctx.font = 'bold 60px Microsoft YaHei, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff3c7'
    ctx.fillText('出口   ·   回到街道', 256, 75, 475)
  })
  const windowPane = panel(256, 512, (canvas) => glass(canvas, style, theme.seed))
  const tr = new T.Object3D()
  const wallGroups = []
  // Batch independently by wall to cut away only the side crossed by the camera.
  function layer(parent, draw) {
    const sets = new Map()
    function put(geo, mat, tint, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, order = 'XYZ') {
      tr.position.set(x, y, z)
      tr.scale.set(w, h, d)
      tr.rotation.set(rx, ry, rz, order)
      tr.updateMatrix()
      const id = geo.id + '-' + mat.id
      if (!sets.has(id)) sets.set(id, { geo, mat, items: [] })
      sets.get(id).items.push([tr.matrix.clone(), tint])
    }
    function box(tint, x, y, z, w, h, d, rz = 0, mat = plaster) {
      put(cube, mat, tint, x, y, z, w, h, d, 0, 0, rz)
    }
    draw(box, put)
    for (const { geo, mat, items } of sets.values()) {
      const mesh = new T.InstancedMesh(geo, mat, items.length)
      items.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, new T.Color(tint))
      })
      mesh.receiveShadow = mat !== luminous
      batches.push(mesh)
      parent.add(mesh)
    }
  }
  // A velvet backing behind cutaway walls keeps the outside sky out of view at high camera pitch.
  group.add(
    new T.Mesh(
      geometry(new T.BoxGeometry(84, 68, 84)),
      material(new T.MeshBasicMaterial({ side: T.BackSide, color: 0x172132, fog: false })),
    ),
  )
  layer(group, (box, put) => {
    const tools = {
      box,
      put,
      pillar,
      sphere,
      plaster,
      gilt,
      luminous,
      cube,
      hoop,
      group,
      geometry,
      material,
      panel,
    }
    const steps = h.id === 'art' || h.id === 'history'
    if (steps) steppedHall(h, tools)
    else if (h.id === 'book') {
      libraryFloor(tools)
      bookSpiral(tools)
    } else {
      if (h.id === 'science') observatory(tools)
      // The continuous plinth continues below the camera when the near wall is cut away.
      box(0x302634, 0, -0.25, 0, 64, 0.2, 64)
      box(wood, 0, -0.13, 0, 36.4, 0.18, 36.4)
      for (let j = -9; j < 9; j++)
        for (let i = -9; i < 9; i++)
          box((i + j) % 2 ? stone : h.tile, i * 2 + 1, -0.049, j * 2 + 1, 1.99, 0.094, 1.99)
      for (const d of [-1, 1]) {
        box(ink, d * 17.44, 0.004, 0, 1.12, 0.012, 36)
        box(ink, 0, 0.005, d * 17.44, 36, 0.014, 1.12)
        for (const a of [16.97, 17.39, 17.82]) {
          box(gold, d * a, 0.016, 0, 0.041, 0.004, 36)
          box(gold, 0, 0.018, d * a, 36, 0.004, 0.041)
        }
      }
      for (const a of [-15.6, -10.6, -5.55, 5.55, 10.6, 15.6]) {
        box(brass, a, 0.001, 0, 0.064, 0.005, 34)
        box(brass, 0, 0.001, a, 34, 0.005, 0.064)
      }
    }
    for (const e of c.items) {
      const x = e.x - c.x,
        z = e.z - c.z
      const y = floorPlan(c).level(x, z)
      box(ink, x, y + 0.005, z, 2.06, 0.012, 2.06)
      box(gold, x, y + 0.013, z, 1.92, 0.01, 1.92)
      box(wood, x, y + 0.019, z, 1.84, 0.01, 1.84)
    }
    if (steps || h.id === 'book') return
    box(carpet, 0, 0.012, 0, 3.36, 0.026, 35)
    for (const s of [-1, 1]) {
      for (const d of [1.42, 1.57]) box(gold, d * s, 0.028, 0, 0.044, 0.008, 35)
      for (let j = -15; j <= 15; j++) put(cube, gilt, gold, 1.28 * s, 0.03, j, 0.106, 0.009, 0.106, 0, pi / 4)
    }
    for (const z of [-11, 0, 11]) {
      for (const a of [0.87, 1.1]) put(hoop, gilt, gold, 0, 0.034, z, a, a, 0.34, pi / 2)
      for (let i = 0; i < 16; i++) {
        const a = (i * pi) / 8,
          r = i % 2 ? 0.72 : 0.89
        put(cube, gilt, gold, 0, 0.033, z, 0.053, 0.014, r * 2, 0, a)
      }
    }
  })
  for (let j = 0; j < 4; j++) {
    const wall = new T.Group()
    wall.rotation.y = (j * pi) / 2
    group.add(wall)
    wallGroups.push(wall)
    layer(wall, (box, put) => {
      const back = -18
      if (h.id === 'history') {
        box(0x51352c, 0, -1.98, back, 36.25, 4.2, 0.3)
        for (let row = 0; row < 6; row++)
          for (let i = -6; i < 6; i++)
            box(
              [0x865336, 0x996340, 0x73442d][(i + row + 6) % 3],
              i * 3 + 1.5 * (row % 2),
              -0.3 - row * 0.61,
              -17.69,
              2.96,
              0.585,
              0.56,
            )
      }
      box(ink, 0, 5, back, 36.25, 10.3, 0.24)
      box(wood, 0, 0.92, -17.8, 36, 1.84, 0.25)
      for (const y of [0.18, 1.55, 1.78, 7.68, 8.36, 9.7])
        box(y === 0.18 ? brass : gold, 0, y, -17.62, 36, 0.087, 0.18, 0, gilt)
      for (let k = -3; k <= 3; k++) {
        const x = k * 5
        if (k && (Math.abs(k) !== 3 || h.id === 'games' || h.id === 'science')) decor.bay(box, put, x, k)
        else if (k) {
          box(stone, x, 4.67, -17.82, 4.75, 5.74, 0.2)
          box(wood, x, 4.46, -17.67, 3.69, 5.13, 0.16)
          box(gold, x, 4.46, -17.56, 3.51, 4.92, 0.1, 0, gilt)
          put(plane, windowPane, 0xfff6df, x, 4.45, -17.492, 3.28, 4.71, 1)
          for (let n = -6; n <= 6; n++) {
            const a = n * 0.2
            box(gold, x + 1.98 * Math.sin(a), 5.47 + 1.88 * Math.cos(a), -17.38, 0.42, 0.095, 0.15, -a, gilt)
          }
          box(ink, x, 1.02, -17.645, 3.94, 0.79, 0.11)
          box(brass, x, 1.03, -17.56, 0.41, 0.41, 0.078, pi / 4, gilt)
        }
        box(cream, x, 8, -17.76, 4.83, 0.38, 0.18)
        for (let k = -4; k <= 4; k++) box(gold, x + k * 0.52, 8.0, -17.57, 0.19, 0.19, 0.11, pi / 4, gilt)
      }
      for (let i = -4; i < 4; i++) {
        const x = i * 5 + 2.5
        put(pillar, plaster, model === 'palace' ? 0xa52e24 : stone, x, 4.23, -17.47, 0.58, 7.51, 0.58)
        for (const y of [0.4, 0.68, 7.28, 7.55]) {
          box(y === 0.68 || y === 7.28 ? gold : cream, x, y, -17.48, 0.84, 0.2, 0.81)
        }
        box(brass, x, 3.3, -17.19, 0.34, 0.92, 0.21)
        put(sphere, luminous, h.glow, x, 3.58, -17.09, 0.29, 0.52, 0.29)
      }
      // Only the entrance is operable. The other three walls have archival niches.
      box(wood, 0, 2.63, -17.64, 4.34, 5.26, 0.29)
      if (j !== 0 && h.id !== 'book') {
        // A smaller relief fits between the skirting and the main nameplate.
        const inset = (geo, mat, tint, x, y, z, w, height, d, ...angles) =>
          put(geo, mat, tint, x * 0.75, y * 0.75 - 0.91, z + 0.22, w * 0.75, height * 0.75, d, ...angles)
        decor.bay(
          (color, x, y, z, w, height, d, rz = 0, mat = plaster) =>
            inset(cube, mat, color, x, y, z, w, height, d, 0, 0, rz),
          inset,
          0,
          j,
        )
      } else if (j !== 0) {
        const bindings = [ink, theme.accent, 0x774137, 0x367469, 0xb76935, 0xd6c29a]
        for (let row = 0; row < 6; row++) {
          const y = 0.25 + row * 0.72
          box(brass, 0, y, -17.36, 4.49, 0.104, 0.51)
          for (let part = 0; part < 3; part++) {
            const x = (part - 1) * 1.44
            for (let k = 0; k < 7; k++) {
              const idx = 17 * row + 23 * part + 7 * k + theme.seed
              const h = 0.39 + (idx % 13) * 0.017
              box(
                bindings[idx % bindings.length],
                x + (k - 3) * 0.183,
                y + 0.048 + h / 2,
                -17.326,
                0.16,
                h,
                0.29,
              )
              box(gold, x + (k - 3) * 0.183, y + 0.16, -17.169, 0.146, 0.032, 0.031, 0, gilt)
            }
          }
        }
        for (const x of [-2.16, -0.72, 0.72, 2.16]) box(wood, x, 2.46, -17.32, 0.103, 4.83, 0.48)
      } else
        for (const s of [-1, 1]) {
          box(gold, s * 1.04, 2.45, -17.46, 2, 4.88, 0.1)
          box(ink, s * 1.04, 2.45, -17.385, 1.84, 4.72, 0.08)
          for (const y of [1.16, 3.48]) box(theme.accent, s * 1.04, y, -17.333, 1.54, 2.01, 0.034)
          put(sphere, gilt, gold, s * 0.23, 1.33, -17.275, 0.167, 0.167, 0.167)
        }
      box(wood, 0, 6.09, -17.22, 7.91, 2.56, 0.27)
      box(gold, 0, 6.09, -17.063, 7.8, 2.45, 0.064, 0, gilt)
      put(plane, plaque, 0xffffff, 0, 6.09, -17.014, 7.68, 2.4, 1)
      if (j === 0) {
        put(plane, exit, 0xffffff, 0, 3.51, -17.119, 3.51, 0.78, 1)
        box(carpet, 0, 0.018, -16.96, 3.95, 0.028, 1.36)
        for (const z of [-16.77, -17.01])
          for (const s of [-1, 1]) put(cube, gilt, gold, s * 0.25, 0.041, z, 0.56, 0.009, 0.082, 0, s * 0.47)
      }
    })
  }
  const roof = new T.Group()
  group.add(roof)
  layer(roof, (box, put) => {
    if (h.id === 'science') return
    box(wood, 0, 10.22, 0, 36.5, 0.45, 36.5)
    for (let i = -3; i <= 3; i++) {
      const u = i * 5
      box(ink, u, 9.61, 0, 0.44, 0.68, 36)
      box(ink, 0, 9.59, u, 36, 0.68, 0.44)
      box(gold, u, 9.24, 0, 0.112, 0.03, 36)
      box(gold, 0, 9.22, u, 36, 0.03, 0.112)
    }
    decor.ceiling(box, put)
    if (['portrait', 'music'].includes(h.id))
      for (const x of [-7.5, 7.5])
        for (const z of [-7.5, 7.5]) {
          box(cream, x, 9.925, z, 4.36, 0.12, 4.36, 0, luminous)
          put(pillar, gilt, gold, x, 8.77, z, 0.082, 2.42, 0.082)
          for (const r of [1.41, 1.25]) put(hoop, gilt, gold, x, 7.5, z, r, r, 2.5, pi / 2)
          for (let i = 0; i < 12; i++) {
            const a = (i * pi) / 6
            put(
              sphere,
              luminous,
              0xffe499,
              x + 1.34 * Math.cos(a),
              7.7,
              z + 1.34 * Math.sin(a),
              0.19,
              0.46,
              0.19,
            )
          }
        }
  })
  const mobile = new T.Group()
  mobile.name = h.name
  mobile.position.y = 6.83
  roof.add(mobile)
  layer(mobile, decor.mobile)
  let last = 0,
    response = 0
  for (const z of [-10, 10]) {
    const light = new T.PointLight(h.glow, 34, 18, 1.45)
    light.position.set(0, 6.4, z)
    group.add(light)
  }
  return {
    group,
    update(p, camera) {
      const x = camera.position.x - c.x,
        z = camera.position.z - c.z
      wallGroups[0].visible = z > -17.02
      wallGroups[1].visible = x > -17.02
      wallGroups[2].visible = z < 17.02
      wallGroups[3].visible = x < 17.02
      const time = performance.now() * 0.001
      const dt = Math.min(0.08, time - last)
      last = time
      const proximity = 1 - T.MathUtils.smoothstep(Math.hypot(p.x - c.x, p.z - c.z), 1.6, 9)
      response += (proximity - response) * (1 - Math.exp(-dt * 4))
      mobile.rotation.y += dt * (0.11 + 0.77 * response)
      mobile.position.y =
        (h.id === 'science' ? 5.24 : h.id === 'history' ? 2.81 : 6.81) +
        Math.sin(time * 1.4) * 0.16 -
        response * 0.5
      mobile.scale.setScalar(0.85 + 0.24 * response)
      roof.visible = camera.position.y < 8.89
    },
    dispose() {
      group.removeFromParent()
      for (const obj of [...batches, ...textures, ...materials, ...geometries]) obj.dispose()
      group.clear()
    },
  }
}

import * as T from '../../vendor/three.module.min.js'
import { createCardstockArtist, getPaperGrainCanvas } from './craft-artist.js'
import { makeFlexPageGeo, deformFlexPage } from './flex.js'
const canvas = document.querySelector('canvas')
const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
r.shadowMap.enabled = true
r.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-9, 9, 5.0625, -5.0625, 0.1, 60)
camera.position.set(0, 22, 16)
camera.lookAt(0, 0, 0)
scene.add(new T.HemisphereLight(0xfffaf1, 0xffdbbc, 1.96))
const light = new T.DirectionalLight(0xfff5df, 1.53)
light.position.set(-5, 12, 5)
light.castShadow = true
Object.assign(light.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, far: 35 })
light.shadow.mapSize.set(2048, 2048)
light.shadow.normalBias = 0.021
light.shadow.bias = -0.0002
scene.add(light)
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
function mesh(parent, geo, color, x = 0, y = 0, z = 0) {
  const mat = new T.MeshStandardMaterial(
    color.isTexture ? { map: color, alphaTest: 0.47, side: T.DoubleSide } : { color },
  )
  const m = new T.Mesh(geo, mat)
  parent.add(m)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
function texture(c) {
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'))
  return texture(c)
}
const paper = paint(1580, 902, (g) => {
  g.fillStyle = '#fff7e3'
  g.fillRect(0, 0, 1580, 902)
  g.globalAlpha = 0.13
  g.fillStyle = g.createPattern(getPaperGrainCanvas(), 'repeat')
  g.fillRect(0, 0, 1580, 902)
  g.globalAlpha = 1
  g.strokeStyle = '#cfae7d'
  g.lineWidth = 1.45
  for (const x of [24, 824]) {
    g.strokeRect(x, 24, 732, 854)
    for (const y of [26, 876])
      for (const i of [x, x + 732]) {
        g.save()
        g.translate(i, y)
        g.rotate(0.785)
        g.fillStyle = '#bb7243'
        g.fillRect(-5, -5, 10, 10)
        g.restore()
      }
  }
  const d = g.createLinearGradient(710, 0, 870, 0)
  ;['#95612b00', '#83562722', '#5d361677', '#78491c35', '#98632200'].forEach((col, i) =>
    d.addColorStop([0, 0.4, 0.5, 0.62, 1][i], col),
  )
  g.fillStyle = d
  g.fillRect(710, 0, 160, 902)
})
for (let i = 0; i < 7; i++)
  mesh(
    scene,
    new T.BoxGeometry(i ? 15.82 : 16.16, 0.065, i ? 9.04 : 9.35),
    i ? (i % 2 ? '#dbb98a' : '#fff1ce') : '#973929',
    0,
    -0.432 + i * 0.065,
  )
mesh(scene, new T.PlaneGeometry(15.8, 9.02), paper).rotation.x = -Math.PI / 2
mesh(scene, new T.BoxGeometry(0.43, 0.025, 1.26), '#b33320', -7, -0.18, 4.45)
const leaf = mesh(scene, makeFlexPageGeo(), '#fff4d8')
leaf.material.side = T.DoubleSide
const art = group(scene, 3.95, 0.03),
  front = group(art),
  back = group(art)
function cut(parent, x, y, z, w, h, draw, angle = -0.43) {
  const a = createCardstockArtist(Math.round(w * 120), Math.round(h * 120))
  const layer = (fill, drawPath, detail) =>
    a.layer({ fill, drawPath, detail, shadowBlur: 0, shadowX: 0, shadowY: 0 })
  draw(layer, a.canvas.width, a.canvas.height)
  a.finishCardstockRim(6)
  const m = mesh(parent, new T.PlaneGeometry(w, h).translate(0, h / 2, 0), texture(a.canvas), x, y, z)
  m.rotation.x = angle
  return m
}
const field = cut(
  art,
  0,
  0.01,
  3.66,
  6.95,
  6.5,
  (l, w, h) => {
    l(
      '#61956d',
      (g) => g.ellipse(w / 2, h / 2, 405, 361, 0, 0, 7),
      (g) => {
        g.translate(w / 2, h / 2)
        g.rotate(0.785)
        for (let i = -500; i < 500; i += 112) {
          g.fillStyle = '#265f4326'
          g.fillRect(i, -550, 56, 1100)
        }
        g.fillStyle = '#df9257'
        g.fillRect(-192, -192, 384, 384)
        g.fillStyle = '#86b16b'
        g.fillRect(-142, -142, 284, 284)
        g.strokeStyle = '#fff6d8'
        g.lineWidth = 5
        g.strokeRect(-166, -166, 332, 332)
        g.fillStyle = '#fff6d8'
        for (const x of [-166, 166]) for (const y of [-166, 166]) g.fillRect(x - 19, y - 19, 38, 38)
      },
    )
  },
  -Math.PI / 2,
)
field.castShadow = false
cut(art, 0.08, 0, -1.54, 5.4, 2.72, (l, w, h) =>
  l(
    '#ffb348',
    (g) => g.arc(w / 2, h - 10, 302, Math.PI, 2 * Math.PI),
    (g) => {
      g.translate(w / 2, h)
      for (let i = 0; i < 28; i++) {
        g.rotate(Math.PI / 14)
        g.fillStyle = '#ffe0958c'
        g.beginPath()
        g.lineTo(-22, -315)
        g.lineTo(22, -315)
        g.fill()
      }
      g.fillStyle = '#ffda73'
      g.beginPath()
      g.arc(0, 0, 191, 0, 7)
      g.fill()
    },
  ),
)
for (const s of [-1, 1]) {
  cut(art, 2 * s, 0.05, -1.95, 2.23, 1.43, (l, w, h) =>
    l('#fffbee', (g) => {
      g.moveTo(14, 145)
      g.bezierCurveTo(12, 89, 51, 74, 78, 85)
      g.bezierCurveTo(95, -4, 185, -4, 198, 88)
      g.bezierCurveTo(243, 75, 256, 123, 253, 145)
      g.closePath()
    }),
  )
  cut(art, 2.66 * s, 0, -0.32, 1.18, 3.14, (l, w, h) => {
    l('#704f35', (g) => g.rect(62, 20, 10, 350))
    l(s === 1 ? '#bc3925' : '#16616a', (g) => {
      g.moveTo(68, 22)
      g.lineTo(68 + s * 64, 47)
      g.lineTo(68, 75)
      g.closePath()
    })
  })
}
cut(art, 0, 0.02, -0.26, 7, 1.94, (l, w, h) => {
  l('#32665a', (g) => {
    g.moveTo(12, h - 14)
    for (let i = 0; i < 17; i++) {
      const x = 38 + i * 47
      g.lineTo(x - 24, 108)
      g.lineTo(x, 20 + 38 * Math.sin(i * 12.2) ** 2)
      g.lineTo(x + 27, 114)
    }
    g.lineTo(w - 12, h - 14)
  })
  l(
    '#1e4850',
    (g) => g.roundRect(23, 105, w - 46, 110, 10),
    (g) => {
      for (let i = 0; i < 23; i++)
        for (let j = 0; j < 3; j++) {
          g.fillStyle = ['#f2b454', '#dd6e46', '#fbecd0'][(i + j * j) % 3]
          g.fillRect(36 + i * 34, 115 + j * 29, 26, 19)
        }
    },
  )
})
function plaque(parent, x, y, z, w, label, col) {
  cut(
    parent,
    x,
    y,
    z,
    w,
    1.07,
    (l, W, H) =>
      l(
        col,
        (g) => g.roundRect(11, 11, W - 22, H - 22, 12),
        (g) => {
          g.strokeStyle = '#ffe6ac'
          g.lineWidth = 2
          g.strokeRect(20, 20, W - 40, H - 40)
          g.fillStyle = '#fff5d4'
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.font = 'bold 48px Microsoft YaHei'
          g.fillText(label, W / 2, H / 2, W - 54)
        },
      ),
    -0.76,
  )
}
plaque(front, -1.53, 1.43, -0.72, 2.64, '共 11 元', '#15505a')
plaque(back, -1.57, 1.64, -0.63, 3.22, '球棒 10.5 元', '#154e56')
plaque(back, 1.51, 1.64, -0.63, 2.65, '球 0.5 元', '#ad3522')
const bat = group(art, -2.34, 0.28, 2.58)
const wood = paint(512, 1024, (g) => {
  g.fillStyle = '#dc9046'
  g.fillRect(0, 0, 512, 1024)
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = '#7c391a48'
    g.lineWidth = 1 + (i % 4)
    g.beginPath()
    g.moveTo(i * 9, 0)
    g.bezierCurveTo(i * 9 + 60, 445, i * 9 - 70, 480, i * 9, 1024)
    g.stroke()
  }
  for (const [y, h, c] of [
    [64, 20, '#943921'],
    [98, 9, '#943921'],
    [711, 282, '#a72f1c'],
    [672, 26, '#154749'],
  ]) {
    g.fillStyle = c
    g.fillRect(0, y, 512, h)
  }
  for (let j = 0; j < 10; j++) {
    g.fillStyle = '#e56946'
    g.fillRect(0, 728 + j * 29, 512, 5)
  }
})
const profile = [
  [0, 0],
  [0.2, 0],
  [0.24, 0.08],
  [0.22, 0.15],
  [0.135, 0.19],
  [0.135, 1.55],
  [0.17, 2],
  [0.35, 3.72],
  [0.39, 4.12],
  [0.39, 5.19],
  [0.37, 5.27],
  [0.32, 5.34],
  [0.21, 5.38],
  [0, 5.39],
]
const geo = new T.LatheGeometry(
  profile.map((p) => new T.Vector2(...p)),
  64,
)
for (let i = 0; i < geo.attributes.uv.count; i++)
  geo.attributes.uv.setY(i, geo.attributes.position.getY(i) / 5.39)
mesh(bat, geo, wood)
const ball = group(art, 1.49, 1.09, 1.98)
mesh(ball, new T.SphereGeometry(1.08, 64, 48), '#fff6df')
function seam(a, s) {
  const x = s * (0.56 - 0.22 * Math.cos(2 * a)),
    rr = Math.sqrt(1.083 ** 2 - x * x)
  return new T.Vector3(x, rr * Math.cos(a), rr * Math.sin(a))
}
for (const s of [-1, 1]) {
  const path = new T.CatmullRomCurve3(
    Array.from({ length: 80 }, (_, i) => seam((i * Math.PI) / 40, s)),
    true,
  )
  mesh(ball, new T.TubeGeometry(path, 120, 0.013, 6, true), '#a73923')
  for (let i = 0; i < 38; i++) {
    const p = seam((i * Math.PI) / 19, s),
      t = seam((i * Math.PI) / 19 + 0.01, s)
        .sub(p)
        .normalize(),
      v = t.clone().cross(p).normalize()
    const pts = [-1, 0, 1].map((k) =>
      p
        .clone()
        .addScaledVector(v, 0.084 * k)
        .addScaledVector(t, k === 0 ? 0.035 : -0.028)
        .setLength(1.087),
    )
    mesh(ball, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 6, 0.021, 5), '#be301c')
  }
}
ball.rotation.set(-0.8, 0.18, 0.39)
function draw() {
  r.render(scene, camera)
}
new ResizeObserver(() => {
  r.setPixelRatio(Math.min(2, 1920 / canvas.clientWidth))
  r.setSize(canvas.clientWidth, canvas.clientHeight, false)
  draw()
}).observe(canvas)
import { illustrate } from './scenes.js'
let spread
export function setScene(index, c, side, build = illustrate) {
  if (spread) {
    scene.remove(spread)
    spread.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose()
        m.material.map?.dispose()
        m.material.dispose()
      }
    })
    spread = null
  }
  art.visible = !index
  if (index) {
    spread = group(scene, 3.95, 0.04)
    build({ root: spread, group, cut, mesh, plaque, paint }, index, c, side)
  }
}
export function render(answer, open, turn = -1, dir = 1) {
  front.visible = !answer
  back.visible = Boolean(answer)
  const pop = spread || art
  pop.scale.y = Math.max(0.001, open)
  pop.visible = open > 0.01
  bat.scale.setScalar(answer ? 0.69 : 1)
  bat.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    new T.Vector3(answer ? 1.3 : 3.98, answer ? 1.2 : 3.3, -2.5).normalize(),
  )
  ball.scale.setScalar(answer ? 0.87 : 1)
  ball.position.y = answer ? 0.95 : 1.09
  leaf.visible = turn >= 0
  if (leaf.visible) deformFlexPage(leaf.geometry, turn, dir)
  draw()
}
export function tilt(x, y = 0) {
  const pop = spread || art
  if (pop.userData.look) pop.userData.look(x, y)
  else pop.rotation.y = x * (spread && document.querySelector('main.model') ? 0.27 : 0.055)
  draw()
}

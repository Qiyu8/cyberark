import * as T from '../vendor/three.module.min.js'
import { hallNames, mainScale, shopScale } from './hall-plan.js'
import { constructHall } from './hall-models.js'
import { passingClouds, windowLights } from './outdoor-light.js'
import { stoneFinish } from './surfaces.js'

// The regional palette and ornament follow the subject of the exhibition.
function trade({ cat, subName }) {
  if (cat === 'military' || cat === 'politics') return 'forum'
  if (cat === 'literature' && /诗歌|文学/.test(subName)) return 'book'
  if (/游戏|象棋|围棋/.test(subName)) return 'games'
  if (/音乐|歌|乐器|钢琴|乐团|舞|戏曲/.test(subName)) return 'music'
  if (/电影|电视|影视|演员|综艺|动漫|美剧/.test(subName)) return 'film'
  if (
    /地理|植物|珊瑚|濒危|探险|瀑布|海峡|海沟|水族|物种|火山|森林|雨林|沙漠|洞穴|国家公园|动物|冰川|湖泊|自然|山峰|生物/.test(
      subName,
    )
  )
    return 'nature'
  if (/艺术|建筑|设计|摄影|博物馆|书画|画家/.test(subName)) return 'art'
  if (/科技|科学|数学|物理/.test(subName)) return 'science'
  if (/文化遗产|考古/.test(subName)) return 'history'
  return (
    {
      sports: 'sport',
      science: 'science',
      technology: 'science',
      history: 'history',
      religion: 'history',
      politics: 'forum',
      military: 'forum',
      economy: 'market',
      consumption: 'market',
      entertainment: 'film',
      art: 'art',
    }[cat] || 'book'
  )
}
const districts = {
  temple: { walls: [0xfff4d6, 0xeed1a8, 0xffedc0], roof: 0x2966a3, trim: 0xf5deb4 },
  pyramid: { walls: [0xf5c17d, 0xe5a458, 0xffdb93], roof: 0x227468, trim: 0x9b5932 },
  palace: { walls: [0xecd0a1, 0xf9e6ce, 0xcd583c], roof: 0x214253, trim: 0x9d3026 },
  arena: { walls: [0xd0986d, 0xf3cda2, 0xefaa75], roof: 0xa5442d, trim: 0xf2d3ab },
  tower: { walls: [0xf9d8bd, 0xe9c499, 0xf2e5ca], roof: 0x354353, trim: 0xffe7c5 },
}
const dyes = [0x1d6166, 0xa34631, 0x394481, 0x772f44, 0x226084, 0x435734, 0x713669, 0x915521]
const pi = Math.PI,
  cream = 0xffefc8,
  wood = 0x674032,
  brass = 0xf4ae39,
  night = 0x182c39,
  lantern = 0xffdb7e
const block = new T.BoxGeometry(),
  globe = new T.SphereGeometry(0.5, 10, 6),
  column = new T.CylinderGeometry(0.44, 0.5, 1, 9)
const hip = new T.CylinderGeometry(0.18, 0.7071, 1, 4).rotateY(pi / 4)
const stone = new T.MeshStandardMaterial({ roughness: 0.9, flatShading: true })
stoneFinish(stone)
passingClouds(stone)
const paint = new T.MeshLambertMaterial({ flatShading: true })
windowLights(paint)
function keyHash(key) {
  let h = 62
  for (const ch of key) h = (Math.imul(h, 31) + ch.codePointAt(0)) >>> 0
  return h
}

export function townStyle(c, model) {
  const g = c.group
  if (!g) return null
  const seed = keyHash([model, g.cat, g.sub, g.subName].join('/'))
  const type = trade(g)
  const variant = keyHash(seed + '-' + (c.part || 1))
  return { seed, variant, type, accent: dyes[seed % dyes.length], name: g.subName, ...districts[model] }
}

// Points in front of the inward-facing doors, clear of both the foundations
// and the stream. The order is shared with the facade generator below.
const fronts = [
  { x: 5.5, z: 10.5, landing: 3.45 },
  { x: 10.5, z: 10.5, landing: 8.45 },
  { x: 16.4, z: 16.4, landing: 14.2 },
]
const blocks = new WeakMap()
const shops = [
  'main',
  'read',
  'map',
  'feature',
  'chime',
  'journal',
  'postal',
  'pick',
  'next',
  'focus',
  'challenge',
  'favorites',
]
const shopNames = [
  '',
  '旧书铺',
  '旅行社',
  '',
  '八音屋',
  '探险公会',
  '邮局',
  '惊喜集市',
  '驿站',
  '',
  '谜题社',
  '收藏室',
]
const colors = [
  0x183f65, 0x885337, 0x354f88, 0x216c71, 0x73458b, 0x375b37, 0xb23535, 0x995520, 0x3a6381, 0x6c3759,
  0x276256, 0x8a4934,
]
export function entrances(c) {
  if (!c?.group) return []
  if (blocks.has(c)) return blocks.get(c)
  const points = []
  for (const side of [-1, 1])
    for (const end of [-1, 1])
      for (const f of fronts) {
        const i = points.length
        const kind = shops[i]
        const item =
          kind === 'feature'
            ? c.items[Math.floor(c.items.length / 2)]
            : kind === 'focus'
              ? c.items.at(-1)
              : null
        const purpose = shopNames[i] || (kind === 'main' ? '主馆' : kind === 'feature' ? '精选馆' : '压轴馆')
        const ranking = c.group.subName
        const rankLabel = item ? '第 ' + item.rank + ' 名' : c.range
        const title = [ranking, rankLabel, purpose, item?.name].filter(Boolean).join(' · ')
        points.push({
          x: c.x + side * (kind === 'main' ? 5.5 - 1.24 * mainScale - 0.67 : f.landing),
          z: c.z + end * f.z,
          index: i,
          kind,
          title,
          ranking,
          rankLabel,
          purpose,
          landmark: kind === 'main' ? hallNames[c.hall] : null,
          item,
          color: colors[i],
          address: c.address + '-' + String(i + 1).padStart(2, '0'),
        })
      }
  blocks.set(c, points)
  return points
}

// Bake all twelve different signs into one atlas to keep one draw call per street.
function signs(c, theme, placements) {
  if (!globalThis.document || !placements.length) return
  const canvas = document.createElement('canvas')
  const width = 384,
    height = 112
  canvas.width = width * 3
  canvas.height = height * 4
  const ctx = canvas.getContext('2d')
  const name = c.group.subName
  for (const door of entrances(c)) {
    ctx.save()
    ctx.translate((door.index % 3) * width, Math.floor(door.index / 3) * height)
    const lacquer = ctx.createLinearGradient(0, 0, 0, height)
    lacquer.addColorStop(0, '#' + door.color.toString(16).padStart(6, '0'))
    lacquer.addColorStop(1, '#101f30')
    ctx.fillStyle = lacquer
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = '#e9bd71'
    ctx.lineWidth = 3
    ctx.strokeRect(4, 4, width - 8, height - 8)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff4d3'
    ctx.font = 'bold 40px "Microsoft YaHei",sans-serif'
    ctx.fillText(door.ranking, 192, 35, 354)
    ctx.fillStyle = '#ffcf78'
    ctx.font = 'bold 32px "Microsoft YaHei",sans-serif'
    ctx.fillText(door.rankLabel + ' · ' + door.purpose, 192, 80, 354)
    ctx.restore()
  }
  const geometry = new T.BufferGeometry(),
    pos = [],
    uv = [],
    indices = []
  for (const { x, y, z, side, scale } of placements) {
    const u = side * 1.18 * scale,
      halfHeight = 0.32 * scale
    const n = pos.length / 3
    pos.push(
      x,
      y - halfHeight,
      z - u,
      x,
      y - halfHeight,
      z + u,
      x,
      y + halfHeight,
      z + u,
      x,
      y + halfHeight,
      z - u,
    )
    const k = n / 4,
      left = (k % 3) / 3,
      right = left + 1 / 3,
      top = 1 - Math.floor(k / 3) / 4,
      bottom = top - 1 / 4
    uv.push(left, bottom, right, bottom, right, top, left, top)
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map }))
  mesh.name = name
  return mesh
}

export function buildTown(c, model) {
  const group = new T.Group(),
    theme = townStyle(c, model)
  if (!theme)
    return {
      group,
      dispose() {
        group.removeFromParent()
      },
      update() {},
    }
  const { walls, roof, trim, type, variant, accent } = theme
  group.name = c.group.subName
  group.userData.trade = type
  const batches = [new Map(), new Map()],
    placements = []
  let seed = variant || 7
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const o = new T.Object3D()
  let bx = 0,
    bz = 0,
    quarter = 0
  let scale = 1
  function basis(x, z, k = 0, size = 1) {
    scale = size
    bx = x + c.x
    bz = z + c.z
    quarter = k
  }
  const sin = [0, 1, 0, -1],
    cos = [1, 0, -1, 0]
  function put(geo, tint, x, y, z, w, h, d, detail = false, ax = 0, az = 0) {
    const pass = batches[+detail]
    if (!pass.has(geo)) pass.set(geo, [])
    o.position.set(
      bx + scale * (cos[quarter] * x + sin[quarter] * z),
      y * scale,
      bz + scale * (cos[quarter] * z - sin[quarter] * x),
    )
    o.scale.set(w * scale, h * scale, d * scale)
    o.rotation.set(ax, (quarter * pi) / 2, az, 'YXZ')
    o.updateMatrix()
    pass.get(geo).push({ matrix: o.matrix.clone(), tint })
  }
  function box(...args) {
    put(block, ...args)
  }
  function bead(color, x, y, z, r) {
    put(globe, color, x, y, z, r, r, r, true)
  }
  function portal(w, side) {
    const door = entrances(c)[placements.length]
    const dye = door.kind === 'main' ? accent : door.color

    const d = w + 0.022
    // A double door with lit panes, knockers, paired sconces and a gilded
    // threshold. Every hall presents the same entry affordance to the player.
    box(night, 0, 1.16, d, 1.64, 2.32, 0.086, true)
    box(brass, 0, 0.184, d + 0.07, 1.69, 0.069, 0.13, true)
    const glass = type === 'science' || type === 'nature' ? 0x6ac9c5 : lantern
    for (const s of [-1, 1]) {
      box(dye, 0.355 * s, 1.19, d + 0.056, 0.68, 1.98, 0.074, true)
      box(wood, 0.356 * s, 0.68, d + 0.1, 0.51, 0.77, 0.038, true)
      box(glass, 0.356 * s, 1.66, d + 0.1, 0.51, 0.81, 0.038, true)
      box(brass, 0.356 * s, 1.66, d + 0.132, 0.039, 0.81, 0.02, true)
      box(wood, 0.356 * s, 1.66, d + 0.135, 0.535, 0.044, 0.03, true)
      bead(brass, 0.111 * s, 1.076, d + 0.15, 0.102)
      put(column, trim, s * 0.819, 1.21, d + 0.025, 0.157, 2.4, 0.16, true)
      box(wood, s * 0.968, 1.787, d + 0.044, 0.139, 0.42, 0.129, true)
      put(globe, lantern, s * 0.968, 1.78, d + 0.13, 0.133, 0.272, 0.144, true)
    }
    box(wood, 0, 2.64, d + 0.06, 2.43, 0.708, 0.175, true)
    if (door.kind !== 'main') {
      for (let j = -3; j <= 3; j++) {
        const stripe = j % 2 ? dye : cream
        box(stripe, j * 0.332, 4.02, d + 0.47, 0.333, 0.072, 0.9, true, 0.27)
        box(stripe, j * 0.332, 3.83, d + 0.892, 0.333, 0.176, 0.054, true)
      }
    }
    if (['read', 'pick', 'postal', 'challenge', 'chime'].includes(door.kind)) {
      box(wood, 0, 0.53, d + 0.13, 1.72, 0.87, 0.1, true)
      box(trim, 0, 1, d + 0.14, 1.86, 0.1, 0.13, true)
      for (let k = -4; k <= 4; k++) {
        const tint = [brass, 0xb44536, 0x4a8957, 0xdd7939, 0x316590][(k + 4) % 5]
        if (door.kind === 'pick') {
          for (let row = 0; row < 2; row++) bead(tint, k * 0.186, 1.12 + row * 0.12, d + 0.129, 0.154)
        } else {
          const h = door.kind === 'chime' ? 0.44 - k * 0.067 : 0.22 + 0.06 * ((k + 5) % 3)
          put(
            door.kind === 'chime' ? column : block,
            door.kind === 'chime' ? brass : tint,
            k * 0.17,
            1.05 + h / 2,
            d + 0.15,
            0.135,
            h,
            0.102,
            true,
          )
        }
      }
    }
    placements.push({ x: bx - side * (d + 0.163) * scale, y: 2.64 * scale, z: bz, side, scale })
  }
  // Window accessories use a separate sequence so shop colours and floor counts stay stable.
  let bay = variant % 7
  function facade(y, w, lit) {
    const motif = (bay++ * 3 + quarter) % 7
    const d = w + 0.016
    for (const s of [-1, 1]) {
      box(wood, s * w * 0.51, y, d, 0.53, 1.15, 0.068, true)
      box(lit ? lantern : night, s * w * 0.51, y, d + 0.045, 0.44, 0.96, 0.05, true)
      box(trim, s * w * 0.51, y, d + 0.092, 0.044, 0.99, 0.038, true)
      box(trim, s * w * 0.51, y + 0.09, d + 0.091, 0.47, 0.052, 0.042, true)
      box(trim, s * w * 0.51, y - 0.58, d + 0.028, 0.61, 0.09, 0.19, true)
      const x = s*w*.51
      if (motif === 1 || motif === 2) {
        // Slatted shutters, with contrasting hinges.
        box(accent,x+s*.36,y,d+.061,.16,.99,.063,true)
        for(const dy of [-.34,.34]) box(wood,x+s*.36,y+dy,d+.1,.162,.049,.037,true)
      } else if(motif===0 || motif===5) {
        const tint=model==='pyramid'?0x56875d:0x398149
        box(model==='palace'?0xa03124:0xab643c,x,y-.53,d+.125,.61,.187,.165,true)
        put(globe,tint,x,y-.431,d+.127,.59,.198,.21,true)
        for(let i=-1;i<=1;i++) bead(i===0?0xffcc54:model==='palace'?0xfaa2b7:0xff6e58,x+i*.157,y-.354+i*.023,d+.18,.086)
        if(y>3)for(let i=0;i<4;i++) bead(tint,x+s*(.207+.022*Math.sin(i*3)),y-.55-i*.102,d+.205,.134-i*.012)
      }
    }
  }
  function rooftop(y, w, wall, hero) {
    const e = w + 0.285
    box(trim, 0, y, 0, 2 * e, 0.14, 2 * e)
    if (model === 'arena') {
      box(0x92816d, 0, y + 0.18, 0, 2 * e, 0.34, 2 * e)
      for (const s of [-1, 1])
        for (let i = -1; i <= 1; i++) {
          box(trim, s * (e - 0.13), y + 0.49, i * (e - 0.13), 0.31, 0.42, 0.34, true)
          if (!i) box(trim, 0, y + 0.49, s * (e - 0.13), 0.37, 0.42, 0.31, true)
        }
      if (hero) box(0x923e35, 0, y + 0.53, 0, 1.3, 0.44, 1.3)
    } else if (model === 'temple') {
      put(hip, hero ? 0x41632b : 0x24604b, 0, y + 0.61, 0, e * 2.23, 1.34, e * 2.23)
      box(wood, 0, y + 0.12, 0, e * 2.17, 0.17, e * 2.17)
    } else if (model === 'pyramid') {
      box(wall, 0, y + 0.17, 0, 2 * w, 0.24, 2 * w)
      for (let i = 0; i < 4; i++) {
        const q = quarter
        quarter = i
        box(wall, 0, y + 0.43, w - 0.062, 2 * w, 0.38, 0.144, true)
        box(roof, 0, y + 0.625, w - 0.062, 2 * w, 0.071, 0.16, true)
        quarter = q
      }
      if (hero) put(globe, roof, 0, y + 0.51, 0, 1.62, 1.49, 1.62)
    } else if (model === 'palace') {
      put(hip, hero ? 0xe39b2b : roof, 0, y + 0.44, 0, e * 2.21, 0.89, e * 2.21)
      for (const s of [-1, 1]) {
        box(brass, 0, y + 0.84, s * 0.35, 0.99, 0.12, 0.11, true)
        for (const t of [-1, 1]) box(roof, s * e, y + 0.16, t * e, 0.51, 0.095, 0.26, true, 0, s * 0.36)
      }
      if (hero) {
        put(column, brass, 0, y + 1.05, 0, 0.11, 0.46, 0.11, true)
        bead(brass, 0, y + 1.34, 0, 0.17)
      }
    } else {
      const high = model === 'tower' ? 1.15 : 0.83
      put(hip, model === 'temple' ? 0xb65836 : roof, 0, y + high * 0.5, 0, e * 2.03, high, e * 2.03)
      box(roof, 0, y + high, 0, 0.81, 0.094, 0.81, true)
      if (model === 'tower' || model === 'arena') {
        box(wall, -0.69, y + 0.78, -0.42, 0.29, 0.83, 0.35, true)
        box(wood, -0.69, y + 1.21, -0.42, 0.34, 0.11, 0.41, true)
      }
    }
  }
  function hall(x, z, side, index) {
    basis(x, z, side === 1 ? 3 : 1, placements.length ? shopScale : mainScale)
    const wall = walls[Math.floor(rnd() * 3)]
    const upper = rnd() > 0.35
    if (!placements.length && c.hall != null) {
      group.userData.landmark = hallNames[c.hall]
      constructHall(c.hall, put, { block, globe, column, hip }, accent)
      portal(0.96, side)
      // Preserve the street's existing shop colours and window lights.
      for (let i = 0; i < (upper ? 7 : 3); i++) rnd()
      return
    }
    const h = upper ? 4.97 : 3.3
    box(wall, 0, h * 0.5, 0, 1.92, h, 1.92)
    box(trim, 0, 0.147, 0, 2.15, 0.29, 2.15)
    portal(0.96, side)
    box(roof, 0, 3.09, 1.139, 2.5, 0.108, 0.45, true, 0.12)
    box(brass, 0, 3.064, 1.365, 2.5, 0.051, 0.052, true)
    const front = quarter
    for (let j = 0; j < 4; j++) {
      quarter = (front + j) % 4
      if (j) facade(1.64, 0.96, rnd() < 0.24)
      if (upper) facade(4.061, 0.96, rnd() < 0.3)
    }
    quarter = front
    if (upper) box(trim, 0, 3.27, 0, 2.1, 0.108, 2.1, true)
    rooftop(h, 0.96, wall, index === 0 || index === 2)
  }
  function house(x, z, side, corner) {
    basis(x, z, 0, shopScale)
    const wall = walls[Math.floor(rnd() * 3)],
      w = corner ? 1.21 : 1.02
    const storeys = corner ? (rnd() > 0.54 ? 3 : 2) : rnd() > 0.33 ? 2 : 1
    const h = storeys === 1 ? 3.24 : storeys === 2 ? 4.72 : 6.04
    box(wall, 0, h * 0.5, 0, w * 2, h, w * 2)
    box(trim, 0, 0.166, 0, w * 2 + 0.2, 0.33, w * 2 + 0.2)
    for (let j = 0; j < 4; j++) {
      quarter = j
      if (j === (side === 1 ? 3 : 1)) portal(w, side)
      else facade(1.57, w, rnd() < 0.18)
      if (storeys > 1) facade(3.625, w, rnd() < 0.19)
      if (storeys === 3) box(night, 0, 5.12, w + 0.02, 0.83, 0.72, 0.058, true)
    }
    quarter = 0
    if (storeys > 1) box(trim, 0, 2.7, 0, w * 2 + 0.18, 0.15, w * 2 + 0.18)
    rooftop(h, w, wall, corner && storeys === 3)
    if (corner && storeys === 2) {
      box(wood, 0, h + 1.4, 0, 0.06, 1.73, 0.059, true)
      bead(brass, 0, h + 2.31, 0, 0.153)
      box(accent, 0.53, h + 1.952, 0, 1.042, 0.5, 0.045, true)
      box(cream, 0.52, h + 1.945, 0.014, 0.231, 0.23, 0.056, true, 0, pi * 0.25)
    }
  }
  function arcade(s, z, closed) {
    basis(s * 8, z)
    if (!closed) {
      for (let i = -5; i <= 5; i++) {
        const f = i * 0.29,
          y = 3.49 + f * f * 0.164
        box(wood, f, y, 0, 0.31, 0.051, 0.056, true, 0, f * 0.33)
        box(i % 2 ? accent : brass, f, y - 0.18, 0, 0.187, 0.327, 0.059, true)
      }
      return
    }
    box(trim, 0, 3.88, 0, 3.33, 0.59, 1.45)
    box(roof, 0, 4.24, 0, 3.48, 0.21, 1.67)
    for (const i of [-1, 1]) {
      box(trim, 1.315 * i, 3.412, 0, 0.22, 0.831, 1.416, false, 0, i * 0.81)
      box(wood, i, 3.19, 0, 0.044, 0.61, 0.044, true)
      put(globe, lantern, i, 2.946, 0, 0.232, 0.37, 0.232, true)
      box(accent, 0, 3.879, i * 0.736, 2.5, 0.37, 0.053, true)
      for (let k = -2; k <= 2; k++)
        box(brass, k * 0.47, 3.88, i * 0.78, 0.16, 0.16, 0.061, true, 0, pi * 0.25)
    }
  }
  let n = 0
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      hall(s * fronts[0].x, t * fronts[0].z, s, (n + variant) % 4)
      house(s * fronts[1].x, t * fronts[1].z, s, false)
      house(s * fronts[2].x, t * fronts[2].z, s, true)
      arcade(s, t * 10.5, n === variant % 4 || rnd() > 0.47)
      n++
    }
  // Keep the sightline to the northern landmark clear.
  {
    basis(0, 10.5)
    for (let i = -10; i <= 10; i++) {
      const u = i * 0.5,
        y = 4.04 + u * u * 0.035
      box(wood, u, y, 0, 0.53, 0.04, 0.04, true, 0, u * 0.07)
      if (i % 4 === 0) {
        put(globe, lantern, u, y - 0.26, 0, 0.31, 0.44, 0.31, true)
        box(brass, u, y - 0.52, 0, 0.08, 0.14, 0.08, true)
      } else box(i % 2 ? accent : 0xe9663b, u, y - 0.22, 0, 0.29, 0.29, 0.045, true, 0, pi / 4)
    }
  }
  const near = new T.Group()
  group.add(near)
  for (let pass = 0; pass < 2; pass++)
    for (const [geo, instances] of batches[pass]) {
      const mesh = new T.InstancedMesh(geo, pass ? paint : stone, instances.length)
      instances.forEach(({ matrix, tint }, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, new T.Color(tint))
      })
      mesh.castShadow = !pass
      mesh.receiveShadow = true
      const layer = pass ? near : group
      layer.add(mesh)
    }
  const plate = signs(c, theme, placements)
  if (plate) group.add(plate)
  return {
    group,
    update(p) {
      near.visible = Math.hypot(c.x - p.x, c.z - p.z) < 49
    },
    dispose() {
      group.removeFromParent()
      group.traverse((m) => {
        if (m.isInstancedMesh) m.dispose()
      })
      if (plate) {
        plate.geometry.dispose()
        plate.material.map.dispose()
        plate.material.dispose()
      }
    },
  }
}

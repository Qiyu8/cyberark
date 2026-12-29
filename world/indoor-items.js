import { floorPlan, standHeight } from './hall-levels.js'
import * as T from '../vendor/three.module.min.js'
import { climates } from './island-climates.js'

const gold = 0xeab759
const bronze = 0x69482f
const width = 336
const height = 120
const cols = 6

// Keep the complete catalogue title on the plaque. Lettering is fitted once
// when entering a gallery, including the parenthesised original-language name.
function titleLines(ctx, name) {
  const words = name.match(/[A-Za-z0-9À-ž’'&.-]+|./gu) || [name]
  for (let size = 42; size >= 12; size -= 2) {
    ctx.font = 'bold ' + size + 'px "Microsoft YaHei", sans-serif'
    const measure = (value) => ctx.measureText(value).width
    const lines = []
    let line = ''
    for (const word of words) {
      if (line && measure(line + word) > 229) {
        lines.push(line.trim())
        line = ''
      }
      if (line || word.trim()) line += word
    }
    if (line) lines.push(line.trim())
    if (size > 12 && (lines.length * (size + 4) > 98 || lines.some((l) => measure(l) > 240))) continue
    // A short bilingual title reads better as two complete names.
    const bilingual = name.match(/^(.+?[\u3400-\u9fff])\s+([A-Za-zÀ-ž].+)$/u)
    if (lines.length === 2 && bilingual && measure(bilingual[1]) <= 229 && measure(bilingual[2]) <= 238)
      return bilingual.slice(1)
    if (lines.length === 2 && lines[1].length === 1 && words.every((w) => w.length === 1)) {
      const mid = Math.ceil(words.length / 2)
      return [words.slice(0, mid).join(''), words.slice(mid).join('')]
    }
    return lines
  }
}

function drawPlaque(ctx, record, accent) {
  ctx.fillStyle = '#182e3d'
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#e8c380'
  ctx.lineWidth = 4
  ctx.strokeRect(5, 5, width - 10, height - 10)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (record.item) {
    ctx.fillStyle = accent
    ctx.fillRect(11, 11, 68, 98)
    ctx.fillStyle = '#ffe4ad'
    ctx.font = 'bold 41px Georgia,serif'
    ctx.fillText(String(record.item.rank).padStart(2, '0'), 45, 60, 62)
    ctx.fillStyle = '#fff7df'
    const lines = titleLines(ctx, record.item.name)
    const step = Math.min(46, 96 / lines.length)
    lines.forEach((line, index) => ctx.fillText(line, 203, 60 + (index - (lines.length - 1) / 2) * step, 229))
  } else {
    ctx.fillStyle = '#ffe1a1'
    ctx.font = 'bold 56px Georgia,serif'
    ctx.fillText(record.range, width / 2, 60, 204)
    for (const side of record.sides) {
      const x = width / 2 - side * 130
      ctx.beginPath()
      ctx.moveTo(x - side * 15, 60)
      ctx.lineTo(x + side * 10, 40)
      ctx.lineTo(x + side * 10, 80)
      ctx.fill()
    }
  }
}

// Both sides of each plinth share a single atlas tile. The guide arrows point
// only to occupied sides, including the final, incomplete row.
function lettering(records, accent) {
  const canvas = document.createElement('canvas')
  const rows = Math.ceil(records.length / cols)
  canvas.width = cols * width
  canvas.height = rows * height
  const ctx = canvas.getContext('2d')
  const vertices = [],
    uv = [],
    indices = []
  const v = new T.Vector3()
  records.forEach((record, i) => {
    const col = i % cols,
      row = Math.floor(i / cols)
    ctx.save()
    ctx.translate(col * width, row * height)
    drawPlaque(ctx, record, accent)
    ctx.restore()
    for (const matrix of record.frames) {
      const offset = vertices.length / 3
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        v.set(x - 0.5, y - 0.5, 0).applyMatrix4(matrix)
        vertices.push(v.x, v.y, v.z)
        uv.push(
          (col * width + 3 + x * (width - 6)) / canvas.width,
          1 - (row * height + 3 + (1 - y) * (height - 6)) / canvas.height,
        )
      }
      indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
    }
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map }))
  mesh.name = 'Gallery inscriptions'
  return mesh
}

export function buildIndoorItems(c, model) {
  const group = new T.Group()
  group.name = 'Gallery fittings'
  const accent = climates[model].accent
  const transform = new T.Object3D()
  const fittings = [],
    records = [],
    aisles = new Map()
  const frame = (x, y, z, yaw, w, h, d = 1, rx = 0) => {
    transform.position.set(x, y, z)
    transform.rotation.set(rx, yaw, 0, 'YXZ')
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    return transform.matrix.clone()
  }
  for (const item of c.items) {
    const { x, z, rank } = item
    if (!aisles.has(z)) aisles.set(z, { ranks: [], sides: new Set() })
    const aisle = aisles.get(z)
    aisle.ranks.push(rank)
    aisle.sides.add(Math.sign(x - c.x))
    const yaw = x > c.x ? -2.8 : 2.8
    const base = frame(x, standHeight(item), z, yaw, 1, 1)
    function box(color, u, y, v, w, h, d) {
      fittings.push([color, frame(u, y, v, 0, w, h, d).premultiply(base)])
    }
    // Bronze foot, two inlaid rails, and a gilt capital under the exhibit.
    box(bronze, 0, 0.057, 0, 1.5, 0.062, 1.5)
    box(gold, 0, 0.101, 0, 1.464, 0.024, 1.464)
    box(gold, 0, 0.247, 0, 1.43, 0.026, 1.43)
    box(gold, 0, 0.896, 0, 1.411, 0.034, 1.411)
    const frames = []
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) box(bronze, 0.554 * end, 0.502, 0.554 * side, 0.061, 0.47, 0.061)
      box(bronze, 0, 0.51, 0.589 * side, 1.076, 0.414, 0.048)
      frames.push(frame(0, 0.51, 0.617 * side, side === 1 ? 0 : Math.PI, 1.048, 0.384).premultiply(base))
    }
    records.push({ item, frames })
  }
  for (const [z, { ranks, sides }] of aisles) {
    const first = Math.min(...ranks),
      last = Math.max(...ranks)
    const num = (rank) => String(rank).padStart(2, '0')
    const range = first === last ? num(first) : num(first) + '–' + num(last)
    records.push({ range, sides, frames: [frame(c.x, 0.052 + floorPlan(c).at(c.x,z), z, Math.PI, 1.83, 0.7, 1, -Math.PI / 2)] })
  }
  if (fittings.length) {
    const bases = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.48, metalness: 0.38 }),
      fittings.length,
    )
    const tint = new T.Color()
    fittings.forEach(([color, matrix], i) => {
      bases.setMatrixAt(i, matrix)
      bases.setColorAt(i, tint.setHex(color))
    })
    bases.receiveShadow = true
    group.add(bases)
    if (globalThis.document) group.add(lettering(records, '#' + accent.toString(16).padStart(6, '0')))
  }
  const focus = new T.Mesh(new T.RingGeometry(0.852, 0.893, 56), new T.MeshBasicMaterial({ color: 0xffcf71 }))
  focus.rotation.x = -Math.PI / 2
  focus.name = 'Nearest exhibit'
  focus.visible = false
  group.add(focus)
  return {
    group,
    update(p, camera) {
      let closest,
        distance = 2.45 * 2.45
      for (const item of c.items) {
        const d = (item.x - p.x) ** 2 + (item.z - p.z) ** 2
        if (d < distance) {
          closest = item
          distance = d
        }
      }
      focus.visible = !!closest
      if (closest) focus.position.set(closest.x, 0.037 + standHeight(closest), closest.z)
    },
    dispose() {
      group.removeFromParent()
      for (const child of group.children) {
        if (child.isInstancedMesh) child.dispose()
        child.geometry.dispose()
        child.material.map?.dispose()
        child.material.dispose()
      }
      group.clear()
    },
  }
}

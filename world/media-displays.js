import { standHeight } from './hall-levels.js'
import * as T from '../vendor/three.module.min.js'

// The catalogue supplies only verified cover URLs. A missing cover stays a
// typographic edition, so no generic stock image is attributed to a work.
const palettes = [
  ['#173f52', '#60b6bc', '#ffcf79'],
  ['#782f35', '#e17d4c', '#ffe5ac'],
  ['#254837', '#71a07e', '#f1d087'],
  ['#383258', '#a486c3', '#f2c585'],
  ['#152d52', '#566dba', '#faffd7'],
  ['#924321', '#f3a04e', '#ffedbc'],
  ['#51253b', '#d57f99', '#ffe4bf'],
  ['#183c44', '#26948e', '#f7cd88'],
]
const tile = 320
function identity(text) {
  let hash = 17
  for (const ch of text) hash = (Math.imul(hash, 31) + ch.codePointAt(0)) >>> 0
  return hash
}
function circle(ctx, x, y, r, color) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}
function cover(ctx, record, seed, palette, image) {
  const { e, kind } = record,
    book = kind === 'book'
  const [ink, mid, foil] = palette
  const height = book ? 440 : 320
  ctx.save()
  ctx.scale(1, tile / height)
  ctx.beginPath()
  ctx.rect(0, 0, 320, height)
  ctx.clip()
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 320, height)
  if (image) {
    const scale = Math.min(308 / image.naturalWidth, (height - 12) / image.naturalHeight)
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale
    ctx.drawImage(image, (320 - w) / 2, (height - h) / 2, w, h)
  } else {
    // Sun, engraved orbits, fan and wave patterns vary between editions.
    const y = book ? 261 : 204
    ctx.save()
    ctx.translate(160, y)
    ctx.beginPath()
    ctx.rect(-138, -76, 276, 152)
    ctx.clip()
    ctx.fillStyle = mid
    ctx.fillRect(-140, -78, 280, 156)
    const phase = seed % 5
    if (phase === 0) {
      circle(ctx, 49, -16, 43, foil)
      for (let k = 0; k < 4; k++) {
        ctx.beginPath()
        ctx.moveTo(-145, 86)
        for (let x = -145; x <= 145; x += 4)
          ctx.lineTo(x, 7 + k * 18 + Math.sin(0.026 * x + seed + k) * 20 + Math.cos(0.043 * x + k) * 7)
        ctx.lineTo(145, 86)
        ctx.fillStyle = k % 2 ? ink : mid
        ctx.fill()
        ctx.strokeStyle = foil
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    } else if (phase === 3) {
      ctx.translate(0, 70)
      for (let j = 0; j < 19; j++) {
        ctx.rotate(Math.PI / 19)
        ctx.fillStyle = j % 2 ? ink : foil
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(-160, 0)
        ctx.lineTo(-160, 17)
        ctx.fill()
      }
      circle(ctx, 0, 0, 35, foil)
    } else if (phase === 4 && !book) {
      ctx.rotate(-0.18)
      ctx.fillStyle = ink
      ctx.fillRect(-160, -52, 320, 104)
      for (let j = -8; j < 8; j++) {
        ctx.fillStyle = '#fff3ce'
        ctx.fillRect(j * 20, -48, 18, 96)
      }
      for (let j = -7; j < 8; j++) {
        if ([0, 3].includes((j + 7) % 7)) continue
        ctx.fillStyle = ink
        ctx.fillRect(j * 20 - 7, -50, 12, 59)
      }
    } else if (phase === 1) {
      ctx.strokeStyle = foil
      ctx.lineWidth = 2
      for (let j = 0; j < 9; j++) {
        ctx.beginPath()
        ctx.ellipse(0, 0, 24, 96, (j * Math.PI) / 9, 0, 2 * Math.PI)
        ctx.stroke()
      }
      circle(ctx, 0, 0, 16, ink)
      circle(ctx, 0, 0, 9, foil)
    } else {
      circle(ctx, 0, 0, 69, ink)
      for (let j = -15; j <= 15; j++) {
        const a = 8 + 65 * Math.abs(Math.sin(seed + j * 0.35) * Math.cos(j * 0.71))
        ctx.fillStyle = j % 3 ? foil : '#fff3ce'
        ctx.fillRect(j * 8 - 2, -a, 4, a * 2)
      }
    }
    ctx.restore()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = foil
    ctx.font = 'bold 16px Georgia,serif'
    ctx.fillText(
      (book ? '◆  方 舟 藏 书' : '◉  方 舟 唱 片') + '    /    ' + String(e.rank).padStart(3, '0'),
      160,
      31,
      262,
    )
    const edition = book && e.name.match(/^《([^》]+)》\s*[-—]\s*(.+)$/)
    const title = edition ? edition[1] : e.name.replace(/^0\d{2}\s+/, '')
    const parts = Array.from(title)
    let line1 = title,
      line2 = ''
    if (parts.length > 9) {
      let i = Math.ceil(parts.length / 2)
      if (/[a-zA-Z]/.test(parts[i])) {
        const gap = title.lastIndexOf(' ', i)
        if (gap > i / 2) i = gap
      }
      line1 = parts.slice(0, i).join('').trim()
      line2 = parts.slice(i).join('').trim()
    }
    ctx.font = 'bold ' + (line2 ? 33 : 42) + 'px "Microsoft YaHei",serif'
    ctx.fillStyle = '#fff7d7'
    const titleY = book ? 112 : 84
    ctx.fillText(line1, 160, titleY - (line2 ? 19 : 0), 266)
    if (line2) ctx.fillText(line2, 160, titleY + 19, 266)
    const author = e.fields?.find(([key]) => /^(作者|原著|作词|作曲|演唱|歌手|艺术家|演奏者)$/.test(key))?.[1]
    ctx.fillStyle = foil
    ctx.font = 'bold ' + (book ? 22 : 15) + 'px "Microsoft YaHei",serif'
    ctx.fillText(String(author || edition?.[2] || e.subName || ''), 160, book ? 384 : 294, 258)
  }
  ctx.strokeStyle = foil
  ctx.lineWidth = 3
  ctx.strokeRect(6, 6, 308, height - 12)
  ctx.restore()
}

function vinylMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 384
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#101320'
  ctx.fillRect(0, 0, 384, 384)
  for (let r = 59; r <= 188; r += 3) {
    ctx.strokeStyle = r % 5 ? '#353949' : '#656275'
    ctx.lineWidth = r % 5 ? 0.93 : 1.4
    ctx.beginPath()
    ctx.arc(192, 192, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (let j = 0; j < 2; j++)
    for (let i = -36; i <= 36; i++) {
      const a = j * Math.PI + i * 0.01
      ctx.strokeStyle = 'rgba(190,213,255,' + 0.33 * (1 - Math.abs(i) / 37) ** 2 + ')'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(192 + Math.cos(a) * 60, 192 + Math.sin(a) * 60)
      ctx.lineTo(192 + Math.cos(a) * 189, 192 + Math.sin(a) * 189)
      ctx.stroke()
    }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function buildMediaDisplays(records, model) {
  const group = new T.Group()
  group.name = 'Bound volumes and vinyl pressings'
  const tileCols = Math.min(6, records.length)
  const atlas = records.length && globalThis.document?.createElement('canvas')
  let ctx, map
  if (atlas) {
    atlas.width = tileCols * tile
    atlas.height = Math.ceil(records.length / tileCols) * tile
    ctx = atlas.getContext('2d')
    map = new T.CanvasTexture(atlas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
  }
  const vertices = [],
    uv = [],
    indices = [],
    loading = new Set()
  const boxes = [],
    rounds = [],
    discs = []
  const object = new T.Object3D(),
    tint = new T.Color()
  let disposed = false,
    dirty = false
  const gold = 0xd29b4e
  for (const [index, record] of records.entries()) {
    const { e, kind, url } = record
    const book = kind === 'book'
    const seed = identity(model + (e.key || e.name))
    const palette = palettes[(seed + e.rank * 5) % palettes.length]
    const [ink, mid, foil] = palette
    const base = new T.Matrix4().makeRotationY(e.x > (e.court?.x ?? 0) ? -2.8 : 2.8)
    base.setPosition(e.x, 1.045 + standHeight(e), e.z)
    function frame(x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      object.position.set(x, y, z)
      object.scale.set(w, h, d)
      object.rotation.set(rx, ry, rz)
      object.updateMatrix()
      return object.matrix.clone().premultiply(base)
    }
    function box(color, ...args) {
      boxes.push([frame(...args), color])
    }
    function round(color, ...args) {
      rounds.push([frame(...args), color])
    }
    const column = index % tileCols,
      row = Math.floor(index / tileCols)
    function label(x, y, z, w, h, side) {
      if (!map) return
      const offset = vertices.length / 3
      const matrix = frame(x, y, z, w, h, 1, 0, side < 0 ? Math.PI : 0)
      for (const [s, t] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const point = new T.Vector3(s - 0.5, t - 0.5, 0).applyMatrix4(matrix)
        vertices.push(point.x, point.y, point.z)
        uv.push(
          (column * tile + 3 + s * (tile - 6)) / atlas.width,
          1 - (row * tile + 3 + (1 - t) * (tile - 6)) / atlas.height,
        )
      }
      indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
    }
    function paint(image) {
      ctx.save()
      ctx.translate(column * tile, row * tile)
      try {
        cover(ctx, record, seed, palette, image)
      } finally {
        ctx.restore()
      }
      dirty = true
    }
    if (map) {
      paint()
      if (url) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.decoding = 'async'
        loading.add(img)
        img.onload = () => {
          loading.delete(img)
          if (!disposed && img.naturalWidth && img.naturalHeight) paint(img)
        }
        img.onerror = () => loading.delete(img)
        img.src = url
      }
    }
    // Walnut foot with a brass reveal and padded cradle.
    box(0x493129, 0, 0.045, 0, 1.13, 0.09, 0.58)
    box(gold, 0, 0.095, 0, 1.09, 0.025, 0.52)
    box(ink, 0, 0.123, 0, 1.04, 0.036, 0.48)
    if (book) {
      const h = 1.16 + (seed % 7) * 0.032,
        w = h * 0.707,
        d = 0.176 + (seed % 5) * 0.02
      const center = 0.143 + h / 2
      box(0xffe4b4, 0.015, center, 0, w - 0.064, h - 0.053, d)
      for (const s of [-1, 1]) {
        const z = s * (d / 2 + 0.017)
        box(ink, 0, center, z, w, h, 0.034)
        label(0.012, center, z + s * 0.019, w - 0.056, h - 0.026, s)
        box(gold, -w / 2 + 0.023, center, z + s * 0.02, 0.011, h - 0.02, 0.01)
        for (const dy of [-1, 1])
          box(gold, s * (w * 0.5 - 0.043), center + dy * (h * 0.5 - 0.021), 0, 0.082, 0.04, d + 0.073)
      }
      round(ink, -w / 2 + 0.005, center, 0, 0.074, h, d + 0.07)
      for (const v of [0.08, 0.14, 0.77, 0.9])
        round(gold, -w / 2 + 0.005, 0.143 + h * v, 0, 0.084, 0.018, d + 0.079)
      for (let j = -3; j <= 3; j++)
        box(0xc18a52, w * 0.5 - 0.016, center, (j * d) / 8, 0.004, h - 0.076, 0.003)
      box(mid, w * 0.405, 0.147 + h, -0.012, 0.074, 0.016, d + 0.076)
      box(0xb52e26, w * 0.405, h + 0.052, -d * 0.5 - 0.05, 0.073, 0.19, 0.018)
      box(gold, w * 0.405, h - 0.02, -d * 0.5 - 0.061, 0.074, 0.018, 0.008)
    } else {
      const cx = 0.29,
        cy = 0.752,
        r = 0.467
      box(0x493129, cx, 0.222, 0, 0.13, 0.162, 0.14)
      round(0x11111b, cx, cy, 0, r * 2, 0.045, r * 2, Math.PI / 2)
      for (const s of [-1, 1]) {
        discs.push(frame(cx, cy, 0.024 * s, r, r, 1, 0, s < 0 ? Math.PI : 0))
        round(mid, cx, cy, 0.027 * s, 0.306, 0.005, 0.306, Math.PI / 2)
        round(foil, cx, cy, 0.031 * s, 0.246, 0.005, 0.246, Math.PI / 2)
        round(ink, cx, cy, 0.036 * s, 0.166, 0.006, 0.166, Math.PI / 2)
        round(gold, cx, cy, 0.045 * s, 0.058, 0.018, 0.058, Math.PI / 2)
      }
      const side = 1.067
      box(ink, -0.224, 0.144 + side / 2, 0.101, side, side, 0.09)
      label(-0.224, 0.144 + side / 2, 0.149, side, side, 1)
      label(-0.478, 0.144 + side / 2, 0.053, 0.528, 0.567, -1)
      box(gold, -0.224, 0.162, 0.101, side + 0.02, 0.04, 0.133)
      box(gold, -0.745, 0.144 + side / 2, 0.101, 0.023, side, 0.097)
    }
  }
  function instances(geo, material, data) {
    const mesh = new T.InstancedMesh(geo, material, data.length)
    data.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, tint.set(color))
    })
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  if (boxes.length) instances(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: 0.69 }), boxes)
  if (rounds.length)
    instances(
      new T.CylinderGeometry(0.5, 0.5, 1, 36),
      new T.MeshStandardMaterial({ roughness: 0.44, metalness: 0.18 }),
      rounds,
    )
  if (map) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    group.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map })))
  }
  let pressings
  if (discs.length && map) {
    pressings = new T.InstancedMesh(
      new T.CircleGeometry(1, 48),
      new T.MeshBasicMaterial({ map: vinylMap() }),
      discs.length,
    )
    discs.forEach((matrix, i) => pressings.setMatrixAt(i, matrix))
    group.add(pressings)
  }
  const spin = new T.Matrix4(),
    pose = new T.Matrix4()
  return {
    group,
    update(time) {
      if (disposed) return
      if (dirty) {
        map.needsUpdate = true
        dirty = false
      }
      if (!pressings) return
      discs.forEach((matrix, i) => {
        spin.makeRotationZ((i % 2 ? 1 : -1) * time * 0.58 + Math.floor(i / 2) * 1.71)
        pressings.setMatrixAt(i, pose.multiplyMatrices(matrix, spin))
      })
      pressings.instanceMatrix.needsUpdate = true
    },
    dispose() {
      if (disposed) return
      disposed = true
      for (const image of loading) {
        image.onload = image.onerror = null
        image.removeAttribute('src')
      }
      loading.clear()
      group.removeFromParent()
      for (const mesh of group.children) {
        mesh.material.map?.dispose()
        mesh.material.dispose()
        mesh.geometry.dispose()
        if (mesh.isInstancedMesh) mesh.dispose()
      }
      group.clear()
    },
  }
}

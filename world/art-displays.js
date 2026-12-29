import { standHeight } from './hall-levels.js'
import * as T from '../vendor/three.module.min.js'

// One tile per catalogue entry. Both faces of the frame sample the same tile.
// Titles remain visible even when offline or a host disallows cross-origin use.
const tile = 320
const palettes = [
  ['#142c45', '#18635d', '#ffdf9c'],
  ['#39213a', '#953f4a', '#ffe3a5'],
  ['#132e44', '#326084', '#fff1ae'],
  ['#37283e', '#805476', '#ffdc90'],
  ['#223331', '#6d7647', '#fde19c'],
]
function printTitle(ctx, e, portrait, seed) {
  const [dark, mid, light] = palettes[seed % palettes.length]
  const grad = ctx.createLinearGradient(0, 0, tile, tile)
  grad.addColorStop(0, dark)
  grad.addColorStop(0.56, mid)
  grad.addColorStop(1, dark)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, tile, tile)
  ctx.strokeStyle = light
  ctx.lineWidth = 2
  ctx.strokeRect(12, 12, 296, 296)
  ctx.lineWidth = 1
  ctx.strokeRect(17, 17, 286, 286)
  ctx.save()
  ctx.translate(160, 136)
  const rays = 16 + (seed % 5) * 4
  for (let k = 0; k < rays; k++) {
    ctx.rotate((2 * Math.PI) / rays)
    ctx.beginPath()
    ctx.moveTo(0, 71)
    ctx.lineTo(4, 83)
    ctx.lineTo(0, k % 2 ? 98 : 91)
    ctx.lineTo(-4, 83)
    ctx.closePath()
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 68, 0, Math.PI * 2)
  ctx.fillStyle = dark
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = light
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.scale(1, portrait ? 0.85 : 1.15)
  const name = e.name.replace(/^[\s【《「“]+/u, '')
  ctx.font = 'bold 76px Georgia, SimSun, serif'
  ctx.fillText(Array.from(name)[0] || '✧', 0, 3)
  ctx.restore()
  ctx.fillStyle = light
  ctx.textAlign = 'center'
  ctx.font = 'bold 22px SimSun, serif'
  ctx.fillText(e.name, 160, 266, 256)
  ctx.font = '14px Georgia, serif'
  ctx.fillText('Nº ' + String(e.rank).padStart(2, '0'), 160, 291)
}

// Use a bounded queue so an entire street of high-resolution originals never
// needs to be decoded at once. Removing a gallery aborts active transfers.
function loadPictures(records, paint) {
  let closed = false
  const requests = new Set(),
    jobs = []
  let active = 0
  function pump() {
    while (!closed && active < 4 && jobs.length) {
      const [url, index] = jobs.shift()
      const request = new AbortController()
      requests.add(request)
      active++
      const timer = setTimeout(() => request.abort(), 18000)
      ;(async () => {
        const response = await fetch(url, { signal: request.signal })
        if (!response.ok) return
        const blob = await response.blob()
        if (closed || blob.size > 24 * 1024 * 1024) return
        const picture = await createImageBitmap(blob)
        try {
          if (!closed && picture.width > 1 && picture.height > 1) paint(index, picture)
        } finally {
          picture.close()
        }
      })()
        .catch(() => {})
        .finally(() => {
          clearTimeout(timer)
          requests.delete(request)
          active--
          pump()
        })
    }
  }
  records.forEach(({ url }, index) => {
    Promise.resolve(url)
      .then((src) => {
        if (closed || !src) return
        const resolved = new URL(src, document.baseURI)
        if (!['http:', 'https:', 'blob:', 'data:'].includes(resolved.protocol)) return
        jobs.push([resolved.href, index])
        pump()
      })
      .catch(() => {})
  })
  return () => {
    closed = true
    jobs.length = 0
    for (const req of requests) req.abort()
  }
}

export function buildArtDisplays(records, model) {
  const group = new T.Group()
  group.name = 'Framed collection'
  if (!records.length) return { group, dispose: () => group.removeFromParent() }
  const cols = Math.ceil(Math.sqrt(records.length))
  const rows = Math.ceil(records.length / cols)
  const canvas = globalThis.document?.createElement('canvas')
  if (canvas) {
    canvas.width = tile * cols
    canvas.height = tile * rows
  }
  const ctx = canvas?.getContext('2d')
  const map = canvas ? new T.CanvasTexture(canvas) : null
  if (map) {
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
  }
  const vertices = new T.BufferAttribute(new Float32Array(records.length * 24), 3)
  const uvs = new T.BufferAttribute(new Float32Array(records.length * 16), 2)
  const indices = []
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', vertices)
  geo.setAttribute('uv', uvs)
  records.forEach((_, i) => {
    for (const offset of [i * 8, i * 8 + 4])
      indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  })
  geo.setIndex(indices)
  const panels = new T.Mesh(geo, new T.MeshBasicMaterial({ map, toneMapped: false }))
  panels.name = 'Catalogue images'
  group.add(panels)
  const frames = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ metalness: 0.32, roughness: 0.42 }),
    records.length * 40,
  )
  frames.castShadow = frames.receiveShadow = true
  group.add(frames)
  const anchor = new T.Matrix4(),
    transform = new T.Object3D(),
    tint = new T.Color(),
    vertex = new T.Vector3()
  const bronze = 0x57331c,
    gold = 0xecad51,
    highlight = 0xffdea0
  const enamel =
    { temple: 0x254b6e, arena: 0x8a3835, palace: 0x9f3726, pyramid: 0x126466, tower: 0x294a45 }[model] ||
    0x174048
  let stride = 0
  function draw(i, picture) {
    const { e, kind } = records[i],
      portrait = kind === 'portrait'
    const seed = Array.from(e.name).reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 29)
    const ratio = picture ? picture.width / picture.height : portrait ? 0.79 : 1.23
    const w = Math.min(1.42, Math.max(0.7, 1.16 * ratio))
    const h = Math.min(1.19, Math.max(0.62, w / ratio))
    const cy = 1.87
    const col = i % cols,
      row = Math.floor(i / cols)
    if (ctx) {
      ctx.save()
      ctx.translate(col * tile, row * tile)
      ctx.fillStyle = '#f4ebd3'
      ctx.fillRect(0, 0, tile, tile)
      if (picture) {
        const scale = 0.98 * Math.min(w / picture.width, h / picture.height)
        const dw = (tile * picture.width * scale) / w,
          dh = (tile * picture.height * scale) / h
        ctx.drawImage(picture, (tile - dw) / 2, (tile - dh) / 2, dw, dh)
      } else printTitle(ctx, e, portrait, seed)
      ctx.restore()
    }
    anchor.makeRotationY(e.x > (e.court?.x ?? 0) ? -2.8 : 2.8)
    anchor.setPosition(e.x, standHeight(e), e.z)
    let n = stride * i
    function box(color, x, y, z, sx, sy, sz, rz = 0) {
      transform.position.set(x, y, z)
      transform.rotation.set(0, 0, rz)
      transform.scale.set(sx, sy, sz)
      transform.updateMatrix()
      frames.setMatrixAt(n, transform.matrix.premultiply(anchor))
      frames.setColorAt(n++, tint.setHex(color))
    }
    box(bronze, 0, 1.074, 0, 0.84, 0.058, 0.49)
    box(gold, 0, 1.11, 0, 0.76, 0.023, 0.43)
    box(enamel, 0, 1.13, 0, 0.71, 0.02, 0.4)
    for (const sign of [-1, 1]) {
      box(bronze, sign * 0.24, 1.34, 0, 0.061, 0.45, 0.102)
      box(gold, sign * 0.24, 1.175, 0, 0.089, 0.068, 0.14)
    }
    box(bronze, 0, cy, 0, w + 0.14, h + 0.14, 0.118)
    for (const sign of [-1, 1]) {
      box(gold, 0, cy + sign * (h / 2 + 0.042), 0, w + 0.132, 0.063, 0.143)
      box(gold, sign * (w / 2 + 0.042), cy, 0, 0.063, h + 0.072, 0.143)
      box(highlight, 0, cy + sign * (h / 2 + 0.011), 0, w + 0.04, 0.018, 0.165)
      box(highlight, sign * (w / 2 + 0.011), cy, 0, 0.018, h, 0.165)
      box(enamel, 0, cy + sign * (h / 2 + 0.05), 0, w + 0.12, 0.013, 0.157)
      box(enamel, sign * (w / 2 + 0.05), cy, 0, 0.013, h + 0.09, 0.157)
      for (const side of [-1, 1]) {
        box(
          highlight,
          sign * (w / 2 + 0.044),
          cy + side * (h / 2 + 0.044),
          0,
          0.072,
          0.072,
          0.185,
          Math.PI / 4,
        )
      }
    }
    if (!stride) {
      stride = n
      frames.count = records.length * stride
    }
    let j = i * 8
    for (const sign of [1, -1]) {
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        vertex.set((x - 0.5) * sign * w, cy + (y - 0.5) * h, sign * 0.062).applyMatrix4(anchor)
        vertices.setXYZ(j, vertex.x, vertex.y, vertex.z)
        uvs.setXY(j++, (col + 0.006 + 0.988 * x) / cols, 1 - (row + 0.006 + 0.988 * (1 - y)) / rows)
      }
    }
  }
  records.forEach((_, i) => draw(i, null))
  let pending
  function refresh() {
    pending = undefined
    map.needsUpdate = true
    vertices.needsUpdate = true
    frames.instanceMatrix.needsUpdate = true
    frames.boundingSphere = geo.boundingSphere = null
  }
  const stop = ctx
    ? loadPictures(records, (i, picture) => {
        draw(i, picture)
        pending ??= setTimeout(refresh, 100)
      })
    : null
  return {
    group,
    dispose() {
      stop?.()
      clearTimeout(pending)
      group.removeFromParent()
      frames.dispose()
      frames.geometry.dispose()
      frames.material.dispose()
      geo.dispose()
      panels.material.dispose()
      map?.dispose()
      if (canvas) canvas.width = canvas.height = 1
      group.clear()
    },
  }
}

import * as T from '../vendor/three.module.min.js'

// Orthographic view. Coordinates are screen pixels shared by the sea and the island controls.
export function layout(w, h) {
  const portrait = w < h * 0.95
  const compact = h <= 510
  const top = compact ? 48 : 80,
    bottom = compact ? 35 : 66
  const height = Math.max(1, h - top - bottom)
  const points = portrait
    ? [
        [0.26, 0.18],
        [0.74, 0.18],
        [0.5, 0.49],
        [0.26, 0.8],
        [0.74, 0.8],
      ]
    : [
        [0.19, 0.29],
        [0.5, 0.215],
        [0.81, 0.29],
        [0.34, 0.724],
        [0.66, 0.724],
      ]
  const size = Math.min(w * (portrait ? 0.385 : 0.24), height * (portrait ? 0.29 : 0.425))
  return points.map(([x, y]) => ({ x: x * w, y: top + y * height, size }))
}

function sea(ctx, w, h, points, current) {
  const blue = ctx.createLinearGradient(0, 0, 0, h)
  blue.addColorStop(0, '#103854')
  blue.addColorStop(0.42, '#157998')
  blue.addColorStop(0.74, '#11678a')
  blue.addColorStop(1, '#0b3555')
  ctx.fillStyle = blue
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#ccfaff12'
  ctx.lineWidth = 1
  for (let x = (w / 2) % 68; x < w; x += 68) ctx.strokeRect(x, 0, 68, h)
  for (let y = (h / 2) % 68; y < h; y += 68) ctx.strokeRect(0, y, w, 68)
  for (const { x, y, size } of points) {
    const r = size * 0.88
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r)
    glow.addColorStop(0, '#75e8ce')
    glow.addColorStop(0.48, '#31c6cdbb')
    glow.addColorStop(1, '#1fa7c000')
    ctx.fillStyle = glow
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  // Small wavelets and curved sailing routes.
  for (let i = 0; i < (w * h) / 2600; i++) {
    const x = w * ((i * 0.61803399) % 1),
      y = h * ((i * 0.41421356) % 1)
    const s = 4 + (i % 10)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + s / 2, y + 3, x + s, y)
    ctx.strokeStyle = i % 3 ? '#b2faff35' : '#b2faff66'
    ctx.stroke()
  }
  ctx.lineWidth = 2
  ctx.setLineDash([3, 8])
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#fff1b4be'
  const links =
    w < h * 0.95
      ? [
          [0, 1],
          [0, 2],
          [1, 2],
          [2, 3],
          [2, 4],
          [3, 4],
        ]
      : [
          [0, 1],
          [1, 2],
          [2, 4],
          [4, 3],
          [3, 0],
          [1, 3],
          [1, 4],
        ]
  for (const [a, b] of links) {
    const p = points[a],
      q = points[b]
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
    ctx.quadraticCurveTo((p.x + q.x) / 2 + (q.y - p.y) * 0.16, (p.y + q.y) / 2 - (q.x - p.x) * 0.16, q.x, q.y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  points.forEach(({ x, y, size }, i) => {
    ctx.beginPath()
    ctx.ellipse(x, y, size * 0.55, size * 0.42, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#56cecf'
    ctx.fill()
    ctx.strokeStyle = i === current ? '#ffdc84' : '#acf6ea85'
    ctx.lineWidth = i === current ? 3 : 1.5
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(x, y, size * 0.49, size * 0.38, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#a5efdb'
    ctx.fill()
  })
}

export function overview(renderer, islands, build) {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 12000)
  const angle = 0.82
  camera.position.set(0, 6000 * Math.sin(angle), 6000 * Math.cos(angle))
  camera.lookAt(0, 0, 0)
  const light = new T.DirectionalLight(0xffedd0, 2.45)
  light.position.set(-18, 28, 10)
  scene.add(light, new T.HemisphereLight(0xfffaff, 0xe9d7c8, 1.8))
  const models = islands.map((island, i) => {
    const model = build(scene, island.model)
    model.rotation.y = [0.27, -0.39, -0.29, 0.36, -0.24][i]
    return model
  })
  const ocean = document.createElement('canvas')
  let lastIsland
  return (current) => {
    const w = innerWidth,
      h = innerHeight,
      points = layout(w, h)
    const ratio = renderer.getPixelRatio()
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio)
    // A WebGL texture's allocated dimensions cannot change on upload.
    if (!scene.background || ocean.width !== width || ocean.height !== height || current !== lastIsland) {
      scene.background?.dispose()
      ocean.width = width
      ocean.height = height
      const ctx = ocean.getContext('2d')
      ctx.scale(ratio, ratio)
      sea(ctx, w, h, points, current)
      scene.background = new T.CanvasTexture(ocean)
      scene.background.colorSpace = T.SRGBColorSpace
      lastIsland = current
    }
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    camera.updateProjectionMatrix()
    models.forEach((model, i) => {
      const { x, y, size } = points[i]
      model.scale.setScalar(size / 36)
      model.position.set(x - w / 2, 0, (y - h / 2) / Math.sin(angle))
    })
    renderer.render(scene, camera)
    return points
  }
}

import * as T from '../vendor/three.module.min.js'

const pi = Math.PI
const dialHeight = 1.88
const radii = [0.74, 0.515, 0.29]
// Project onto the engraved face so taps work at any resolution and camera aspect.
export function ringAt(point, project, x, y) {
  const origin = project(point.x, dialHeight, point.z - 0.22)
  const unit = project(point.x, dialHeight + 1, point.z - 0.22)
  const radius = Math.hypot(origin.x - x, origin.y - y) / Math.abs(origin.y - unit.y)
  return radii.findIndex((r) => Math.abs(r - radius) <= 0.112)
}
export function lockLocation(c) {
  return c.part === 1 && c.group.cat === 'art' && c.group.subName.startsWith('世界名画')
    ? { x: c.x, z: c.z }
    : null
}

// Keep the dial circular and reserve space below for the controls, including portrait screens.
export function lockView(camera, point, height) {
  const visible = Math.max(0.35, 1 - 185 / height)
  const slope = Math.tan((camera.fov * pi) / 360)
  const distance = 0.24 + 1.24 / (slope * Math.min(visible, camera.aspect))
  const y = dialHeight - (distance - 0.24) * slope * (1 - visible)
  camera.position.set(point.x, y, point.z - distance)
  camera.lookAt(point.x, y, point.z)
}

export function starLock(point, state) {
  const group = new T.Group()
  group.name = 'Star lock'
  group.position.set(point.x, 0, point.z)
  group.rotation.y = pi
  const geometries = new Set(),
    materials = new Set()
  const metal = (color, emissive = 0) =>
    new T.MeshStandardMaterial({ color, emissive, metalness: 0.32, roughness: 0.36 })
  const brass = metal(0xe0a14c),
    gold = metal(0xffdf89, 0x351b06),
    dark = metal(0x14273f),
    teal = metal(0x205168)
  const glow = new T.MeshBasicMaterial({ color: 0xffef99 })
  const sides = [-1, 1]
  function mesh(parent, geo, mat, x, y, z) {
    const m = new T.Mesh(geo, mat)
    geometries.add(geo)
    materials.add(mat)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  function ring(parent, r, t, z, material) {
    return mesh(parent, new T.TorusGeometry(r, t, 8, 96), material, 0, 0, z)
  }
  function stand(top, bottom, h, y, mat, n = 12) {
    const part = mesh(group, new T.CylinderGeometry(top, bottom, h, n), mat, 0, y, 0)
    part.castShadow = true
    return part
  }
  stand(0.93, 0.98, 0.13, 0.09, dark)
  stand(0.82, 0.93, 0.08, 0.19, brass)
  stand(0.54, 0.8, 0.15, 0.3, teal)
  stand(0.44, 0.56, 0.1, 0.42, gold)
  stand(0.49, 0.39, 0.23, 0.55, dark)
  stand(0.6, 0.55, 0.1, 0.69, brass)
  stand(0.68, 0.61, 0.08, 0.78, teal)
  for (const sign of sides) {
    const finial = mesh(group, new T.CylinderGeometry(0.042, 0.085, 1.48, 8), brass, 0.81 * sign, 0.94, 0)
    finial.rotation.z = -0.33 * sign
    mesh(group, new T.OctahedronGeometry(0.101), gold, 1.06 * sign, 1.67, 0)
  }

  const dial = new T.Group()
  dial.position.y = dialHeight
  group.add(dial)
  const plate = new T.Group()
  dial.add(plate)
  const body = mesh(plate, new T.CylinderGeometry(1.04, 1.04, 0.22, 96), dark, 0, 0, 0)
  body.rotation.x = pi / 2
  body.castShadow = true
  for (const side of sides) {
    ring(plate, 1.008, 0.042, 0.105 * side, brass)
    ring(plate, 0.86, 0.012, 0.116 * side, gold)
  }
  const back = mesh(plate, new T.OctahedronGeometry(0.47), brass, 0, 0, -0.11)
  back.scale.z = 0.21
  ring(plate, 0.55, 0.027, -0.12, gold)
  // One engraved enamel face with a fixed compass scale behind the three rotating bezels.
  const canvas = globalThis.document?.createElement('canvas')
  if (canvas) {
    canvas.width = canvas.height = 1024
    const ctx = canvas.getContext('2d')
    ctx.translate(512, 512)
    ctx.fillStyle = '#12233c'
    ctx.fillRect(-512, -512, 1024, 1024)
    ctx.fillStyle = '#ffdb85'
    ctx.font = 'bold 54px Georgia,serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i < 120; i++) {
      if (i % 30 === 0) {
        ctx.save()
        ctx.translate(0, -475)
        ctx.rotate((-i * pi) / 60)
        ctx.fillText('NESW'[i / 30], 0, 0)
        ctx.restore()
      } else if (i % 30 !== 1 && i % 30 !== 29) {
        const w = i % 5 ? 2 : 5
        ctx.fillRect(-w / 2, -486, w, i % 5 ? 14 : 34)
      }
      ctx.rotate(pi / 60)
    }
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    mesh(plate, new T.CircleGeometry(0.982, 96), new T.MeshBasicMaterial({ map: texture }), 0, 0, 0.113)
  }
  const dials = radii.map((r, i) => {
    const frame = new T.Group(),
      wheel = new T.Group()
    frame.name = 'Astrolabe ' + i
    frame.rotation.order = 'ZYX'
    frame.add(wheel)
    dial.add(frame)
    const color = [0xffc541, 0x37e6ec, 0xff6656][i]
    const jewel = new T.MeshBasicMaterial({ color })
    const shade = [0x865227, 0x136378, 0x8d3740][i]
    ring(wheel, r, 0.088, 0.13, metal(shade))
    for (const sign of sides) ring(wheel, r + sign * 0.09, 0.013, 0.162, brass)
    const count = 48 - i * 12
    const geo = new T.BoxGeometry(0.013, 0.043, 0.015)
    geometries.add(geo)
    const ticks = new T.InstancedMesh(geo, gold, count - 1)
    const stamp = new T.Object3D()
    for (let j = 1; j < count; j++) {
      const a = (j * 2 * pi) / count
      stamp.position.set(-r * Math.sin(a), r * Math.cos(a), 0.22)
      stamp.rotation.z = a
      stamp.scale.y = j % (count / 4) ? 1 : 2.2
      stamp.updateMatrix()
      ticks.setMatrixAt(j - 1, stamp.matrix)
    }
    wheel.add(ticks)
    const arrow = mesh(wheel, new T.ConeGeometry(0.105, 0.185, 4), jewel, 0, r, 0.237)
    arrow.scale.z = 0.58
    const hub = mesh(wheel, new T.OctahedronGeometry(0.048), glow, 0, r - 0.042, 0.3)
    hub.scale.z = 0.5
    wheel.rotation.z = (-state.rings[i] * pi) / 2
    return { frame, wheel }
  })

  const crystal = mesh(dial, new T.OctahedronGeometry(0.15), metal(0xffac23, 0x915217), 0, 0, 0.24)
  const halo = ring(dial, 0.16, 0.015, 0.26, gold)
  const light = new T.PointLight(0xffc26b, 1.3, 3)
  light.position.set(0, 0.34, 1.4)
  dial.add(light)
  const motes = []
  for (let i = 0; i < 84; i++) {
    const a = i * 2.4,
      r = 0.6 + 0.58 * Math.sin(i * 0.68)
    motes.push(r * Math.sin(a), r * Math.cos(a), 0.32 + 0.35 * Math.cos(i))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(motes, 3))
  const sparks = new T.Points(
    geometry,
    new T.PointsMaterial({
      color: 0xffeb9c,
      size: 0.022,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  dial.add(sparks)
  let progress = Number(state.opened)
  return {
    group,
    point,
    update(time, dt, next) {
      progress = T.MathUtils.clamp(progress + (next.opened ? 1 : -1) * dt * 0.96, 0, 1)
      const t = progress * progress * (3 - 2 * progress)
      plate.position.z = -t * 0.61
      dials.forEach(({ frame, wheel }, i) => {
        const delta = (-next.rings[i] * pi) / 2 - wheel.rotation.z
        const step = Math.atan2(Math.sin(delta), Math.cos(delta))
        wheel.rotation.z += step * (1 - Math.exp(-14 * dt))
        frame.rotation.z = (t * i * pi) / 3
        frame.rotation.y = t * (i === 1 ? -1 : 1) * 1.12
        frame.position.z = t * 0.25
      })
      crystal.rotation.y = time * 1.5
      crystal.position.z = 0.24 + t * 0.52
      crystal.scale.set(1 + t * 0.35, 1 + t * 0.94, 1 + t * 0.35)
      halo.position.z = crystal.position.z
      halo.scale.setScalar(1 + 1.1 * t)
      halo.rotation.x = t * (1 + 0.18 * Math.sin(time))
      light.intensity = 1.25 + t * 2 + 0.28 * Math.sin(time * 2)
      sparks.rotation.z = time * 0.29
      sparks.material.opacity = 0.2 + 0.7 * t
      sparks.position.z = t * 0.38
    },
    dispose() {
      group.removeFromParent()
      group.traverse((m) => {
        if (m.isInstancedMesh) m.dispose()
      })
      geometry.dispose()
      sparks.material.dispose()
      for (const g of geometries) g.dispose()
      for (const m of materials) {
        m.map?.dispose()
        m.dispose()
      }
      group.clear()
    },
  }
}

// Models and animation by Dogxi. See xian/assets.md for attribution and changes.
import * as T from '../vendor/three.module.min.js'
import { GLTFLoader } from '../vendor/GLTFLoader.js'
import { bindPose } from './xian/skeleton.js'

function disposeTree(root) {
  const resources = new Set()
  root.traverse((o) => {
    if (o.geometry) resources.add(o.geometry)
    if (o.skeleton) resources.add(o.skeleton)
    if (o.material) {
      resources.add(o.material)
      for (const v of Object.values(o.material)) if (v?.isTexture) resources.add(v)
    }
  })
  for (const r of resources) {
    if (r.isTexture) r.image?.close?.()
    r.dispose()
  }
}

// The GLB stores both ribbons stretched straight. Bend them along a chain
// of fixed-length segments, keeping all three material strips on the same seam.
function headStream(node, kind, length) {
  const hair = kind === 2
  const steps = 32
  const path = Array.from({ length: steps + 1 }, () => new T.Vector3())
  const direction = new T.Vector3()
  const parts = []
  node.traverse((mesh) => {
    if (!mesh.isMesh) return
    const { position: p, uv } = mesh.geometry.attributes
    const rest = p.array.slice()
    const samples = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) {
      samples[i] = steps * T.MathUtils.clamp(hair ? -p.getZ(i) / 1.18 : 1 - uv.getY(i), 0, 1)
    }
    p.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    parts.push({ p, rest, samples, geometry: mesh.geometry })
  })
  let wind = 0,
    turn = 0
  return (dt, time, flow, bank, reduced) => {
    const rate = hair ? 4 : 7
    wind = T.MathUtils.damp(wind, flow, rate, dt)
    turn = T.MathUtils.damp(turn, bank, rate, dt)
    const clock = reduced ? 0 : time
    const phase = clock * (hair ? 3.2 : 5.1) + kind * 2.2
    for (let j = 1; j <= steps; j++) {
      const u = j / steps
      const wave = phase - u * (hair ? 6 : 10)
      const flutter = Math.sin(wave) + 0.32 * Math.sin(wave * 1.67 + 0.7)
      const x =
        (hair ? -0.19 : kind ? 0.21 : 0.34) * (1 - 0.38 * wind) +
        turn * u * 0.46 +
        (0.035 + 0.13 * u) * Math.sin(wave * 0.72)
      const drop = hair ? 0.24 + 0.97 * (1 - wind) : 0.055 + 0.68 * (1 - wind) + kind * 0.14
      const y = 0.13 * (1 - u) - drop * (0.25 + u) + (0.08 + 0.25 * u) * (hair ? 0.47 : 1) * flutter
      direction.set(x, y, -1).normalize()
      path[j].copy(path[j - 1]).addScaledVector(direction, length / steps)
    }
    for (const { p, rest, samples, geometry } of parts) {
      for (let i = 0; i < p.count; i++) {
        const q = samples[i],
          j = Math.min(steps - 1, Math.floor(q)),
          u = q / steps
        const a = path[j],
          b = path[j + 1],
          f = q - j
        let x = a.x + (b.x - a.x) * f,
          y = a.y + (b.y - a.y) * f
        const z = a.z + (b.z - a.z) * f
        if (hair) {
          // Remove the baked sweep before applying the heavier moving arc.
          x += rest[i * 3] + 0.19 * u * u
          y += rest[i * 3 + 1] + 0.34 * u * u
        } else {
          const twist = u * (0.67 * Math.sin(phase * 0.56 - u * 5) + 0.32 * Math.cos(phase - u * 11))
          x += rest[i * 3 + 1] * Math.sin(twist)
          y += rest[i * 3 + 1] * Math.cos(twist)
        }
        p.setXYZ(i, x, y, z)
      }
      p.needsUpdate = true
      if (!hair) geometry.computeVertexNormals()
    }
  }
}

export async function summonSword(signal) {
  const loader = new GLTFLoader()
  const results = await Promise.allSettled(
    ['hero', 'jian'].map(async (name) => {
      const response = await fetch(new URL('./xian/' + name + '.glb', import.meta.url), { signal })
      if (!response.ok) throw Error(name + ' ' + response.status)
      return loader.parseAsync(await response.arrayBuffer(), '')
    }),
  )
  const failure = results.find((r) => r.status === 'rejected')
  if (failure || signal.aborted) {
    for (const r of results) if (r.status === 'fulfilled') disposeTree(r.value.scene)
    throw failure?.reason || signal.reason
  }
  const [hero, jian] = results.map((r) => r.value)
  const body = new T.Group(),
    root = hero.scene
  root.add(jian.scene)
  root.rotation.y = Math.PI
  body.add(root)
  body.scale.setScalar(1.55)
  const get = (name) => root.getObjectByName(name)
  const deform = bindPose(root, get)
  // Parent sibling controls at their bind offsets to pivot sleeves at the elbows.
  const arms = ['L', 'R'].map((side) => {
    const upper = get('Arm' + side),
      lower = get('Forearm' + side),
      hand = get('Hand' + side)
    lower.attach(hand)
    upper.attach(lower)
    const sleeve = get('Water' + side)
    get('Chest').attach(sleeve)
    const cloth = []
    sleeve.traverse((o) => {
      if (o.isMesh) {
        const p = o.geometry.attributes.position
        cloth.push({ p, rest: p.array.slice() })
      }
    })
    const elbow = new T.Vector3(),
      wrist = new T.Vector3(),
      axis = new T.Vector3()
    function drape(t, flow) {
      elbow.copy(lower.position).applyQuaternion(upper.quaternion)
      wrist.copy(hand.position).applyQuaternion(lower.quaternion).applyQuaternion(upper.quaternion)
      for (const { p, rest } of cloth) {
        for (let i = 0; i < p.count; i++) {
          const x = rest[3 * i],
            y = rest[3 * i + 1],
            z = rest[3 * i + 2]
          const d = Math.abs(x) - 0.188
          const hem = Math.max(0, -y)
          axis
            .copy(elbow)
            .multiplyScalar(Math.min(1, d / 0.302))
            .addScaledVector(wrist, Math.max(0, d - 0.302) / 0.262)
          p.setXYZ(
            i,
            upper.position.x + axis.x + hem * 0.08 * Math.sin(t * 3 + x * 5),
            axis.y + y * 0.86,
            axis.z + z - hem * (0.24 + 0.58 * flow),
          )
        }
        p.needsUpdate = true
      }
    }
    const sign = side === 'L' ? 1 : -1
    const indexPair = get('Sign' + side),
      outerPair = get('Curl' + side)
    const thumb = get('Thumb' + side),
      thumbTip = get('ThumbTip' + side)
    const fingers = ['Index', 'Middle', 'Ring', 'Little'].map((name) => [
      get(name + side),
      get(name + 'Tip' + side),
    ])
    function pose(t, flow, bank, reduced, walking, swing) {
      const lift = sign * bank
      const breeze = reduced ? 0 : Math.sin(1.9 * t + sign * 0.75)
      // Sweep the elbows aft and leave the forearms slightly forward of them.
      // Bank is already eased by the flight controller.
      upper.rotation.set(
        0,
        sign * (0.58 + 0.16 * flow + 0.04 * breeze) - 0.04,
        sign * (-1.03 + 0.47 * flow + 0.24 * lift + 0.04 * breeze) + 0.06,
        'YZX',
      )
      lower.rotation.set(
        sign * (0.22 + 0.09 * flow),
        -sign * (0.5 - 0.12 * flow + 0.08 * lift),
        sign * (0.32 - 0.15 * flow + 0.03 * breeze),
        'YZX',
      )
      hand.rotation.set(
        sign * 0.05,
        sign * (0.04 + 0.06 * flow),
        sign * (-0.065 + 0.17 * flow - 0.025 * breeze),
      )
      // Pinky and ring fingers close further than the leading pair.
      const grip = 0.14 - 0.07 * flow + 0.018 * breeze
      indexPair.rotation.z = -sign * grip
      outerPair.rotation.z = -sign * (grip + 0.075)
      thumb.rotation.set(0, sign * 0.23, -sign * 0.14)
      thumbTip.rotation.z = -sign * 0.22
      for (let i = 0; i < fingers.length; i++) {
        const [joint, tip] = fingers[i]
        const bend = grip * 1.45 + 0.055 * i
        joint.rotation.set(0, sign * (1.5 - i) * 0.033, -sign * bend)
        tip.rotation.z = -sign * bend * 0.56
      }
      if (walking) {
        upper.rotation.set(0, sign * 0.3, -sign * 1.28, 'YZX')
        upper.rotateX(-sign * 0.36 * swing)
        lower.rotation.set(0, -sign * 0.42, sign * 0.13)
      }
      drape(t, flow)
    }
    return pose
  })
  const chest = get('Chest'),
    head = get('Head')
  const mixer = new T.AnimationMixer(root)
  const [idle, glide] = ['Idle', 'Glide'].map((name) =>
    mixer.clipAction(T.AnimationClip.findByName(hero.animations, name)).play(),
  )
  const headStreams = [
    headStream(get('Silk'), 0, 1.43),
    headStream(get('SilkB'), 1, 1.1),
    headStream(get('Ponytail'), 2, 1.18),
  ]
  const silk = ['Coattails', 'Tassel'].map(get)
  const rest = silk.map((o) => o.quaternion.clone())
  root.traverse((o) => {
    if (!o.isMesh) return
    if (o.material.name === 'Landscape silk') o.material.color.multiplyScalar(2.4)
    if (o.material.metalness > 0.45) o.material.metalness = 0.35
    if (['Honed edge', 'Jade', 'Spirit'].includes(o.material.name)) o.material.emissive.setRGB(0.3, 1.9, 2.8)
  })
  // Three tapering streams in sword space. Their tips bend away from a turn.
  const streams = [-1, 0, 1].map((side) => {
    const g = new T.PlaneGeometry(1, 1, 1, 32)
    const m = new T.MeshBasicMaterial({
      color: side ? 0x59efff : 0xc4fff9,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: true,
      blending: T.NormalBlending,
    })
    m.color.multiplyScalar(3)
    const mesh = new T.Mesh(g, m)
    mesh.frustumCulled = false
    body.add(mesh)
    return { side, m, p: g.attributes.position }
  })
  const legs = ['L', 'R'].map((side) =>
    ['Thigh', 'Calf', 'Boot'].map((part) => {
      const joint = get(part + side)
      return { joint, rest: joint.position.clone() }
    }),
  )
  let stride = 0
  let flow = 0
  function update(dt, t, thrust, bank, reduced, walking = false, dive = 0) {
    jian.scene.visible = !walking
    flow = T.MathUtils.damp(flow, walking ? 0 : thrust, 6, dt)
    if (walking) stride += dt * thrust * 9
    const step = walking ? thrust : 0
    legs.forEach(([hip, knee, foot], i) => {
      const angle = stride + i * Math.PI
      const swing = Math.sin(angle) * step,
        lift = Math.max(0, Math.cos(angle)) * step
      foot.joint.position.copy(foot.rest)
      foot.joint.position.z += 0.26 * swing
      foot.joint.position.y += 0.114 * lift + 0.043 * swing * swing
      knee.joint.position.copy(knee.rest)
      knee.joint.position.z += 0.13 * swing + 0.15 * lift
      knee.joint.position.y += 0.06 * lift
      hip.joint.rotation.x = -0.32 * swing - 0.33 * lift
      knee.joint.rotation.x = -0.32 * swing + 0.36 * lift
    })
    idle.setEffectiveWeight(1 - flow)
    glide.setEffectiveWeight(flow)
    mixer.update(dt)
    chest.rotation.set(
      0.08 + flow * 0.32 + dive * 0.21,
      0.14 - bank * 0.48 + step * 0.1 * Math.sin(stride),
      0.04 + bank * 0.4,
      'YXZ',
    )
    head.rotation.set(-0.1 - flow * 0.28, -0.14 - bank * 0.5, 0)
    for (const pose of arms) pose(t, flow, bank, reduced, walking, step * Math.sin(stride))
    for (const animate of headStreams) animate(dt, t, flow, bank, reduced)
    silk.forEach((o, index) => {
      const phase = t * 4 + index + 3
      o.quaternion.copy(rest[index])
      o.rotateY(bank * 0.9 + Math.sin(phase) * 0.08)
      o.rotateX(0.11 * Math.sin(phase + t) + 0.1 * flow)
    })
    body.updateMatrixWorld(true)
    deform()
    for (const { side, m, p } of streams) {
      m.visible = !walking
      m.opacity = (side ? 0.34 : 0.8) * (reduced ? 0.25 : 1)
      for (let i = 0; i <= 32; i++) {
        const u = i / 32,
          z = -1.72 + u * (3.5 + flow * 4)
        const x = side * (0.12 + u * 0.45) + u * u * bank * 3
        const y = -0.017 + u * 0.12 * Math.sin(t * 4 + side * 2 - u * 8)
        const w = (side ? 0.055 : 0.125) * Math.sin(Math.PI * u) ** 0.6
        p.setXYZ(i * 2, x - w, y, z)
        p.setXYZ(i * 2 + 1, x + w, y, z)
      }
      p.needsUpdate = true
    }
  }
  return {
    body,
    update,
    dispose() {
      body.removeFromParent()
      mixer.stopAllAction()
      disposeTree(body)
    },
  }
}

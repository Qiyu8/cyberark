import * as T from '../vendor/three.module.min.js'

// The walkable part of the island is the union of three overlapping circles.
// Exclude the south causeway, the inland river and the back of the monuments.
export function coastDistance(x, z) {
  if (z < -0.43 || z > 16.7 || Math.abs(x) < 4.4) return Infinity
  return Math.max(14.35 - Math.hypot(x, z + 4), 7.12 - Math.hypot(x, z - 8), 6.04 - Math.hypot(x, z - 14))
}
export function crossingIntent({ x, z }, heading, altitude, move) {
  if (altitude >= 37.9 && move.fly) return 'skies'
  if (move.fly || altitude || coastDistance(x, z) > 0.48) return null
  const dx = move.x * Math.cos(heading) + move.y * Math.sin(heading)
  const dz = move.y * Math.cos(heading) - move.x * Math.sin(heading)
  return dx * Math.sign(x) > 0.45 && coastDistance(x + dx * 0.4, z + dz * 0.4) < coastDistance(x, z) - 0.08
    ? 'dive'
    : null
}

// Keep the original camera, actor and simulation position intact between frames.
// Only the transition render travels outside the ordinary collision boundary.
export function passageShot({ player, camera, scene, renderer, animate, weather, region, step }, id) {
  const from = player.position.clone(),
    rotation = player.rotation.clone()
  const eye = camera.position.clone(),
    orientation = camera.quaternion.clone()
  const sea = id === 'dive',
    side = Math.sign(from.x) || 1
  const offset = eye.clone().sub(from)
  const forward = new T.Vector3(-offset.x, 0, -offset.z).normalize()
  const target = new T.Vector3(),
    look = new T.Quaternion()
  const originalFog = scene.fog.density
  return (t, back) => {
    const now = performance.now() * 0.001
    const ease = t * t * (3 - 2 * t)
    const p = player.position
    try {
      if (sea) {
        p.x = from.x + side * (7.5 + Math.max(0, coastDistance(from.x, from.z))) * t
        p.y = from.y + 1.45 * Math.sin(Math.PI * t) - (from.y + 3.6) * t * t
        player.rotation.y +=
          Math.atan2(
            Math.sin((-side * Math.PI) / 2 - rotation.y),
            Math.cos((-side * Math.PI) / 2 - rotation.y),
          ) * Math.min(1, t * 4)
        player.rotation.order = 'YXZ'
        player.rotation.x = (back ? 0.65 : -1.04) * ease
        camera.position.lerp(target.set(p.x - side * 0.65, p.y + 3.1, p.z + 5.35), ease)
      } else {
        p.addScaledVector(forward, 6 * t)
        p.y += t * t * 29
        camera.position.lerp(
          target.copy(p).addScaledVector(forward, -6.7).addScaledVector(camera.up, -2),
          ease,
        )
        scene.fog.density = originalFog + 0.065 * t * t
      }
      animate(now, step, false, sea ? 0 : 1, 0)
      camera.lookAt(p.x, p.y + 1, p.z)
      look.copy(camera.quaternion)
      camera.quaternion.copy(orientation).slerp(look, Math.min(1, t * 3))
      camera.updateMatrixWorld()
      weather.update(now, p, camera, region)
      renderer.render(scene, camera)
    } finally {
      scene.fog.density = originalFog
      p.copy(from)
      player.rotation.copy(rotation)
      camera.position.copy(eye)
      camera.quaternion.copy(orientation)
      camera.updateMatrixWorld()
    }
  }
}

export function curtain(dialog, id) {
  const el = document.createElement('div')
  el.className = 'passageVeil ' + id
  el.setAttribute('aria-hidden', 'true')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduce)
    for (let n = 0; n < 26; n++) {
      const b = document.createElement('i')
      b.style.cssText =
        'left:' +
        (((n * 43) % 105) - 5) +
        '%;top:' +
        ((n * 17) % 113) +
        '%;animation-delay:-' +
        n * 0.21 +
        's;--d:' +
        (4 + ((n * 23) % 32)) +
        'px'
      el.append(b)
    }
  dialog.append(el)
  function run(ms, fn) {
    return new Promise((resolve, reject) => {
      let start
      function frame(now) {
        if (!el.isConnected) return resolve(false)
        start ??= now
        const t = Math.min(1, (now - start) / (reduce ? 120 : ms))
        try {
          fn(t)
        } catch (e) {
          reject(e)
          return
        }
        if (t === 1) resolve(true)
        else requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
  }
  return {
    cover(shot) {
      return run(shot ? 1150 : 480, (t) => {
        if (shot && !reduce) shot(t, false)
        el.style.opacity = shot && !reduce ? T.MathUtils.smoothstep(t, 0.56, 1) : t
      })
    },
    reveal(shot) {
      return run(shot ? 1070 : 480, (t) => {
        if (shot && !reduce) shot(1 - t, true)
        el.style.opacity = 1 - T.MathUtils.smoothstep(t, 0, shot ? 0.58 : 1)
      }).finally(() => el.remove())
    },
  }
}

import * as T from '../vendor/three.module.min.js'

// The coast follows the walking limits. Leave the central causeway and rivers out.
function shoreVector(x, z, region) {
  if (region && z >= 37) {
    const sides = [
      [region.width / 2 - 0.45 - Math.abs(x), Math.sign(x), 0],
      [region.end - 0.45 - z, 0, 1],
    ]
    if (Math.abs(x) > 4.4) sides.push([z - 38.45, 0, -1])
    return sides.reduce((a, b) => (a[0] < b[0] ? a : b))
  }
  if (z < -0.43 || z > 19.9 || Math.abs(x) < 3.15) return [Infinity, 0, 0]
  const delta = Math.max(
    14.35 - Math.hypot(x, z + 4),
    7.12 - Math.hypot(x, z - 8),
    6.04 - Math.hypot(x, z - 14),
  )
  return [delta, Math.sign(x), 0]
}
export function coastDistance(x, z, region) {
  return shoreVector(x, z, region)[0]
}
export function crossingIntent({ x, z }, heading, altitude, move, region) {
  if (altitude >= 37.9 && move.fly) return 'skies'
  const distance = coastDistance(x, z, region)
  if (move.fly || altitude || distance > 0.82) return null
  const dx = move.x * Math.cos(heading) + move.y * Math.sin(heading)
  const dz = move.y * Math.cos(heading) - move.x * Math.sin(heading)
  return Math.hypot(dx, dz) > 0.32 && coastDistance(x + dx * 0.32, z + dz * 0.32, region) < distance - 0.048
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
    [gap, sx, sz] = shoreVector(from.x, from.z, region)
  const jump = 7.5 + (Number.isFinite(gap) ? Math.max(0, gap) : 0)
  const yaw = Math.atan2(-sx, -sz)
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
        p.x = from.x + sx * jump * t
        p.z = from.z + sz * jump * t
        p.y = from.y + 1.45 * Math.sin(Math.PI * t) - (from.y + 3.6) * t * t
        player.rotation.y +=
          Math.atan2(Math.sin(yaw - rotation.y), Math.cos(yaw - rotation.y)) * Math.min(1, t * 4)
        player.rotation.order = 'YXZ'
        player.rotation.x = (back ? 0.65 : -1.04) * ease
        camera.position.lerp(
          target.set(p.x - sx * 0.65 + sz * 5.35, p.y + 3.1, p.z + Math.abs(sx) * 5.35 - sz * 0.65),
          ease,
        )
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

export function curtain(dialog, id, returning = false) {
  const el = document.createElement('div')
  el.className = 'passageVeil ' + id
  el.setAttribute('aria-hidden', 'true')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const sky = id === 'skies'
  if (sky) {
    el.innerHTML = `<div class="skySeal">
      <svg viewBox="-160 -140 320 280" fill="none" aria-hidden="true">
        <circle r="106" stroke="#ffe4a6" opacity=".55"/>
        <circle class="skyOrbit" r="114" stroke="#ffde91" stroke-width="3" stroke-dasharray="1 11"/>
        <path d="M0 -127L5 -114 0 -101 -5 -114Z M0 127L5 114 0 101 -5 114Z" fill="#fff1ae"/>
        <circle r="76" fill="#ffda8a"/>
        <circle r="68" stroke="#fff2c0"/>
        <g class="skyCitadel">
          <path fill="#214670" d="M-82 24H82L62 40 45 41 34 66 23 60 6 96 -8 72 -16 79 -30 50 -51 55 -58 40Z"/>
          <path fill="#377394" d="M-75 27L-51 55 -47 34 -30 50 -32 29 -8 72 6 96 0 30 23 60 35 34 62 40 82 24Z"/>
          <path fill="#16537a" d="M-64 22V-11H-50V9H-37V-36H-21V-14H-11V-57H11V-14H21V-36H37V9H50V-11H64V22Z"/>
          <path fill="#fff1c1" d="M0 -57H11V-14H0ZM29 -36H37V9H29ZM-29 -36H-21V9H-29ZM-57 -11H-50V12H-57ZM57 -11H64V12H57Z"/>
          <path fill="#10375a" d="M-16 -56L0 -92 16 -56ZM-41 -35L-29 -58 -17 -35ZM17 -35L29 -58 41 -35ZM-68 -10L-57 -28 -46 -10ZM46 -10L57 -28 68 -10ZM-49 22V4H-24V-15H24V4H49V22Z"/>
          <path stroke="#ffe393" stroke-width="3" d="M-82 23H82M-22 14V2M22 14V2M-6 -45V-30"/>
          <path fill="#ffcb75" d="M-8 22V6Q0 -12 8 6V22Z"/>
        </g>
        <path stroke="#fff2ba" stroke-width="2" d="M-83 5C-303 93 252 -5 84 -16"/>
        <g fill="#fff4c8"><path d="M-125 -30l3 10 10 3 -10 3 -3 10 -3 -10 -10 -3 10 -3ZM113 19l3 11 10 3 -10 3 -3 10 -3 -10 -10 -3 10 -3Z"/></g>
      </svg>
      <strong>${returning ? '文明群岛' : '天空之城'}</strong>
      <span>${returning ? '随风归航' : '穿越云海'}</span>
    </div>`
  }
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
      return run(sky ? (shot ? 1440 : 620) : shot ? 1150 : 480, (t) => {
        if (shot && !reduce) shot(t, false)
        el.style.opacity = shot && !reduce ? T.MathUtils.smoothstep(t, sky ? 0.32 : 0.56, sky ? 0.88 : 1) : t
      })
    },
    reveal(shot) {
      return run(sky ? 1120 : shot ? 1070 : 480, (t) => {
        if (shot && !reduce) shot(1 - t, true)
        el.style.opacity = 1 - T.MathUtils.smoothstep(t, sky ? 0.24 : 0, shot ? 0.58 : 1)
      }).finally(() => el.remove())
    },
  }
}

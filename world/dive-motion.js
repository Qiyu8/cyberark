import { MathUtils, Vector3 } from '../vendor/three.module.min.js'

const { clamp, damp } = MathUtils
const waterline = -0.44
const radius = 0.43
const eyeRadius = 0.24
const clear = () => false

// Local +X points down the trench. Heading increases towards +Z and pitch
// increases upwards. Current is expressed in world metres per second.
export function createDiveMotion(camera, p, floor, blocked = clear) {
  const forward = new Vector3()
  const velocity = new Vector3()
  const target = new Vector3()
  const anchor = new Vector3()
  const eye = new Vector3()
  const look = new Vector3()
  const sample = new Vector3()
  let yaw = 0,
    pitch = -0.09,
    azimuth = 0,
    elevation = pitch
  let zoomFactor = 0.77,
    reach = 0
  p.z ??= 0

  function aim() {
    const horizontal = Math.cos(pitch)
    forward.set(horizontal * Math.cos(yaw), Math.sin(pitch), horizontal * Math.sin(yaw))
    p.dir = forward.x >= 0 ? 1 : -1
  }
  aim()

  function turn(dx, dy) {
    yaw += dx * 0.005
    pitch = clamp(pitch - dy * 0.004, -1.25, 1.16)
    aim()
  }

  function zoom(delta) {
    zoomFactor = clamp(zoomFactor * Math.exp(delta * 0.001), 0.62, 1.65)
  }

  // Resolve controls in short segments so a boost cannot pass through a
  // narrow column. On collision, preserve the unblocked axes for sliding.
  function move(x, y, z) {
    const bottom = floor(x, z) + 1
    if (bottom > waterline || bottom > p.y + 0.36) return false
    const level = clamp(y, bottom, waterline)
    if (blocked(x, level, z, radius)) return false
    p.x = x
    p.y = level
    p.z = z
    return true
  }

  function step(dt, ahead, strafe, vertical, speed, current) {
    if (!(dt > 0)) return 0
    const x0 = p.x,
      y0 = p.y,
      z0 = p.z
    const minY = floor(p.x, p.z) + 1
    p.y = clamp(p.y, minY, waterline)
    target.copy(forward).multiplyScalar(ahead)
    target.x -= Math.sin(yaw) * strafe
    target.z += Math.cos(yaw) * strafe
    target.y += vertical
    target.multiplyScalar(speed / Math.max(1, target.length()))
    target.x += current?.x ?? 0
    target.z += current?.z ?? 0
    const count = Math.max(1, Math.ceil(dt * Math.max(60, target.length() / 0.12, velocity.length() / 0.12)))
    const h = dt / count
    const response = 1 - Math.exp(-h * (ahead || strafe || vertical ? 8 : 5))
    for (let i = 0; i < count; i++) {
      velocity.lerp(target, response)
      const x = clamp(p.x + velocity.x * h, -13.6, 28.8)
      const y = p.y + velocity.y * h
      const z = clamp(p.z + velocity.z * h, -13, 5)
      if (!move(x, y, z)) {
        if (!move(p.x, y, p.z)) velocity.y = 0
        if (!move(x, p.y, p.z)) velocity.x = 0
        if (!move(p.x, p.y, z)) velocity.z = 0
      }
      if (p.y >= waterline && velocity.y > 0) velocity.y = 0
    }
    return Math.hypot(p.x - x0, p.y - y0, p.z - z0) / dt
  }

  function follow(dt) {
    const snap = !dt || !reach
    const lag = snap ? 1 : 1 - Math.exp(-dt * 13)
    azimuth += Math.atan2(Math.sin(yaw - azimuth), Math.cos(yaw - azimuth)) * lag
    elevation += (pitch - elevation) * lag
    const fx = Math.cos(azimuth),
      fz = Math.sin(azimuth)
    const up = Math.sin(elevation),
      flat = Math.cos(elevation)
    const distance = (5.35 + Math.max(0, 1 - camera.aspect) * 2.5) * zoomFactor
    const shoulder = 0.235 * distance
    anchor.set(p.x, p.y, p.z)
    eye.set(
      p.x - fx * flat * distance - fz * shoulder,
      p.y - up * distance + 1.06 * zoomFactor,
      p.z - fz * flat * distance + fx * shoulder,
    )
    // Lift the boom above intervening relief when there is room overhead.
    // Never move the lens through the waterline, even when looking down.
    const checks = Math.ceil(distance / 0.15)
    for (let i = 1; i <= checks; ++i) {
      const fraction = i / checks
      sample.lerpVectors(anchor, eye, fraction)
      const lift = floor(sample.x, sample.z) + eyeRadius - sample.y
      if (lift > 0) eye.y += lift / fraction
      if (eye.y >= -eyeRadius) break
    }
    eye.y = Math.min(-eyeRadius, eye.y)
    let available = eye.distanceTo(anchor)
    for (let i = 1; i <= checks; ++i) {
      sample.lerpVectors(anchor, eye, i / checks)
      if (
        sample.y < floor(sample.x, sample.z) + eyeRadius - 0.001 ||
        blocked(sample.x, sample.y, sample.z, eyeRadius)
      ) {
        available *= (i - 1) / checks
        break
      }
    }
    reach = snap || available < reach ? available : damp(reach, available, 5, dt)
    camera.position.subVectors(eye, anchor).setLength(reach).add(anchor)
    const lens = camera.position
    lens.y = clamp(lens.y, floor(lens.x, lens.z) + eyeRadius, -eyeRadius)
    look.set(p.x + 1.65 * flat * fx, p.y + 1.65 * up + 0.22, p.z + 1.65 * flat * fz)
    // Keep the diver in frame when the spring arm retracts near a wall or surface.
    look.lerp(anchor, 1 - Math.min(1, reach / 5.35))
    camera.lookAt(look)
    camera.updateMatrixWorld()
  }

  function reset() {
    yaw = 0
    pitch = -0.09
    zoomFactor = 0.77
    velocity.set(0, 0, 0)
    aim()
    follow(0)
  }

  return {
    turn,
    zoom,
    step,
    follow,
    reset,
    forward,
    get yaw() {
      return yaw
    },
    get pitch() {
      return pitch
    },
  }
}

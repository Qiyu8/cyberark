import { hallTheme } from './hall-themes.js'

const plans = new WeakMap()
const clamp = (n) => Math.max(0, Math.min(1, n))
const tau = 2 * Math.PI

// Coordinates are local to the hall. Smooth the camera along the stair nosings.
export function terrace(id, z) {
  const start = id === 'art' ? 4 : -12
  return (id === 'art' ? 1.8 : -1.8) * (clamp((z - start) / 3) + clamp((z - start - 5) / 3))
}

// A broad rising turn with a shorter return ramp at the entrance. Flat islands
// in the slope support the original display footprints and their hit boxes.
export function spiral(x, z) {
  const dx = Math.sign(x) * (3 + 5 * Math.max(0, Math.round((Math.abs(x) - 3) / 5)))
  const dz = Math.sign(z) * (3 + 5 * Math.max(0, Math.round((Math.abs(z) - 3) / 5)))
  const t = !x || !z ? 1 : clamp((Math.max(Math.abs(x - dx), Math.abs(z - dz)) - 1.05) / 1.22)
  const mix = t * t * (3 - 2 * t)
  x = dx + (x - dx) * mix
  z = dz + (z - dz) * mix
  const turn = (Math.atan2(x, -z) + tau) % tau
  return (
    3.65 *
    clamp((Math.hypot(x, z) - 3.8) / 8) *
    Math.min(clamp((turn - 0.26) / 4.32), clamp((tau - turn - 0.26) / 1.37))
  )
}

export function floorPlan(c) {
  if (plans.has(c)) return plans.get(c)
  const id = c.group ? hallTheme(c).id : null
  const level = id === 'book' ? spiral : id === 'history' || id === 'art' ? (_, z) => terrace(id, z) : () => 0
  const columns = []
  if (id === 'art' || id === 'history') {
    const first = id === 'art' ? 7 : -9
    for (const dz of [first, first + 5])
      for (const dx of [-15.6, -10.5, -5.5, 5.5, 10.5, 15.6])
        columns.push({ x: c.x + dx, z: c.z + dz, y: level(dx, dz) })
  }
  const plan = { id, level, columns, at: (x, z) => level(x - c.x, z - c.z) }
  plans.set(c, plan)
  return plan
}
export function standHeight(e) {
  return e.court ? floorPlan(e.court).at(e.x, e.z) : 0
}

// Ascending stairs can intersect even a ray aimed above the horizon.
// Use the first crossing rather than projecting through the slope to a far floor.
export function floorHit(c, { origin, direction }) {
  const { at } = floorPlan(c)
  const gap = (t) => origin.y + t * direction.y - at(origin.x + t * direction.x, origin.z + t * direction.z)
  let previous = 0
  for (let t = 0.16; t <= 64; t += 0.16) {
    const x = origin.x + t * direction.x,
      z = origin.z + t * direction.z
    if (Math.abs(x - c.x) > 17.9 || Math.abs(z - c.z) > 17.9) {
      previous = t
      continue
    }
    if (gap(t) <= 0) {
      let high = t,
        low = previous
      for (let j = 0; j < 8; j++) {
        const mid = (high + low) / 2
        if (gap(mid) > 0) low = mid
        else high = mid
      }
      return { x: origin.x + high * direction.x, z: origin.z + high * direction.z }
    }
    previous = t
  }
  return null
}

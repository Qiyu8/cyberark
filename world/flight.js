export function airspace(region, x, z) {
  return (
    Math.hypot(x, z + 2) < 26 ||
    (!!region &&
      ((z >= 15 && z <= 44 && Math.abs(x) < 12) ||
        (z >= 38 && z <= region.end + 4 && Math.abs(x) <= region.width / 2 + 4)))
  )
}

// Choose once on release. Search outward from the projected position, then
// fall back to the last spot the explorer actually walked on.
export function landingPoint(p, allowed, origin) {
  if (allowed(p.x, p.z)) return { x: p.x, z: p.z }
  for (let r = 0.5; r <= 32; r += 0.5) {
    for (let i = 0; i < 64; i++) {
      const a = (i * Math.PI) / 32,
        x = p.x + r * Math.sin(a),
        z = p.z + r * Math.cos(a)
      if (allowed(x, z)) return { x, z }
    }
  }
  return origin
}

export function flightController() {
  let height = 0,
    origin,
    landing,
    bank = 0
  return {
    get height() {
      return height
    },
    get bank() {
      return bank
    },
    reset() {
      height = bank = 0
      origin = landing = null
    },
    step(p, move, dt, allowed) {
      if (move.fly) {
        if (!height) origin = { x: p.x, z: p.z }
        landing = null
        height = Math.min(38, height + dt * 13)
      } else if (height) {
        landing ??= landingPoint(p, allowed, origin)
        const dx = landing.x - p.x,
          dz = landing.z - p.z,
          d = Math.hypot(dx, dz)
        const f = d ? Math.min(1, (dt * 15) / d) : 1
        p.x += dx * f
        p.z += dz * f
        const floor = d > dt * 15 ? Math.min(height, 16) : 0
        height = Math.max(floor, height - dt * Math.min(15, 3 + height * 2))
      }
      bank += ((move.fly ? -move.x * 0.29 : 0) - bank) * (1 - Math.exp(-dt * 6))
    },
  }
}

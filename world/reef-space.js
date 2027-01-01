import * as T from '../vendor/three.module.min.js'

export const ruins = [
  [-12, -8],
  [16, -18],
  [23.5, -20],
]
export function reefFloor(x, z = 0) {
  const trench =
    -8.9 - 11.5 * T.MathUtils.smoothstep(x, 2, 20) + 0.42 * Math.sin(x * 0.8) + 0.22 * Math.sin(x * 1.76)
  const folds =
    Math.min(1, Math.abs(z) * 0.28) *
    (0.49 * Math.sin(x * 0.5 + z * 0.77) + 0.36 * Math.sin(z * 1.54 - x * 0.26))
  const rim = T.MathUtils.smoothstep(Math.abs(z + 3.6), 8.4, 19.5)
  const mound = (a, b, h) => h * Math.exp(-0.16 * (x - a) ** 2 - 0.25 * (z - b) ** 2)
  return Math.min(
    -1.5,
    trench +
      folds +
      rim * (5 + 1.7 * Math.cos(0.7 * x)) +
      mound(-4, -9, 4) +
      mound(8, 5, 4.6) +
      mound(17, -11, 5.1) +
      mound(26, 5, 3.6),
  )
}

export function blocked(x, y, z, r = 0.32) {
  if (Math.abs(z + 4) < 1 + r) {
    for (const [a, b] of ruins) {
      const dx = Math.abs(x - a)
      if (dx < 3.55 + r && y > b + 5.18 - r && y < b + 6.57 + (0.95 - 0.3 * dx) + r) return true
      if (y < b + 5.3 + r && Math.hypot(dx - 2.6, z + 4) < 0.75 + r) return true
    }
  }
  return Math.abs(x - 24) < 1 + r && Math.abs(z) < 0.55 + r && y < -18.47 + r
}

export function clearShot(a, b) {
  const count = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * 4)
  for (let i = 1; i <= count; i++) {
    const t = i / count,
      x = a.x + (b.x - a.x) * t,
      y = a.y + (b.y - a.y) * t,
      z = a.z + (b.z - a.z) * t
    if (y < reefFloor(x, z) + 0.12 || blocked(x, y, z, 0.06)) return false
  }
  return true
}

export function waypoint(p, x, y, z, yaw) {
  const dx = x - p.x,
    dz = z - p.z,
    dy = y - p.y
  const turn = Math.atan2(dz, dx) - yaw
  const side = Math.sin(turn)
  const ahead = Math.cos(turn)
  const vertical = dy / Math.max(0.01, Math.hypot(dx, dz))
  const direction =
    ahead < -0.33
      ? side >= 0
        ? '向右转身'
        : '向左转身'
      : Math.abs(side) > 0.32
        ? side > 0
          ? '右转'
          : '左转'
        : '前方'
  return {
    angle: Math.atan2(-vertical, side),
    text:
      direction +
      (dy > 1 ? '上浮' : dy < -1 ? '下潜' : '') +
      ' · ' +
      Math.ceil(Math.hypot(dx, dy, dz)) +
      ' m',
  }
}

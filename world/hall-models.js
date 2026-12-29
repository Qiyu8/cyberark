import { mainScale } from './hall-plan.js'
import * as T from '../vendor/three.module.min.js'
const cone = new T.ConeGeometry(0.5, 1, 12)
const farShapes = {
  block: new T.BoxGeometry(),
  column: new T.CylinderGeometry(0.44, 0.5, 1, 9),
  globe: new T.SphereGeometry(0.5, 8, 5),
  hip: new T.CylinderGeometry(0.18, 0.7071, 1, 4).rotateY(Math.PI / 4),
}
export function distantHall(c, accent, emit) {
  constructHall(
    c.hall,
    (geo, col, x, y, z, w, h, d, detail = false, ax = 0, az = 0) => {
      if (!detail)
        emit(
          geo,
          col,
          c.x - 5.5 + z * mainScale,
          y * mainScale,
          c.z - 10.5 - x * mainScale,
          w * mainScale,
          h * mainScale,
          d * mainScale,
          ax,
          az,
        )
    },
    farShapes,
    accent,
  )
}

const ivory = 0xfff3d9,
  gold = 0xe7aa3b,
  ink = 0x18334a,
  slate = 0x344758,
  red = 0xac3429,
  blue = 0x2069b1,
  green = 0x208679,
  glass = 0x488fa4,
  sand = 0xd59355,
  light = 0xffcf72
const sides = [-1, 1]
// Local +Z faces the avenue. The shared threshold ends at z=.96.
export function constructHall(id, put, { block, globe, column, hip }, accent) {
  const box = (...a) => put(block, ...a)
  const disk = (color, x, y, z, w, h, d = w, detail = false) => put(column, color, x, y, z, w, h, d, detail)
  const ball = (color, x, y, z, w, h = w, d = w, detail = false) =>
    put(globe, color, x, y, z, w, h, d, detail)
  const tip = (color, x, y, z, w, h) => put(cone, color, x, y, z, w, h, w)
  function pin(x, y, z, h = 0.5) {
    disk(gold, x, y + h / 2, z, 0.068, h)
    ball(gold, x, y + h * 0.7, z, 0.17)
  }
  function dome(x, y, z, r, color) {
    disk(ivory, x, y + r * 0.18, z, r * 1.6, r * 0.4)
    ball(color, x, y + r * 0.93, z, r * 2, r * 2.04)
    tip(color, x, y + r * 1.82, z, 1.55 * r, r * 0.93)
    pin(x, y + 2.25 * r, z, 0.44 * r)
  }
  function ringWindows(x, y, r, h, n = 12) {
    for (let j = 0; j < n; j++) {
      const t = (j * Math.PI * 2) / n
      disk(j % 4 === 0 ? light : ink, x + r * Math.sin(t), y, r * Math.cos(t), 0.15, h, 0.15, true)
    }
  }
  const base = [
    0xcf9b61,
    ivory,
    red,
    slate,
    red,
    0xe5d7bb,
    0xd8bd95,
    ivory,
    ivory,
    0xc8b299,
    ivory,
    0xcc9162,
    0xbc864f,
    glass,
    ivory,
    0xe8cf9d,
  ][id]
  const edge = [
    slate,
    0xa6b8ba,
    blue,
    0x745444,
    green,
    glass,
    0xa88862,
    slate,
    0xd5b074,
    ink,
    green,
    0xeebf80,
    0x83583d,
    0xcee6eb,
    blue,
    0xfaf1da,
  ][id]
  box(base, 0, 1.56, 0, 1.92, 3.12, 1.92)
  box(edge, 0, 0.14, 0, 2.24, 0.28, 2.24)
  box(edge, 0, 3.13, 0, 2.47, 0.18, 2.41)
  box(gold, 0, 3.035, 1.14, 2.46, 0.066, 0.16, true)
  for (const s of sides) {
    for (const t of sides) {
      const x = s * 1.04,
        z = t * 0.89
      if ([1, 4, 7, 15].includes(id)) disk(base, x, 1.58, z, 0.365, 2.91)
      else box(edge, x, 1.61, z, 0.22, 2.94, 0.27, true)
      if ([0, 6, 8, 11, 12, 15].includes(id)) {
        for (const y of [0.33, 0.53, 2.66]) box(base, x, y, z, 0.37, 0.11, 0.37, true)
      } else if ([2, 4, 10, 14].includes(id)) {
        for (const y of [0.39, 2.56]) disk(gold, x, y, z, 0.35, 0.15, 0.35, true)
      } else {
        box(gold, x, 1.59, z + t * 0.139, 0.064, 2.43, 0.046, true)
      }
      box(ivory, x, 2.87, z, 0.35, 0.19, 0.36, true)
    }
    for (let k = -1; k <= 1; k++) {
      const z = k * 0.56
      box(edge, s * 0.97, 1.68, z, 0.092, 1.69, 0.45, true)
      box(k === 0 ? light : ink, s * 1.03, 1.67, z, 0.05, 1.45, 0.32, true)
      box(base, s * 1.068, 1.67, z, 0.055, 1.56, 0.043, true)
      box(base, s * 1.068, 1.91, z, 0.055, 0.048, 0.34, true)
    }
    box(accent, s * 0.5, 1.73, -0.98, 0.65, 1.59, 0.09, true)
  }
  switch (id) {
    case 0: // Westminster
      box(base, 0, 4.24, 0, 1.92, 2.14, 1.92)
      for (let i = 0; i < 4; i++) {
        const x = [0, 1, 0, -1][i],
          z = [1, 0, -1, 0][i]
        const front = x === 0
        const face = (col, r, d) => ball(col, d * x, 4.25, d * z, front ? r : 0.09, r, front ? 0.09 : r, true)
        face(ink, 1.57, 0.98)
        face(gold, 1.46, 1.032)
        face(ivory, 1.34, 1.082)
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6,
            u = Math.sin(a) * 0.54
          ball(ink, 1.14 * x + z * u, 4.25 + Math.cos(a) * 0.54, z * 1.14 - x * u, 0.072, 0.086, 0.072, true)
        }
        box(ink, x * 1.15, 4.48, z * 1.15, 0.056, 0.5, 0.056, true)
        box(
          ink,
          x * 1.16 + 0.13 * z,
          4.16,
          z * 1.16 - 0.13 * x,
          front ? 0.39 : 0.066,
          0.08,
          front ? 0.066 : 0.39,
          true,
          front ? 0 : 0.53 * x,
          front ? -0.53 * z : 0,
        )
      }
      for (const s of sides)
        for (const t of sides) {
          box(gold, s * 0.94, 4.41, t * 0.94, 0.13, 2.32, 0.13, true)
          tip(slate, s * 0.94, 5.72, t * 0.94, 0.24, 0.6)
        }
      box(gold, 0, 5.35, 0, 2.22, 0.18, 2.22)
      put(hip, slate, 0, 5.96, 0, 2.13, 1.1, 2.13)
      box(base, 0, 6.64, 0, 0.72, 0.48, 0.72)
      tip(slate, 0, 7.19, 0, 0.94, 0.93)
      pin(0, 7.58, 0, 0.29)
      break
    case 1:
      box(ivory, 0, 3.77, 0, 2.08, 1.13, 2.08)
      dome(0, 4.29, 0, 1.13, ivory)
      for (const s of sides)
        for (const t of sides) {
          const x = s * 1.04,
            z = t * 1.04
          disk(ivory, x, 3.51, z, 0.31, 3.72)
          for (const y of [2.31, 3.63, 5.32]) disk(gold, x, y, z, 0.4, 0.09, 0.4, true)
          dome(x, 5.4, z, 0.21, ivory)
        }
      for (const x of [-0.61, 0, 0.61]) {
        box(ink, x, 3.63, 1.06, 0.36, 0.71, 0.04, true)
        ball(ink, x, 3.99, 1.06, 0.36, 0.41, 0.04, true)
      }
      break
    case 2:
      for (let j = 0; j < 3; j++) {
        const y = 3.22 + j * 1.17,
          w = 3.19 - j * 0.54
        disk(red, 0, y + 0.28, 0, w * 0.69, 0.68)
        ringWindows(0, y + 0.32, w * 0.327, 0.39, 16)
        disk(gold, 0, y + 0.58, 0, w, 0.106)
        tip(blue, 0, y + 1.12, 0, w, 1.06)
      }
      pin(0, 7.18, 0, 0.59)
      break
    case 3:
      for (const s of sides)
        for (const t of sides) {
          const x = s * 0.81,
            z = t * 0.81
          put(block, 0x754532, x, 4.24, z, 0.29, 2.42, 0.29, false, -t * 0.39, s * 0.39)
          for (let k = 0; k < 4; k++)
            box(
              gold,
              s * (0.95 - 0.18 * k),
              3.62 + k * 0.45,
              t * (0.95 - 0.18 * k),
              0.23,
              0.52,
              0.064,
              true,
              0,
              s * (k % 2 ? 0.67 : -0.67),
            )
        }
      for (const y of [3.34, 5.31, 6.97]) {
        const w = y < 4 ? 2.94 : y < 6 ? 1.41 : 0.69
        box(0x935733, 0, y, 0, w, 0.22, w)
        box(gold, 0, y + 0.13, 0, w, 0.05, w, true)
      }
      put(hip, 0x704636, 0, 6.21, 0, 1.04, 1.76, 1.04)
      pin(0, 7.08, 0, 0.75)
      break
    case 4:
      disk(red, 0, 4.55, 0, 1.45, 2.77)
      dome(0, 5.83, 0, 0.73, green)
      for (let j = 0; j < 4; j++) {
        const x = [1, 0, -1, 0][j],
          z = [0, 1, 0, -1][j],
          y = j % 2 ? 4.59 : 4.92
        disk(j % 2 ? red : ivory, x, 3.91, z, 0.84, 2.13)
        for (let i = 0; i < 4; i++) disk(i % 2 ? red : ivory, x, 3.42 + i * 0.32, z, 0.89, 0.135, 0.89, true)
        dome(x, y, z, 0.56, [blue, gold, red, green][j])
        disk(ivory, x, y + 0.55, z, 1.15, 0.102, 1.15, true)
      }
      break
    case 5:
      box(sand, 0, 3.32, 0, 3.11, 0.26, 2.75)
      for (let j = -1; j <= 1; j++) {
        const h = 3.42 - Math.abs(j) * 0.92
        for (const s of sides) {
          const x = j * 0.88
          put(globe, ivory, x, 3.49 + h * 0.34, s * 0.34, 1.04, h, 1.06, false, s * 0.56)
          put(globe, glass, x, 3.4 + h * 0.31, s * 0.53, 0.76, h * 0.81, 0.87, true, s * 0.56)
        }
      }
      break
    case 6:
      box(base, 0, 4.07, 0, 2.81, 1.72, 1.91)
      ball(ink, 0, 4.05, 1, 0.96, 0.96, 0.12, true)
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4
        ball(gold, 0.31 * Math.sin(a), 4.05 + 0.31 * Math.cos(a), 1.09, 0.16, 0.16, 0.06, true)
      }
      for (const s of sides) {
        box(base, s * 0.96, 5.51, 0, 1.04, 2.47, 1.98)
        for (const k of [-1, 1]) {
          box(ink, s * 0.96 + k * 0.2, 5.82, 1, 0.23, 1.14, 0.11, true)
          ball(ink, s * 0.96 + k * 0.2, 6.38, 1, 0.23, 0.32, 0.11, true)
          box(ivory, s * 0.96 + k * 0.48, 5.14, 1, 0.13, 3.61, 0.17, true)
        }
        for (const y of [4.8, 6.75]) box(ivory, s * 0.96, y, 0, 1.21, 0.18, 2.22)
      }
      tip(slate, 0, 5.98, -0.65, 0.72, 2.38)
      break
    case 7:
      box(ivory, 0, 4.25, 0, 1.72, 2.18, 1.99)
      put(hip, slate, 0, 5.91, 0, 2, 1.39, 2.26)
      for (const s of sides) {
        const y = s > 0 ? 5.96 : 4.65,
          x = s * 1.01
        disk(ivory, x, (3.18 + y) / 2, 0.51, 0.95, y - 3.18)
        disk(gold, x, y, 0.51, 1.04, 0.17)
        tip(slate, x, y + 0.79, 0.51, 1.18, 1.61)
        pin(x, y + 1.57, 0.51, 0.27)
        for (let k = 0; k < 2; k++) box(ink, x, 3.69 + k * 0.68, 0.979, 0.17, 0.39, 0.075, true)
      }
      break
    case 8:
    case 11: {
      const tower = id === 8
      for (let j = 0; j < (tower ? 6 : 3); j++) {
        const x = tower ? j * 0.113 : 0,
          y = 3.25 + j * (tower ? 0.65 : 0.94),
          w = tower ? (j === 5 ? 1.46 : 2.27) : 3.32,
          h = tower ? 0.65 : 0.94
        disk(tower ? ivory : sand, x, y + h / 2, 0, w, h)
        disk(base, x, y, 0, w + 0.22, 0.14)
        for (let k = 0; k < 16; k++) {
          const t = (k * Math.PI) / 8,
            u = x + Math.sin(t) * w * 0.48,
            v = Math.cos(t) * w * 0.48
          disk(ink, u, y + h * 0.43, v, w * 0.125, h * 0.58, w * 0.125, true)
          ball(ink, u, y + h * 0.68, v, w * 0.125, h * 0.32, w * 0.125, true)
        }
      }
      disk(base, tower ? 0.565 : 0, tower ? 7.15 : 6.08, 0, tower ? 1.64 : 3.55, 0.16)
      break
    }
    case 9:
      for (const [y, w, h] of [
        [3.51, 2.4, 0.74],
        [4.15, 1.98, 0.61],
        [5.32, 1.57, 1.77],
        [6.4, 1.17, 0.44],
        [6.83, 0.71, 0.49],
      ]) {
        box(base, 0, y, 0, w, h, w)
        for (let k = -2; k <= 2; k++)
          for (const s of sides) {
            box(ink, w * k * 0.18, y, w * s * 0.5, 0.09, h * 0.88, 0.04, true)
            box(ink, w * s * 0.5, y, w * k * 0.18, 0.04, h * 0.88, 0.09, true)
          }
      }
      disk(slate, 0, 7.23, 0, 0.36, 0.42)
      pin(0, 7.4, 0, 0.48)
      break
    case 10:
      for (let j = 0; j < 4; j++) {
        const w = 3.22 - j * 0.44,
          y = 3.23 + j * 0.88
        box(ivory, 0, y + 0.26, 0, w * 0.78, 0.59, w * 0.78)
        for (let k = -2; k <= 2; k++) box(ink, k * w * 0.12, y + 0.25, w * 0.396, 0.12, 0.24, 0.067, true)
        put(hip, green, 0, y + 0.81, 0, w, 0.67, w)
        for (let s of sides)
          for (let t of sides)
            box(gold, w * 0.465 * s, y + 0.57, t * w * 0.45, 0.39, 0.08, 0.12, true, 0, s * 0.41)
      }
      box(gold, 0, 7, 0, 1.09, 0.14, 0.4)
      break
    case 12:
      for (let i = 0; i < 8; i++) {
        const w = 3.49 - 0.29 * i
        box(sand, 0, 3.4 + i * 0.322, 0, w, 0.34, w)
        box(0x995733, 0, 3.55 + i * 0.322, 0, w + 0.057, 0.061, w + 0.057, true)
      }
      box(base, 0, 6.24, 0, 1.58, 0.98, 1.47)
      box(ink, 0, 6.22, 0.74, 0.62, 0.84, 0.09, true)
      box(edge, 0, 6.8, 0, 1.85, 0.18, 1.75)
      box(ivory, 0, 4.54, 1.27, 0.53, 2.96, 0.1, true, -0.42)
      break
    case 13:
      for (const s of sides) {
        const x = 0.81 * s
        for (let j = 0; j < 4; j++) {
          const w = 1.32 - j * 0.22,
            y = 3.64 + j * 0.85
          disk(glass, x, y, 0, w, 0.92)
          for (let k = -1; k <= 1; k++) disk(0xc3e3ed, x, y + k * 0.26, 0, w + 0.06, 0.072, w + 0.06, true)
        }
        tip(ink, x, 6.91, 0, 0.61, 0.86)
        pin(x, 7.28, 0, 0.58)
      }
      box(ink, 0, 4.83, 0, 1.2, 0.26, 0.44)
      break
    case 14:
      box(ivory, 0, 3.73, 0, 2.44, 1.05, 2.21)
      disk(ivory, 0, 4.66, 0, 1.99, 0.92)
      ringWindows(0, 4.65, 0.94, 0.52)
      ball(blue, 0, 5.13, 0, 2.19, 2.03, 2.19)
      box(gold, 0, 6.43, 0, 0.095, 0.74, 0.1)
      box(gold, 0, 6.56, 0, 0.43, 0.087, 0.1)
      for (const s of sides) {
        box(blue, s * 0.74, 3.61, 1.12, 0.43, 0.62, 0.07, true)
        ball(blue, s * 0.74, 3.92, 1.12, 0.43, 0.45, 0.07, true)
      }
      break
    case 15:
      box(sand, 0, 4.15, 0, 2.19, 1.92, 1.88)
      for (const s of sides)
        for (let k = -2; k <= 2; k++) {
          disk(ivory, k * 0.65, 4.26, s * 1.12, 0.32, 2.15)
          box(ivory, k * 0.65, 5.25, s * 1.12, 0.46, 0.17, 0.47, true)
        }
      box(ivory, 0, 5.47, 0, 3.33, 0.33, 2.79)
      for (const s of sides) box(red, s * 0.82, 5.97, 0, 1.87, 0.17, 2.89, false, 0, -s * 0.39)
      for (let j = 0; j < 6; j++) box(base, 0, 5.66 + j * 0.1, 0, 2.87 - j * 0.48, 0.11, 2.62)
      break
  }
}

import * as T from '../../vendor/three.module.min.js'
const gold = '#f9af37',
  ivory = '#fff2ce',
  teal = '#135859',
  red = '#c8442a',
  blue = '#265888',
  ink = '#18374a',
  mint = '#62b491',
  wood = '#995032'
export function illustrate({ root, group, cut, mesh, plaque, paint }, id, c, side) {
  const [sky, hill, land] = [
    ['#f4ac60', '#bf6442', '#734035'],
    ['#ffc74c', '#80bea4', '#387773'],
    ['#a5dbe6', '#409db3', '#225978'],
    ['#edaf67', '#cc7554', '#753e34'],
    ['#9accdf', '#557e77', '#34635b'],
    ['#f8bf82', '#d97e63', '#7d4c54'],
    ['#82c7da', '#629ba6', '#275d6b'],
    ['#ffb75f', '#77a480', '#33625d'],
    ['#84c9cf', '#44849a', '#21495d'],
    ['#ffc85f', '#be7446', '#79452e'],
    ['#efac94', '#b76857', '#723a38'],
    ['#fa9961', '#a65554', '#463354'],
    ['#21315b', '#34708b', '#173752'],
    ['#e2a1a0', '#9d6477', '#543452'],
    ['#ffd073', '#67bccc', '#2d8097'],
  ][id]
  const night = id === 12
  cut(root, 0, 0, -0.55, 6.72, 3.24, (l, w, h) => {
    l(
      sky,
      (g) => g.ellipse(w / 2, h - 16, w / 2 - 18, h - 35, 0, Math.PI, Math.PI * 2),
      (g) => {
        g.fillStyle = night ? '#cfffea' : '#fff2bd'
        g.beginPath()
        g.arc(id % 2 ? 626 : 178, 173, 69, 0, 7)
        g.fill()
        if (night) {
          for (let j = 0; j < 80; j++) {
            g.fillRect((j * 71) % 790, (j * j * 31) % 301, 3, 3)
          }
          for (let j = 0; j < 270; j++) {
            g.fillStyle = 'rgba(73,255,187,' + (0.4 + 0.31 * Math.sin(j / 14)) + ')'
            g.fillRect(86 + j * 2, 110 + 53 * Math.cos(j / 39), 2, 90 + 24 * Math.sin(j / 20))
          }
        } else
          for (let j = 0; j < 6; j++) {
            g.fillStyle = '#fffbdf90'
            g.beginPath()
            g.roundRect(j * 115, 122 + j * 23, 96, 9, 5)
            g.fill()
          }
      },
    )
  })
  cut(
    root,
    0,
    0.02,
    3.86,
    7.12,
    5.79,
    (l, w, h) =>
      l(
        land,
        (g) => g.ellipse(w / 2, h / 2, w / 2 - 16, h / 2 - 20, 0, 0, 7),
        (g) => {
          g.strokeStyle = hill
          g.lineWidth = 4
          for (let i = 0; i < 48; i++) {
            g.beginPath()
            g.moveTo(427, 350)
            g.lineTo(427 + 412 * Math.cos((i * Math.PI) / 24), 350 + 318 * Math.sin((i * Math.PI) / 24))
            g.stroke()
          }
          g.beginPath()
          g.ellipse(427, 350, 389, 295, 0, 0, 7)
          g.stroke()
        },
      ),
    -Math.PI / 2,
  )
  cut(root, 0, 0.04, 0.44, 7.08, 2.29, (l, w, h) => {
    l(hill, (g) => {
      g.moveTo(18, h - 14)
      for (let j = 0; j < 7; j++) {
        const x = 18 + j * 114,
          y = 63 + Math.sin(j * 7 + id) * 38
        if ([2, 10, 14].includes(id)) g.quadraticCurveTo(x + 57, y + 30, x + 114, 172)
        else if ([3, 6, 8, 9, 11].includes(id)) {
          g.lineTo(x, y)
          g.lineTo(x + 92, y)
          g.lineTo(x + 92, 167)
          g.lineTo(x + 114, 167)
        } else if ([1, 5, 13].includes(id)) {
          g.lineTo(x, 171)
          g.bezierCurveTo(x, y, x + 114, y, x + 114, 171)
        } else {
          g.lineTo(x + 57, y)
          g.lineTo(x + 114, 162)
        }
      }
      g.lineTo(w - 14, h - 14)
      g.closePath()
    })
    l(land, (g) => {
      g.moveTo(20, h - 18)
      g.quadraticCurveTo(120, 62, 451, 182)
      g.quadraticCurveTo(668, 88, 830, h - 18)
      g.closePath()
    })
  })
  plaque(
    root,
    0,
    3.52,
    -0.19,
    Math.max(2.8, (side ? c.reveal : c.sign).length * 0.44 + 0.52),
    side ? c.reveal : c.sign,
    side ? red : ink,
  )
  const g = group(root, 0, 1.79, 1.85)
  g.rotation.x = -0.86
  function box(x, y, w, h, color, z = 0, d = 0.22) {
    return mesh(g, new T.BoxGeometry(w, h, d), color, x, y, z)
  }
  function disk(x, y, r, col, z = 0.15, d = 0.16) {
    const m = mesh(g, new T.CylinderGeometry(r, r, d, 64), col, x, y, z)
    m.rotation.x = Math.PI / 2
    return m
  }
  function ring(x, y, r, t, col, z = 0.35) {
    return mesh(g, new T.TorusGeometry(r, t, 10, 64), col, x, y, z)
  }
  function poly(points, col, z = 0, depth = 0.16) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    return mesh(
      g,
      new T.ExtrudeGeometry(shape, { depth, bevelThickness: 0.018, bevelSize: 0.02, bevelSegments: 2 }),
      col,
      0,
      0,
      z,
    )
  }
  function text(x, y, str, w, h, col = ivory, z = 0.6) {
    const tex = paint(512, 160, (ctx) => {
      ctx.fillStyle = col
      ctx.font = 'bold 128px Microsoft YaHei'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(str, 256, 80, 488)
    })
    return mesh(g, new T.PlaneGeometry(w, h), tex, x, y, z)
  }
  function vessel(x, y, profile, col, z = 0.13) {
    return mesh(
      g,
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        48,
      ),
      col,
      x,
      y,
      z,
    )
  }
  function stripe(x, y, w, h, col, angle, z = 0.37) {
    const m = box(x, y, w, h, col, z, 0.07)
    m.rotation.z = angle
    return m
  }
  switch (id) {
    case 1:
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * 1.89,
          col = ['#1763c1', '#138443', '#c72b21'][k]
        box(x, 0, 1.74, 2.16, side && k === 1 ? gold : wood)
        box(x, 0.04, 1.61, 2.02, ivory, 0.15)
        text(x, 0, ['红', '蓝', '绿'][k], 4.35, 1.35, col)
        disk(x, 1.33, 0.27, col)
        ring(x, 1.33, 0.28, 0.05, ivory)
      }
      break
    case 2:
      box(0.07, 0.12, 0.115, 3.48, wood)
      poly(
        [
          [-0.1, 1.78],
          [-2.03, -0.35],
          [-0.1, -0.35],
        ],
        ivory,
      )
      poly(
        [
          [0.22, 1.49],
          [1.74, -0.35],
          [0.22, -0.35],
        ],
        red,
      )
      poly(
        [
          [-2.65, -0.51],
          [2.61, -0.51],
          [1.67, -1.39],
          [-1.42, -1.39],
        ],
        wood,
        0.1,
      )
      box(0, -0.6, 5.18, 0.14, gold, 0.34)
      for (const x of [-1.2, -0.42, 0.36, 1.14]) {
        disk(x, -0.97, 0.15, ink, 0.41)
        ring(x, -0.97, 0.17, 0.04, gold, 0.51)
      }
      for (let k = 0; k < 7; k++)
        stripe(k * 0.86 - 2.54, -1.54 + 0.05 * Math.sin(k), 0.68, 0.1, ivory, 0.12, 0.59)
      break
    case 3:
      box(0, -0.22, 2.96, 2.36, wood)
      disk(0, 0.36, 1.48, wood, 0, 0.3)
      box(0, -1.43, 3.65, 0.35, wood)
      box(0, -1.23, 3.26, 0.12, gold, 0.21)
      disk(0, 0.32, 1.18, ivory, 0.24)
      ring(0, 0.32, 1.18, 0.09, gold, 0.34)
      for (let k = 0; k < 12; k++) {
        let a = (k * Math.PI) / 6
        stripe(Math.sin(a), 0.32 + Math.cos(a), 0.055, 0.17, ink, -a)
      }
      stripe(-0.25, 0.52, 0.69, 0.087, ink, -0.68, 0.5)
      stripe(0.34, 0.62, 0.97, 0.068, ink, 0.72, 0.55)
      disk(0, 0.32, 0.11, red, 0.67)
      break
    case 4:
      if (side) {
        for (let j = 0; j < 2; j++) {
          const x = j === 0 ? -1.48 : 1.48
          box(x, 0, 2.81, 3.08, ink)
          text(x, 1.02, j ? '海边' : '山路', 1.88, 0.54, gold)
          text(x, 0.31, '事故数', 2, 0.45)
          stripe(x, -0.14, 2.34, 0.04, ivory, 0)
          text(x, -0.68, '通行车次', 2.13, 0.48)
        }
        break
      }
      poly(
        [
          [-3, -1.68],
          [-0.28, 1.52],
          [1.44, 1.52],
          [1, -1.68],
        ],
        ink,
      )
      for (let k = 0; k < 4; k++) stripe(-0.79 + 0.41 * k, -1.32 + 0.78 * k, 0.105, 0.42, ivory, -0.48)
      poly(
        [
          [1.01, -0.42],
          [2.8, -0.42],
          [1.91, 1.2],
        ],
        red,
        0.24,
      )
      poly(
        [
          [1.26, -0.27],
          [2.55, -0.27],
          [1.91, 0.93],
        ],
        ivory,
        0.46,
      )
      text(1.91, 0.18, '!', 1.8, 0.83, red, 0.75)
      box(1.91, -0.85, 0.16, 1.52, wood)
      break
    case 5:
      if (!side) {
        box(-0.41, 0.08, 3.63, 3.1, wood)
        box(-0.41, 0.08, 3.34, 2.82, ivory, 0.15)
        disk(-0.41, 0.53, 0.61, teal, 0.32)
        disk(-0.41, -0.77, 0.82, teal, 0.32)
        text(-0.41, -0.76, '？', 2.3, 0.81)
      } else {
        disk(-0.29, 0, 1.8, blue)
        ring(-0.29, 0, 1.77, 0.055, ivory)
        text(-0.33, 0.99, '教师', 2.05, 0.55, ivory, 0.39)
        disk(-0.26, -0.46, 0.94, red, 0.38)
        ring(-0.26, -0.46, 0.94, 0.048, gold, 0.53)
        text(-0.26, -0.46, '兼画家', 1.61, 0.46)
      }
      stripe(2.26, -0.1, 0.22, 2.83, gold, -0.29)
      poly(
        [
          [2.58, 1.33],
          [2.97, 1.21],
          [2.95, 1.88],
        ],
        teal,
        0.26,
      )
      break
    case 6:
      if (side) {
        box(0, 0, 3.55, 3.25, wood)
        box(0, 0, 3.27, 2.96, ivory, 0.15)
        box(0, 1.42, 1.59, 0.39, gold, 0.31)
        for (let i = 0; i < 3; i++) {
          const y = 0.82 - 0.91 * i
          text(-0.71, y, ['球队', '胜算', '理由'][i], 1.29, 0.4, teal)
          stripe(0.71, y - 0.16, 1.09, 0.04, wood, 0)
        }
        break
      }
      for (const x of [-1, 1]) ring(x, 0.79, 0.68, 0.12, gold, -0.06)
      vessel(
        0,
        0,
        [
          [0, -1.28],
          [0.85, -1.28],
          [0.85, -1.12],
          [0.2, -0.87],
          [0.19, -0.41],
          [0.85, 0.02],
          [1.2, 1.39],
          [1.27, 1.54],
          [0, 1.54],
        ],
        gold,
      )
      box(0, -1.42, 2.21, 0.36, wood)
      text(0, 0.65, '★', 2.43, 0.84, red, 1.34)
      break
    case 7:
      for (let i = 0; i < 6; i++)
        disk(-0.39, 0, 1.83 - i * 0.285, [red, ivory, blue, ivory, red, gold][i], i * 0.085, 0.085)
      for (let j = 0; j < (side ? 6 : 0); j++)
        disk(-0.39 + 0.52 * Math.cos(j), 0.52 * Math.sin(j), 0.071, ink, 0.56)
      stripe(1.32, 0.51, 0.1, 2.7, wood, -0.98, 0.82)
      poly(
        [
          [2.12, 1.03],
          [2.37, 1.64],
          [3, 1.82],
          [2.61, 1.19],
        ],
        red,
        0.86,
      )
      break
    case 8:
      if (side) {
        for (let j = 0; j < 10; j++) {
          const x = ((j % 5) - 2) * 1.12,
            y = j < 5 ? 0.92 : -0.94
          box(x, y, 1, 1.48, j < 8 ? red : teal)
          box(x, y - 0.21, 0.91, 1.01, ivory, 0.17)
          text(x, y - 0.16, j < 8 ? '≥7' : '<7', 1.15, 0.39, ink)
          text(x, y + 0.51, '周', 0.96, 0.31)
        }
        break
      }
      box(0, -1.46, 5.27, 0.32, ivory)
      box(0, -1.21, 4.93, 0.22, wood)
      box(0, -0.17, 4.38, 1.98, teal, -0.37)
      for (const x of [-1.97, -0.99, 0, 0.99, 1.97]) {
        vessel(
          x,
          0,
          [
            [0, -1.13],
            [0.32, -1.13],
            [0.32, -0.96],
            [0.21, -0.86],
            [0.18, 0.53],
            [0.32, 0.65],
            [0.32, 0.81],
            [0, 0.81],
          ],
          ivory,
        )
      }
      poly(
        [
          [-2.58, 0.84],
          [2.58, 0.84],
          [0, 1.87],
        ],
        red,
        0.19,
      )
      stripe(0, 0.93, 5.1, 0.12, gold, 0, 0.45)
      disk(0, 1.32, 0.24, gold, 0.48)
      break
    case 9:
      if (side) {
        disk(0, 0, 1.62, gold, 0, 0.35)
        ring(0, 0, 1.42, 0.05, ivory)
        text(0, 0.28, '6 − 5', 2.69, 0.53, wood)
        stripe(0, -0.1, 1.83, 0.04, wood, 0)
        text(0, -0.61, '2', 2.02, 0.61, wood)
        break
      }
      for (const x of [-1.36, 1.36]) {
        disk(x, 0, 1.29, x < 0 ? gold : '#c97d50', 0, 0.34)
        ring(x, 0, 1.09, 0.054, ivory)
        for (let k = 0; k < 24; k++)
          disk(
            x + 0.94 * Math.sin((k * Math.PI) / 12),
            0.94 * Math.cos((k * Math.PI) / 12),
            0.035,
            wood,
            0.23,
          )
        text(x, 0, x < 0 ? '＋6' : '−5', 2.39, 0.81, wood)
      }
      break
    case 10:
      for (const x of [-1.53, 1.27]) {
        disk(x, -0.42, 1.17, teal, -0.41)
        ring(x + 0.77, 0.06, 0.43, 0.11, ivory, 0)
        vessel(
          x,
          0,
          [
            [0, -0.86],
            [0.48, -0.86],
            [0.8, -0.45],
            [0.85, 0.89],
            [0.75, 0.89],
            [0.69, 0.16],
            [0, 0.16],
          ],
          ivory,
        )
        stripe(x, -0.06, 1.6, 0.19, blue, 0, 1)
        text(x, -1.29, side ? '90' : x < 0 ? '甲' : '乙', 1.68, 0.52, ivory)
      }
      break
    case 11:
      box(0, 0.14, 5.27, 2.94, ink)
      box(0, 0.14, 4.36, 2.49, '#f09257', 0.18)
      disk(0.6, 0.27, 0.83, '#ffdf79', 0.34)
      box(0, -0.71, 4.32, 0.78, '#79475a', 0.51)
      for (let j = 0; j < 5; j++) stripe(0.6, -0.41 - 0.13 * j, 1.15 - 0.19 * j, 0.047, gold, 0, 0.68)
      for (const x of [-2.41, 2.41])
        for (let i = 0; i < 7; i++) box(x, -1.02 + 0.39 * i, 0.23, 0.21, ivory, 0.18)
      for (let i = 0; i < 6; i++) {
        box(-2 + 0.8 * i, -1.36, 0.71, 0.65, red, 0.71)
        disk(-2 + 0.8 * i, -1.1, 0.35, red, 0.71)
      }
      break
    case 12:
      box(0, -0.27, 5.78, 1.65, red)
      box(0, 0.59, 5.91, 0.18, ink)
      for (let i = 0; i < 6; i++) box(-2.33 + i * 0.93, -0.02, 0.74, 0.73, ivory, 0.22)
      for (let x of [-2, -1.29, 1.29, 2]) {
        disk(x, -1.15, 0.36, ink)
        disk(x, -1.15, 0.17, gold, 0.36)
      }
      stripe(0, -0.68, 5.83, 0.145, gold, 0)
      box(0, -1.59, 6.1, 0.14, wood)
      break
    case 13:
      if (side) {
        for (let j = 0; j < 2; j++) {
          const y = j ? 0.75 : -0.75
          text(-2.12, y, j ? '小禾' : '小川', 1.65, 0.52, ivory)
          for (let k = 0; k < (j ? 1 : 3); k++) {
            const x = -0.51 + 1.33 * k
            disk(x, y, 0.64, gold)
            text(x, y, '10', 1.49, 0.48, ink)
          }
        }
        break
      }
      for (const x of [-0.98, 0.98]) box(x, 0, 0.14, 3.21, wood)
      for (const y of [-1.58, 1.58]) box(0, y, 2.61, 0.27, wood)
      for (let j of [-1, 1]) {
        poly(
          [
            [-0.84, 1.41 * j],
            [0.84, 1.41 * j],
            [0.02, 0],
          ],
          ivory,
        )
        poly(
          [
            [-0.69, 1.29 * j],
            [0.69, 1.29 * j],
            [0, j * (j === 1 ? 0.15 : 0.67)],
          ],
          gold,
          0.24,
        )
      }
      stripe(0, -0.38, 0.055, 0.91, gold, 0, 0.46)
      for (let j = 0; j < 6; j++) stripe(1.54, -1.25 + 0.5 * j, 0.34, 0.05, ivory, 0)
      break
    case 14:
      box(0.73, -0.47, 2.5, 1.78, ivory)
      box(0.66, -0.74, 0.75, 1.23, teal, 0.22)
      box(1.48, -0.36, 0.53, 0.51, blue, 0.2)
      poly(
        [
          [-0.97, 0.37],
          [2.44, 0.37],
          [0.73, 1.53],
        ],
        red,
        0.31,
      )
      stripe(-1.78, -0.33, 0.22, 2.7, wood, -0.25)
      for (let k = 0; k < 7; k++) {
        const a = k * 0.78 - 0.76,
          x = -1.46,
          y = 0.96
        poly(
          [
            [x, y],
            [x + Math.cos(a + 0.29) * 0.8, y + Math.sin(a + 0.29) * 0.8],
            [x + 1.29 * Math.cos(a), y + 0.94 * Math.sin(a)],
          ],
          k % 2 ? mint : teal,
          0.19 + k * 0.04,
        )
      }
      for (let k = 0; k < 4; k++) stripe(k * 1.49 - 2.32, -1.62, 0.97, 0.08, ivory, 0.06)
      break
  }
}

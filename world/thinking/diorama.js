import * as T from '../../vendor/three.module.min.js'
const cream = '#fff1c7',
  gold = '#eea43b',
  orange = '#d55727',
  red = '#a63032',
  pink = '#fc9c9e',
  sage = '#639c74',
  jade = '#176859',
  blue = '#31688c',
  navy = '#183444',
  wood = '#85442e',
  brown = '#522e2a',
  silver = '#c6dad4',
  plum = '#754468'
const worlds = {
  garden: ['#f3b4a0', '#bc7275', '#557764'],
  ocean: ['#81cdda', '#287990', '#17425e'],
  dusk: ['#ffbb6c', '#bc5c49', '#5d3e50'],
  mist: ['#acdbca', '#528d86', '#234956'],
  night: ['#192e5b', '#505586', '#172a43'],
  room: ['#f3c27c', '#bc7954', '#674036'],
  field: ['#94c5cd', '#91ab65', '#376c56'],
}
const themes =
  'garden night mist field dusk room dusk ocean garden mist room garden night night ocean dusk night room mist dusk mist garden garden mist mist night field room ocean ocean dusk field field room mist field night field room garden field dusk'.split(
    ' ',
  )
const pi = Math.PI
export function diorama({ root, group, cut, mesh }, number, c, page) {
  const id = number - 1,
    theme = themes[id],
    night = theme === 'night',
    sea = theme === 'ocean' || [7, 16, 18, 19, 24, 25].includes(id)
  const [sky, haze, ground] = worlds[theme]
  const shift = [0, -1, 1, 0][page]
  const backdrop = group(root)
  backdrop.rotation.y = shift * 0.072
  cut(backdrop, 0, 0, -0.2, 6.73, 4.14, (l, w, h) => {
    l(
      sky,
      (g) => g.ellipse(w / 2, h - 18, w / 2 - 21, h - 38, 0, pi, 2 * pi),
      (g) => {
        const wash = g.createLinearGradient(0, 0, 0, h)
        wash.addColorStop(0, sky)
        wash.addColorStop(1, night ? '#886a86' : '#ffe1a4')
        g.fillStyle = wash
        g.fillRect(0, 0, w, h)
        g.fillStyle = night ? '#fff4ca' : '#fff1b8'
        g.beginPath()
        g.arc((id % 2 ? 580 : 225) + shift * 42, 181, night ? 63 : 81, 0, 7)
        g.fill()
        if (night)
          for (let i = 0; i < 107; i++) {
            g.beginPath()
            g.arc((i * 191) % w, (i * i * 17) % h, (i % 3) + 1, 0, 7)
            g.fill()
          }
        else
          for (let j = 0; j < 9; j++) {
            g.fillStyle = '#ffffed85'
            g.beginPath()
            g.roundRect(((j * 257 + id * 63) % w) - 80, 108 + j * 32, 118 + (j % 3) * 28, 9, 5)
            g.fill()
          }
      },
    )
  })
  cut(backdrop, 0, 0.01, 0.94, 7, 2.96, (l, w, h) => {
    l(
      haze,
      (g) => {
        g.moveTo(15, h - 15)
        for (let i = 0; i < 9; i++) {
          const x = i * 90 + 15,
            y = 99 + 60 * Math.cos(i * 2.1 + id)
          if (theme === 'room' || id === 16 || id === 30) {
            g.lineTo(x, y)
            g.lineTo(x + 70, y)
            g.lineTo(x + 70, 212)
          } else if (theme === 'mist' || theme === 'dusk') {
            g.lineTo(x + 45, y)
            g.lineTo(x + 90, 193)
          } else g.quadraticCurveTo(x + 45, y - 47, x + 90, 172)
        }
        g.lineTo(w - 15, h - 15)
        g.closePath()
      },
      (g) => {
        if (theme === 'room' || id === 16 || id === 30) {
          g.fillStyle = '#ffe09a'
          for (let k = 0; k < 18; k++)
            for (let j = 0; j < 5; j++) if ((k + j) % 3) g.fillRect(31 + k * 45, 117 + j * 31, 12, 17)
        }
      },
    )
    l(ground, (g) => {
      g.moveTo(17, h - 13)
      g.bezierCurveTo(36, 102, 236, 170, 400, 239)
      g.bezierCurveTo(606, 124, 780, 116, 823, h - 13)
      g.closePath()
    })
  })
  cut(
    root,
    0,
    0.01,
    3.77,
    7.15,
    5.18,
    (l, w, h) =>
      l(
        ground,
        (g) => g.ellipse(w / 2, h / 2, w / 2 - 18, h / 2 - 18, 0, 0, 2 * pi),
        (g) => {
          g.strokeStyle = '#ffebbe91'
          g.lineWidth = 3
          g.beginPath()
          g.ellipse(w / 2, h / 2, w / 2 - 35, h / 2 - 35, 0, 0, 2 * pi)
          g.stroke()
          for (let k = 0; k < 62; k++) {
            g.fillStyle = sea ? '#90d9e389' : '#ffebbe44'
            g.beginPath()
            g.ellipse((k * 97) % w, (k * k * 13) % h, sea ? 29 : 9, 3, sea ? 0 : k * 0.52, 0, 7)
            g.fill()
          }
        },
      ),
    -pi / 2,
  )
  const g = group(root, shift * 0.16, 1.95, 1.58)
  g.rotation.x = -0.84
  g.rotation.y = shift * 0.17
  g.scale.setScalar(page === 3 ? 0.92 : 1)
  function obj(geo, col, x, y, z) {
    return mesh(g, geo, col, x, y, z)
  }
  function bar(x, y, w, h, col, z = 0, angle = 0, d = 0.14) {
    const m = obj(new T.BoxGeometry(w, h, d), col, x, y, z)
    m.rotation.z = angle
    return m
  }
  function line(x, y, u, v, width, col, z = 0.24) {
    return bar(
      (x + u) / 2,
      (y + v) / 2,
      Math.hypot(x - u, y - v),
      width,
      col,
      z,
      Math.atan2(v - y, u - x),
      width,
    )
  }
  function oval(x, y, w, h, col, z = 0.2, angle = 0, depth = 0.12) {
    const m = obj(new T.SphereGeometry(1, 24, 14), col, x, y, z)
    m.scale.set(w, h, depth)
    m.rotation.z = angle
    return m
  }
  function rim(x, y, r, t, col, z = 0.31) {
    return obj(new T.TorusGeometry(r, t, 9, 64), col, x, y, z)
  }
  function shape(col, z, ...pts) {
    const path = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)))
    return obj(
      new T.ExtrudeGeometry(path, { depth: 0.09, bevelSize: 0.023, bevelThickness: 0.023, bevelSegments: 2 }),
      col,
      0,
      0,
      z,
    )
  }
  function pot(x, y, p, col, z = 0.28) {
    return obj(
      new T.LatheGeometry(
        p.map((a) => new T.Vector2(...a)),
        48,
      ),
      col,
      x,
      y,
      z,
    )
  }
  function flower(x, y, r, col, z = 0.53) {
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * pi) / 5
      oval(x + r * 0.58 * Math.cos(a), y + r * 0.58 * Math.sin(a), r * 0.5, r * 0.4, col, z, a, 0.085)
    }
    oval(x, y, r * 0.32, r * 0.32, gold, z + 0.12)
  }
  function branch(x, y, s) {
    line(x, y, x + 1.62 * s, y + 0.86, 0.12, brown)
    line(x + 1.16 * s, y + 0.62, x + 1.78 * s, y + 1.46, 0.08, brown)
    line(x + 1.6 * s, y + 0.86, x + 2.45 * s, y + 0.77, 0.07, brown)
    for (let j = 0; j < 7; j++)
      flower(
        x + s * (0.4 + j * 0.33),
        y + [0.25, 0.54, 0.39, 0.98, 0.87, 1.35, 0.72][j],
        0.22 + (j % 2) * 0.08,
        j % 2 ? cream : pink,
      )
  }
  function petals() {
    for (let j = 0; j < 13; j++)
      oval(
        Math.sin(j * 4.5) * 2.54,
        1.65 - ((j * 0.74 + page * 0.63) % 3.78),
        0.14,
        0.067,
        j % 2 ? pink : cream,
        1.07,
        j + page,
      )
  }
  function pine(x, y, r) {
    bar(x, y + 0.47 * r, 0.1 * r, r, brown)
    for (let k = 0; k < 3; k++)
      shape(
        k % 2 ? jade : sage,
        0.09 + k * 0.04,
        [x - 0.55 * r + k * 0.08 * r, y + (0.37 + k * 0.4) * r],
        [x, y + (1.46 + k * 0.38) * r],
        [x + 0.55 * r - k * 0.08 * r, y + (0.37 + k * 0.4) * r],
      )
  }
  function sail(x, y, s) {
    line(x, y, x, y + 2.38 * s, 0.09, wood)
    shape(cream, 0.12, [x - 0.13, y + 2.18 * s], [x - 1.39 * s, y + 0.22 * s], [x - 0.13, y + 0.22 * s])
    shape(orange, 0.12, [x + 0.12, y + 1.88 * s], [x + 1.21 * s, y + 0.22 * s], [x + 0.12, y + 0.22 * s])
    shape(
      wood,
      0.29,
      [x - 1.86 * s, y],
      [x + 1.86 * s, y],
      [x + 1.18 * s, y - 0.55 * s],
      [x - 1.25 * s, y - 0.55 * s],
    )
    bar(x, y, 3.81 * s, 0.1, gold, 0.47)
  }
  function letter(diploma = false) {
    bar(0, 0, 4.1, 2.86, wood)
    bar(0, 0.04, 3.96, 2.76, cream, 0.16)
    if (diploma || page === 2) {
      bar(0, 0.88, 1.41, 0.12, wood, 0.31)
      for (let k = 0; k < 5; k++) bar(-0.13, 0.4 - k * 0.25, k === 4 ? 1.76 : 2.65, 0.047, brown, 0.32)
    } else {
      shape('#e5c894', 0.31, [-1.95, 1.32], [0, -0.45], [1.95, 1.32])
      shape('#fff2c9', 0.45, [-1.95, 1.37], [0, -0.26], [1.95, 1.37])
    }
    const x = diploma ? 1.14 : 0,
      y = diploma ? -0.8 : -0.22
    for (let j of [-1, 1]) bar(x + j * 0.14, y - 0.46, 0.2, 0.77, red, 0.55, j * 0.28)
    oval(x, y, 0.4, 0.4, red, 0.66)
    rim(x, y, 0.28, 0.032, gold, 0.8)
  }
  function door(x, scale = 1) {
    const s = scale
    bar(x, 0, 2.82 * s, 4 * s, brown)
    bar(x, 0, 2.49 * s, 3.8 * s, page === 2 ? navy : wood, 0.11)
    for (let y of [-0.94, 0.94]) {
      bar(x, y * s, 1.98 * s, 1.46 * s, brown, 0.22)
      bar(x, y * s, 1.82 * s, 1.29 * s, wood, 0.32)
    }
    oval(x + 0.89 * s, -0.04, 0.16, 0.16, gold, 0.49, 0, 0.17)
    bar(x - 1.14 * s, 0, page === 2 ? 0.23 : 0.045, 3.71 * s, cream, 0.45)
  }
  function candle(x, y, s) {
    pot(
      x,
      y,
      [
        [0, 0],
        [0.57 * s, 0],
        [0.57 * s, 0.15 * s],
        [0.17 * s, 0.33 * s],
        [0.13 * s, 1.12 * s],
        [0.47 * s, 1.32 * s],
        [0.47 * s, 1.49 * s],
        [0, 1.49 * s],
      ],
      silver,
    )
    bar(x, y + 1.98 * s, 0.36 * s, 1.18 * s, cream, 0.3)
    oval(x, y + 2.86 * s, 0.22 * s, 0.43 * s, gold, 0.42, shift * 0.23)
    oval(x, y + 2.76 * s, 0.086 * s, 0.25 * s, cream, 0.57)
  }
  function gear(x, y, r) {
    rim(x, y, r, 0.13, gold)
    rim(x, y, r * 0.35, 0.1, wood)
    for (let j = 0; j < 12; j++) {
      let a = (j * pi) / 6 + page * 0.21
      bar(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.51 * r, 0.21 * r, gold, 0.27, a)
      if (j % 3 === 0)
        bar(x + Math.cos(a) * r * 0.65, y + Math.sin(a) * r * 0.65, r * 0.68, 0.11, gold, 0.29, a)
    }
  }
  function book() {
    for (const s of [-1, 1]) {
      bar(0.99 * s, -1.36, 2.08, 1.15, red, 0.21, 0.13 * s)
      bar(0.99 * s, -1.23, 2, 1.04, cream, 0.33, 0.13 * s)
      for (let j = 0; j < 4; j++) bar(0.99 * s, -0.97 - j * 0.16, 1.37, 0.033, wood, 0.52, 0.13 * s)
    }
  }
  function star(x, y, r) {
    const pts = []
    for (let k = 0; k < 10; k++) {
      const a = pi / 2 + (k * pi) / 5,
        s = k % 2 ? r * 0.43 : r
      pts.push([x + s * Math.cos(a), y + s * Math.sin(a)])
    }
    shape(gold, 0.48, ...pts)
  }
  switch (id) {
    case 0:
      branch(-2.99, 0.69, 1)
      petals()
      line(0.35, -1.57, 1.68, 1.64, 0.16, wood)
      shape(silver, 0.28, [1.23, 1.63], [2.26, 1.21], [2.38, 0.49], [1.96, 0.58], [1.94, 1.12], [1.2, 1.42])
      oval(-0.7, -0.83, 0.97, 0.88, red, 0.46, 0, 0.62)
      shape(red, 0.48, [-1.43, 0.49], [-0.74, -0.41], [-0.08, 0.48])
      bar(-0.74, 0.01, 1.16, 0.12, gold, 0.77)
      flower(-0.7, -0.91, 0.43, pink, 1.08)
      break
    case 1:
      oval(0, -1.87, 2.78, 0.68, '#c68a50', 0.13)
      line(0, -1.37, 0.06, 0.74, 0.09, jade)
      for (const s of [-1, 1]) oval(0.33 * s, -0.52 + 0.21 * s, 0.48, 0.18, sage, 0.33, s * 0.46)
      flower(0.06, 0.77, 0.79, red)
      flower(0.06, 0.77, 0.46, orange, 0.77)
      if (page === 1) {
        for (const s of [-1, 1])
          for (let j = 0; j < 3; j++) flower(s * (1.2 + j * 0.58), -0.89 + j * 0.19, 0.35, red)
      } else {
        for (const s of [-1, 1]) bar(s * 1.22, -0.41, 0.052, 2.38, cream, 0.77)
        obj(new T.TorusGeometry(1.22, 0.036, 8, 48, pi), cream, 0, 0.77, 0.77)
        bar(0, -1.61, 2.67, 0.14, cream, 0.7)
      }
      break
    case 2:
      pine(-2.1, -1.2, 1.34)
      pine(2.3, -0.92, 1.13)
      rim(0, -0.34, 1.24, 0.11, wood)
      shape('#b96732', 0.44, [-1.53, -0.28], [1.53, -0.28], [1.1, -1.66], [-1.11, -1.66])
      for (let j = 0; j < 6; j++) bar(0, -0.36 - j * 0.22, 3.04 - j * 0.15, 0.074, gold, 0.57)
      for (let j = -1; j <= 1; j++) oval(j * 0.8, -0.06, 0.41, 0.36, cream, 0.34, 0, 0.32)
      break
    case 3:
      shape(cream, 0, [-1.2, -1.88], [1.2, -1.88], [0.73, 0.91], [-0.73, 0.91])
      shape(red, 0.16, [-1.07, 0.91], [0, 1.76], [1.07, 0.91])
      bar(0, -1.26, 0.64, 1.23, wood, 0.23)
      for (let k = 0; k < 4; k++) {
        let a = pi * 0.5 * k + 0.61 + page * 0.43
        for (const [d, w, h, col, z] of [
          [1.17, 2.42, 0.097, wood, 0.39],
          [1.54, 1.53, 0.42, gold, 0.49],
        ])
          bar(d * Math.cos(a), d * Math.sin(a), w, h, col, z, a)
      }
      oval(0, 0, 0.32, 0.32, red, 0.65)
      break
    case 4:
    case 15:
      bar(0, -0.84, 5.28, 2.14, id === 4 ? '#ae8974' : '#a86a54')
      bar(0, -1.02, 1.76, 1.79, navy, 0.13)
      oval(0, -0.25, 0.88, 0.84, navy, 0.15)
      bar(0, 0.74, 3.57, 1.38, red, 0.14)
      for (let k = -2; k <= 2; k++) bar(k * 0.68, 0.71, 0.44, 0.9, wood, 0.3)
      for (let j = 0; j < 2; j++) {
        let y = j * 1.36 + 0.04,
          w = 2.61 - j * 0.23
        shape(
          j ? navy : jade,
          0.4,
          [-w, y + 0.34],
          [-1.59, y + 0.28],
          [0, y + 0.86],
          [1.59, y + 0.28],
          [w, y + 0.34],
          [w - 0.42, y],
          [-w + 0.42, y],
        )
        bar(0, y, 2 * w - 0.75, 0.082, gold, 0.59)
      }
      if (id === 15) for (let s of [-1, 1]) oval(s * 1.73, -0.27, 0.38, 0.59, red, 0.61)
      else for (let s of [-1, 1]) bar(s * 1.28, -1.03, 0.69, 1.8, wood, 0.41, s * 0.09)
      break
    case 5:
      for (const s of [-1, 1]) {
        bar(2.42 * s, 0.11, 0.91, 4.2, red)
        for (let j = 0; j < 3; j++)
          oval(s * (1.99 + j * 0.32), 0.21, 0.25, 2.16, j % 2 ? red : '#852233', 0.28)
        bar(2.36 * s, -0.44, 1.21, 0.17, gold, 0.54)
      }
      bar(0, -1.66, 5.87, 0.41, wood, 0.29)
      shape(
        gold,
        0.39,
        [-1.08, -0.71],
        [-1.44, 0.68],
        [-0.52, 0.08],
        [0, 1.06],
        [0.52, 0.08],
        [1.44, 0.68],
        [1.08, -0.71],
      )
      bar(0, -0.62, 2.34, 0.22, orange, 0.57)
      oval(0, -0.11, 0.21, 0.28, red, 0.64)
      break
    case 6:
    case 26:
      bar(0, -0.41, 0.34, 3.72, brown)
      for (let i = -2; i <= 2; i++) bar(0, 0.36 + i * 0.52, 4.26, 0.51, wood, 0.21)
      bar(0, 0.32, 3.31, 2.27, cream, 0.41)
      for (let j = 0; j < 5; j++) bar(-0.2, 0.99 - j * 0.35, 2.17, 0.065, brown, 0.54)
      if (id === 26) {
        for (let j = 0; j < 3; j++) bar(1.18, 0.3 - j * 0.35, 0.43, 0.08, red, 0.55)
      } else {
        star(1, -0.36, 0.4)
        bar(-2.34, 0.4, 0.1, 3.81, wood)
        bar(-1.77, 1.78, 1.19, 0.88, red, 0.31)
      }
      break
    case 7:
    case 18:
      sail(id === 7 ? -0.41 : shift * 0.82, id === 7 ? -0.18 : -0.79, id === 7 ? 0.93 : 1.13)
      if (id === 7) {
        bar(0, -1.45, 4.97, 0.095, cream, 0.74)
        for (let k = 0; k < 10; k++) bar(-1.69 + 0.39 * k, -1.45, 0.08, 0.91 - k * 0.048, cream, 0.76, 0.4)
        shape(cream, 0.77, [1.96, -1.44], [2.62, -0.98], [2.62, -1.86])
      } else
        for (let i = 0; i < 4; i++) line(-2.71 + i * 1.23, -1.65, -1.77 + i * 1.23, -1.59, 0.07, cream, 0.56)
      break
    case 8:
    case 38:
      letter(id === 38)
      break
    case 9:
    case 10:
    case 11:
      door(id === 11 ? 1.29 : 0, id === 11 ? 0.65 : 1)
      if (id === 9) {
        flower(-1.35, -0.89, 0.57, pink)
        flower(-1.91, -1.29, 0.37, cream)
      }
      if (id === 10) bar(-1.21, -1.96, 2.68, 0.09, gold, 0.42)
      if (id === 11) {
        rim(-1.45, 1.08, 0.55, 0.135, gold)
        line(-1.45, 0.56, -1.45, -1.47, 0.2, gold)
        bar(-1.11, -1.37, 0.71, 0.24, gold)
        bar(-1.11, -0.92, 0.71, 0.21, gold)
      }
      break
    case 12:
      candle(-1.16, -1.67, 1.13)
      candle(1.16, -1.67, 1.13)
      break
    case 13:
      bar(0, 0, 3.7, 3.94, wood)
      bar(0, 0, 3.4, 3.66, brown, 0.21)
      rim(0, -0.21, 1.06, 0.153, gold, 0.58)
      oval(0, 0.96, 0.43, 0.46, wood, 0.51, 0, 0.36)
      oval(0, 0.96, 0.2, 0.2, gold, 0.87)
      break
    case 14:
      oval(0, -0.46, 0.48, 1.17, wood, 0.32, -0.2)
      oval(-0.23, 0.47, 0.69, 0.62, wood, 0.31)
      for (let j = 0; j < 5; j++)
        oval(-0.83 + j * 0.31, 1.47 - 0.029 * j * j, 0.175 - j * 0.014, 0.24 - j * 0.021, wood, 0.33)
      break
    case 16:
      for (let j = 0; j < 5; j++) bar(0.44 * j + 0.58, -1.26, 0.21, 1.59, brown)
      bar(1.49, -0.58, 2.82, 0.21, wood)
      bar(0.67, -0.04, 0.17, 1.19, brown)
      for (let k = 0; k < 3; k++) rim(0.67, 0.74, 0.34 + k * 0.22, 0.028, '#71d7a0')
      oval(0.67, 0.74, 0.29, 0.29, '#37ef96', 0.44)
      for (let k = 0; k < 6; k++) bar(0.67, -0.71 - 0.21 * k, 0.73 - 0.067 * k, 0.064, '#6acdb5', 0.49)
      break
    case 17:
      oval(0, -1.37, 2.51, 0.63, cream)
      rim(1.21, -0.13, 0.58, 0.14, cream)
      pot(
        0,
        -1.29,
        [
          [0, 0],
          [0.61, 0],
          [1.24, 0.94],
          [1.31, 1.71],
          [1.21, 1.71],
          [1.17, 1.44],
          [0, 1.44],
        ],
        cream,
      )
      rim(0, 0.42, 1.27, 0.07, gold, 0.26).rotation.x = pi / 2
      for (let j = -2; j <= 2; j++)
        oval(-1.33 + 0.19 * j, 1.26, 0.18, 0.67 - Math.abs(j) * 0.068, gold, 0.65, -0.2)
      break
    case 19:
    case 20:
    case 21:
    case 22:
    case 23:
    case 24:
      if (id === 20 || id === 19) {
        for (const [x, s] of [
          [-2, 1.62],
          [-0.62, 1.06],
          [1.54, 1.45],
          [2.31, 0.92],
        ])
          pine(x, -1.61, s)
        if (id === 19)
          for (let j = 0; j < 12; j++)
            oval(
              Math.sin(j * 1.82) * 2.42,
              1.76 - ((j * 0.87 + page * 0.56) % 3.61),
              0.24,
              0.11,
              j % 2 ? gold : orange,
              0.74,
              j + page,
            )
        else for (let j = 0; j < 5; j++) oval(-0.82 + j * 0.41, -1.6, 0.48, 0.23, sage, 0.53)
      }
      if (id === 21 || id === 22) {
        bar(0, 0, 4.52, 4.16, wood)
        bar(0, 0, 4.15, 3.76, sky, 0.16)
        for (let x of [-1.48, 1.48]) bar(x, 0, 0.1, 3.86, wood, 0.28)
        branch(-2.28, -0.76, 1)
        branch(2.22, 0.1, -1)
        if (id === 22)
          for (let j = 0; j < (page === 2 ? 3 : 7); j++) bar(0, 1.97 - j * 0.19, 4.64, 0.17, gold, 0.83)
        petals()
      }
      if (id === 23) {
        line(-1.81, -1.83, -0.62, 1.93, 0.16, wood)
        shape(gold, 0.32, [-1.49, -0.46], [0.64, 0.94], [2.68, -0.46])
        for (let j = 0; j < 6; j++) line(0.64, 0.89, -1.33 + j * 0.78, -0.47, 0.045, wood, 0.54)
        if (page !== 2)
          for (let j = 0; j < 19; j++) {
            const x = Math.sin(j * 2) * 2.49,
              y = Math.cos(j * 3.1) * 1.79
            line(x, y, x - 0.21, y - 0.45, 0.04, cream, 0.61)
          }
      }
      if (id === 24)
        for (let j = 0; j < 12; j++) {
          const s = j % 2 ? 1 : -1,
            x = s * (0.73 + (j % 6) * 0.29),
            y = 1.21 + 0.66 * Math.cos(j * 7)
          line(x, -1.91, x + 0.54 * s, y, 0.054, jade)
          oval(x + 0.61 * s, y, 0.15, 0.58, cream, 0.36, -s * 0.28)
          oval(x - 0.12 * s, -0.53, 0.15, 0.89, sage, 0.37, s * 0.47)
        }
      break
    case 25:
      for (let j = 0; j < 17; j++)
        oval(-2.72 + 0.34 * j, -1.47 + j * 0.18 + 0.29 * Math.sin(j), 0.078, 0.08, cream)
      star(-1.71, 1.24, 0.66)
      star(1.63, -1.12, 0.56)
      break
    case 27:
      bar(0, 0, 4.11, 3.22, cream)
      bar(0, 0.17, 3.78, 2.46, '#748d90', 0.17)
      for (let i = -1; i <= 1; i++) {
        oval(i, 0.53, 0.36, 0.43, navy, 0.32)
        oval(i, -0.47, 0.57, 0.62, navy, 0.3)
      }
      bar(0, -1.37, 2.82, 0.075, brown, 0.26)
      bar(0, 0.04, 0.18, 3.72, red, 0.63, -0.73)
      break
    case 28:
      bar(0, 0, 0.77, 4.56, wood)
      oval(0, 0, 1.65, 1.65, gold, 0.29, 0, 0.22)
      rim(0, 0, 1.51, 0.066, cream, 0.51)
      for (let k = 0; k < 20; k++)
        oval(1.32 * Math.cos((k * pi) / 10), 1.32 * Math.sin((k * pi) / 10), 0.05, 0.05, wood, 0.51)
      star(0, 0.26, 0.77)
      bar(0, -0.73, 1.16, 0.07, wood, 0.61)
      break
    case 29:
      oval(0, 0, 2.13, 2.13, blue, 0.22)
      rim(0, 0, 2.04, 0.225, gold, 0.54)
      for (let k = 0; k < 12; k++)
        oval(2.05 * Math.cos((k * pi) / 6), 2.05 * Math.sin((k * pi) / 6), 0.088, 0.088, brown, 0.75)
      for (let j = -1; j <= 1; j++) {
        const x = 0.35 * Math.sin(j * 4) + 0.22 * shift,
          y = j * 0.94
        oval(x, y, 0.77, 0.36, j ? gold : orange, 0.54)
        shape(cream, 0.48, [x - 0.56, y], [x - 1.05, y + 0.31], [x - 1.05, y - 0.31])
        oval(x + 0.46, y + 0.09, 0.064, 0.064, navy, 0.72)
      }
      break
    case 30:
      oval(0, -0.17, 1.77, 1.77, cream, 0.25)
      rim(0, -0.17, 1.79, 0.13, gold)
      for (let k = 0; k < 12; k++)
        bar(
          Math.sin((k * pi) / 6) * 1.47,
          -0.17 + Math.cos((k * pi) / 6) * 1.47,
          0.072,
          0.23,
          navy,
          0.53,
          (-k * pi) / 6,
        )
      line(0, -0.17, 0, 1.02, 0.086, navy, 0.59)
      line(0, -0.17, page === 2 ? -1 : 0.97, 0.17, 0.1, red, 0.58)
      rim(0, 1.91, 0.32, 0.08, gold)
      break
    case 31:
      gear(-0.8, 0.35, 1.27)
      gear(1.37, -0.72, 0.83)
      flower(1.43, 1.35, 0.55, pink)
      flower(2.01, 1.09, 0.42, cream)
      break
    case 32:
      for (let j = 0; j < 7; j++) {
        let x = -2.34 + j * 0.78,
          col = j < 3 + page ? cream : wood
        bar(x, -0.33, 0.68, 2.97, col)
        shape(col, 0, [x - 0.33, 1.16], [x, 1.61], [x + 0.33, 1.16])
      }
      bar(0, -0.92, 5.61, 0.32, brown, -0.13)
      bar(0.52, -0.24, 0.27, 2.13, orange, 0.47, -0.32)
      bar(1.01, 1.16, 1.18, 1.26, cream, 0.51, -0.32)
      bar(0.87, 0.74, 1.24, 0.45, silver, 0.63, -0.32)
      break
    case 33:
      bar(-2.16, 0, 0.22, 3.82, wood)
      for (let j = 0; j < (page === 0 ? 3 : 5); j++) {
        bar(-1.73 + j * 0.93, 0, 0.99, 0.49, '#bf733e', 0.23)
        oval(-1.23 + j * 0.93, 0, 0.09, 0.255, gold, 0.31)
        if (j % 2 === 0) {
          line(-1.64 + j * 0.93, 0.17, -1.34 + j * 0.93, 0.73, 0.09, wood)
          oval(-1.2 + j * 0.93, 0.83, 0.33, 0.14, sage, 0.22, 0.36)
        }
      }
      for (let x of [-1.44, -0.57, 0.34]) oval(x, -1.26, 0.34, 0.34, gold, 0.42)
      break
    case 34:
      for (let j = 0; j < 12; j++)
        line(0, 0, 2.73 * Math.cos((j * pi) / 6), 2.14 * Math.sin((j * pi) / 6), 0.043, cream)
      for (let k = 1; k <= 5; k++) rim(0, 0, k * 0.39, 0.027, cream)
      for (let i = 0; i < 8; i++)
        oval(Math.cos(i * 1.54) * 1.57, Math.sin(i * 1.54) * 1.57, 0.082, 0.098, silver, 0.45)
      star(0, 0, 0.74)
      break
    case 35:
      for (let k = 0; k < 7; k++) bar(0, -1.92 + k * 0.36, 4.51 - k * 0.55, 0.29, gold, 0.12)
      for (let j = -2; j <= 2; j++) {
        let x = j * 0.76,
          h = 1.54 - 0.39 * Math.abs(j)
        bar(x, 0.18 + h * 0.5, 0.68, h, j % 2 ? jade : sage, 0.33)
        shape(jade, 0.44, [x - 0.38, 0.15 + h], [x, 0.78 + h], [x + 0.38, 0.15 + h])
        bar(x, 0.32 + h * 0.5, 0.18, h * 0.6, cream, 0.54)
      }
      break
    case 36:
      book()
      oval(0.02, 0.21, 1.17, 0.57, gold, 0.24)
      shape(gold, 0.18, [-0.68, 0.44], [-2.13, 1.13], [-1.66, 0.47], [-0.62, -0.09])
      rim(1.18, 0.51, 0.55, 0.12, gold)
      bar(0, 0.74, 1.23, 0.16, orange, 0.39)
      oval(0, 0.96, 0.21, 0.22, gold)
      star(-1.53, 1.62, 0.29)
      star(0.74, 1.79, 0.19)
      break
    case 37:
      line(-2.67, 1.34, 2.59, 1.76, 0.15, brown)
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 5 - j; k++)
          oval(
            (k - (4 - j) * 0.5) * 0.62,
            0.95 - j * 0.62,
            0.36,
            0.39,
            k % 2 ? plum : '#583565',
            0.29 + 0.07 * j,
            0,
            0.32,
          )
      for (const s of [-1, 1]) oval(s * 1.32, 1.39, 0.94, 0.33, jade, 0.54, s * 0.53)
      break
    case 39:
      bar(0, 1.63, 0.11, 1.51, gold)
      for (let k = -2; k <= 2; k++) {
        const x = k * 0.91,
          y = 0.06 + 0.22 * Math.abs(k)
        line(0, -0.56, x, y, 0.098, gold)
        bar(x, y + 0.32, 0.21, 0.74, cream, 0.3)
        oval(x, y + 0.88, 0.14, 0.32, gold, 0.48)
        oval(x, y - 0.45, 0.11, 0.27, silver)
      }
      oval(0, -1.31, 2.55, 0.52, wood)
      oval(0, -1.25, 1.41, 0.27, cream, 0.41)
      break
    case 40:
      bar(-1.48, 0.11, 0.45, 4.01, wood)
      for (let k = 0; k < 5; k++)
        oval(-1.49 + Math.sin(k * 5) * 0.93, 1.45 + 0.31 * Math.sin(k), 0.85, 0.59, k % 2 ? jade : sage, 0.1)
      bar(0.22, -0.76, 3.98, 0.57, cream, 0.32)
      bar(0.22, -1.09, 4.24, 0.27, brown, 0.44)
      for (let x of [-1.52, 2.11]) bar(x, -0.87, 0.19, 1.87, wood, 0.61)
      bar(0.68, -0.7, 2.31, 0.68, red, 0.52)
      break
    case 41:
      shape(cream, 0.11, [-2.7, -1.53], [0, 1.93], [2.7, -1.53])
      shape(brown, 0.31, [-1.3, -1.56], [0, 1.44], [1.3, -1.56])
      for (let s of [-1, 1]) {
        line(0, 1.93, 2.8 * s, -1.58, 0.12, wood, 0.51)
        oval(s * 0.44, -0.89, 0.19, 0.6, orange, 0.56, -0.4 * s)
      }
      oval(0, -1.24, 0.31, 0.54, gold, 0.71)
      break
  }
  if (page === 3) for (let s of [-1, 1]) star(2.63 * s, 1.63, 0.21)
}

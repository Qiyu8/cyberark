// The wall's local +Z always faces the visitor; all low relief stays behind the walkable plane.
export function hallDecor(h, { sphere, hoop, pillar, luminous, gilt, cube }) {
  const { id, trim, ink, stone, glow, carpet } = h
  const pi = Math.PI
  function bay(box, put, x, k) {
    const z = -17.55
    box(ink, x, 4.53, z, 4.22, 5.8, 0.18)
    for (const s of [-1, 1]) box(trim, x + s * 2.02, 4.53, z + 0.11, 0.09, 5.82, 0.1, 0, gilt)
    if (id === 'book') {
      const covers = [0x803535, 0x255858, 0xa57036, 0x234066, 0x435631]
      for (let i = 0; i < 6; i++) {
        const y = 1.78 + i * 0.9
        box(stone, x, y, z + 0.21, 4, 0.13, 0.34)
        for (let j = 0; j < 12; j++) {
          const X = x + (j - 5.5) * 0.32,
            n = i * 17 + j * 19 + Math.abs(k)
          box(covers[n % 5], X, y + 0.408, z + 0.15, 0.294, 0.56 + (n % 4) * 0.065, 0.26)
          box(trim, X, y + 0.258, z + 0.294, 0.26, 0.044, 0.035)
        }
      }
    } else if (id === 'music') {
      for (let j = -5; j <= 5; j++) {
        const y = 2.6 + Math.abs(j) * 0.49
        put(pillar, gilt, j % 2 ? trim : 0xfce4ac, x + j * 0.345, 1.93 + y / 2, z + 0.22, 0.3, y, 0.3)
        box(ink, x + j * 0.345, 2.29, z + 0.376, 0.21, 0.27, 0.04)
      }
      box(carpet, x, 1.87, z + 0.34, 4.06, 0.42, 0.25)
    } else if (id === 'games') {
      const sprite = [
        '001000100',
        '000101000',
        '001111100',
        '011010110',
        '111111111',
        '101111101',
        '101000101',
        '000101000',
      ]
      sprite.forEach((row, i) =>
        [...row].forEach((p, j) => {
          if (p === '1')
            box(
              i > 5 ? trim : glow,
              x + (j - 4) * 0.361,
              5.99 - i * 0.34,
              z + 0.16,
              0.333,
              0.305,
              0.12,
              0,
              luminous,
            )
        }),
      )
      for (let s of [-1, 1]) box(trim, x, 4.55 + s * 2.41, z + 0.12, 3.68, 0.078, 0.16, 0, luminous)
    } else if (id === 'science') {
      for (let n = 0; n < 3; n++)
        put(hoop, luminous, n === 1 ? glow : trim, x, 4.55, z + 0.26, 1.81, 0.61, 1, 0, 0, (n * pi) / 3)
      put(sphere, luminous, 0xffb556, x, 4.55, z + 0.26, 0.62, 0.62, 0.62)
      for (let j = 0; j < 10; j++)
        box(glow, x + (j - 4.5) * 0.36, 2.19, z + 0.25, 0.05, j % 3 ? 0.16 : 0.31, 0.07, 0, luminous)
    } else if (id === 'history') {
      for (let i = 0; i < 4; i++) {
        box(stone, x, 2.07 + i * 1.32, z + 0.11, 3.86, 1.25, 0.15)
        for (let j = -2; j <= 2; j++) {
          const X = x + j * 0.7,
            y = 2.07 + i * 1.32
          box(ink, X, y, z + 0.22, 0.085, 0.7, 0.09, j * 0.21)
          box(carpet, X, y + 0.17, z + 0.23, 0.42, 0.09, 0.085, Math.sin(i * 3 + j))
          box(trim, X, y - 0.21, z + 0.24, 0.23, 0.17, 0.064, pi / 4)
        }
      }
    } else if (id === 'portrait') {
      for (const r of [1.45, 1.62]) put(hoop, gilt, trim, x, 4.45, z + 0.16, r, r * 1.46, 2)
      put(sphere, gilt, stone, x, 5, z + 0.25, 1.24, 1.61, 0.25)
      put(sphere, gilt, stone, x, 3.43, z + 0.25, 2.07, 1.17, 0.25)
      put(sphere, gilt, stone, x + (k % 2 ? 0.55 : -0.55), 4.98, z + 0.25, 0.37, 0.29, 0.26)
      box(stone, x, 4.24, z + 0.28, 0.56, 1, 0.18)
    } else {
      box(trim, x, 4.46, z + 0.12, 3.81, 4.76, 0.17)
      box(0xfaf1cf, x, 4.46, z + 0.24, 3.52, 4.47, 0.11)
      const pigments = [0xef9952, 0xbc4631, 0x417575, 0x263d69]
      for (let i = 0; i < 4; i++)
        put(
          sphere,
          gilt,
          pigments[(i + Math.abs(k)) % 4],
          x + 0.44 * Math.sin(i * 7 + k),
          3.2 + i * 0.82,
          z + 0.33 + i * 0.045,
          1.87,
          1.37,
          0.1,
          0,
          0,
          i * 0.27,
        )
    }
  }
  function ceiling(box, put) {
    if (id === 'science' || id === 'games') {
      for (let i = -3; i <= 3; i++) {
        box(i % 2 ? trim : glow, i * 5, 8.98, 0, 0.096, 0.077, 35, 0, luminous)
        box(i % 2 ? trim : glow, 0, 8.98, i * 5, 35, 0.077, 0.096, 0, luminous)
      }
      return
    }
    if (id === 'book' || id === 'history') {
      for (let z = -15; z <= 15; z += 5)
        for (let s of [-1, 1]) {
          box(stone, s * 13.53, 6.98, z, 9.92, 0.48, 0.47, s * -0.45)
          box(trim, s * 13.53, 6.65, z, 9.92, 0.08, 0.49, s * -0.45, gilt)
        }
    }
    if (id === 'art') {
      for (let i = -3; i <= 3; i++) box(0xfff7dd, i * 5, 9.79, 0, 4.42, 0.08, 34, 0, luminous)
    }
  }
  function mobile(box, put) {
    if (id === 'science') {
      for (let j = 0; j < 3; j++) {
        put(hoop, luminous, trim, 0, 0, 0, 2.81, 1.34, 1, pi * 0.26, (j * pi) / 3, 0)
        put(
          sphere,
          luminous,
          glow,
          2.81 * Math.cos((j * pi) / 3),
          0,
          -2.81 * Math.sin((j * pi) / 3),
          0.32,
          0.32,
          0.32,
        )
      }
      put(sphere, luminous, 0xffbd61, 0, 0, 0, 1.38, 1.38, 1.38)
    } else if (id === 'book') {
      for (let s of [-1, 1]) {
        box(carpet, s * 1.14, -0.15, 0, 2.5, 0.21, 2.74, s * 0.31)
        for (let i = 0; i < 4; i++)
          box(0xffedc3, s * 1.1, 0.06 + i * 0.089, 0, 2.34, 0.071, 2.62, s * (0.32 + i * 0.073))
      }
    } else {
      const spokes = id === 'games' ? 4 : id === 'portrait' ? 5 : id === 'art' ? 10 : 16
      for (let j = 0; j < spokes; j++) {
        const a = (j * 2 * pi) / spokes
        put(cube, gilt, trim, Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35, 2.72, 0.074, 0.065, 0, -a)
        const w = id === 'music' ? 0.15 : 0.38
        box(
          j % 2 ? trim : glow,
          Math.cos(a) * 2.52,
          0,
          Math.sin(a) * 2.52,
          w,
          id === 'music' ? 1.63 + Math.cos(a * 3) : w,
          w,
          pi / 4,
          luminous,
        )
      }
      for (let r of [1.85, 2.5]) put(hoop, gilt, trim, 0, 0, 0, r, r, 1, pi / 2)
      put(sphere, luminous, glow, 0, 0, 0, 1, 1, 1)
    }
  }
  return { bay, ceiling, mobile }
}

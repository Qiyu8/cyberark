// The horizon, haze and offshore water share a tint so streamed districts
// blend into the same atmosphere as their home island.
export const climates = {
  temple: {
    horizon: 0xe4f9ff,
    sky: 0x187ad2,
    sea: 0x1165b8,
    sun: 0xfff1da,
    lawn: 0x9bbc54,
    paving: [0xfff5dd, 0xece6cd, 0xffedcb],
    accent: 0x1659aa,
    flowers: [0xffffff, 0xd83997, 0x9663d7],
    sail: 0x1564b7,
  },
  pyramid: {
    horizon: 0xffe5b2,
    sky: 0x60b4d6,
    sea: 0x238e95,
    sun: 0xffd49c,
    lawn: 0xeab967,
    paving: [0xffdf9e, 0xf2c478, 0xeab463],
    accent: 0x087678,
    flowers: [0xffd441, 0xfff0ce, 0xef704c],
    sail: 0xf39937,
  },
  palace: {
    horizon: 0xffefe6,
    sky: 0x649ddd,
    sea: 0x317f90,
    sun: 0xffe0c3,
    lawn: 0x77ad62,
    paving: [0xdbdfd7, 0xc9d1ce, 0xeae7da],
    accent: 0xb52626,
    flowers: [0xffb4ca, 0xf46088, 0xffefe6],
    sail: 0xca372d,
  },
  arena: {
    horizon: 0xffdbbf,
    sky: 0x917eb5,
    sea: 0x605998,
    sun: 0xffc287,
    lawn: 0x95a34a,
    paving: [0xe6af84, 0xedca9a, 0xd99267],
    accent: 0x902544,
    flowers: [0xcf3849, 0xffbd58, 0xfff3de],
    sail: 0xa93245,
  },
  tower: {
    horizon: 0xfff2e7,
    sky: 0x429de0,
    sea: 0x257ebd,
    sun: 0xffebce,
    lawn: 0x78b67a,
    paving: [0xf7e6cb, 0xf6d7b8, 0xede1dc],
    accent: 0x204354,
    flowers: [0xef4562, 0xfff5f5, 0x786bd2],
    sail: 0xe6584d,
  },
}

// Scenic silhouettes are outside the walkable shore and batched with the island.
export function skyline(model, { group, box, rock, cyl, beam, V }) {
  const ivory = 0xfff6db,
    gold = 0xffbd45,
    blue = 0x1968bf,
    red = 0xc03932
  const g = group(15, 0, -18)
  g.rotation.y = -0.32
  if (model === 'temple') {
    // Stepped Aegean harbour village.
    for (let j = 0; j < 4; j++) {
      const y = j * 2.35
      rock(g, 0xc19b77, 0, y - 3, j * -2.2, 12 - j * 1.7, 4.6, 5)
      for (let i = j - 3; i <= 3 - j; i++) {
        const x = i * 2.6,
          z = -2.2 * j + Math.cos(i * 3) * 0.45
        box(g, ivory, x, y + 1, z, 2.5, 2.7, 2.8)
        box(g, blue, x, y + 0.95, z + 1.44, 0.65, 1.5, 0.13)
        box(g, blue, x + 0.73, y + 1.35, z + 1.44, 0.4, 0.55, 0.13)
        if ((i + j) % 3 === 0) rock(g, blue, x, y + 2.35, z, 1.32, 1.43, 1.32)
      }
    }
  } else if (model === 'pyramid') {
    for (const [x, z, r] of [
      [2, -6, 13],
      [-29, -3, 10],
    ]) {
      rock(g, 0xe1af67, x, -2, z, r + 2, 3, r + 2)
      cyl(g, 0xe5ae5b, x, r * 0.5, z, 0, r, r, 4, 0, Math.PI / 4)
      cyl(g, gold, x, r - 0.85, z, 0, 1.79, 1.76, 4, 0, Math.PI / 4)
    }
  } else if (model === 'palace') {
    rock(g, 0x45815b, 0, -2, 0, 6, 5, 6)
    for (let j = 0; j < 5; j++) {
      const y = 2 + j * 2.1,
        w = 4.6 - j * 0.42
      box(g, red, 0, y + 1, 0, w, 2.1, w)
      for (const s of [-1, 1]) box(g, gold, s * w * 0.31, y + 1, w * 0.51, 0.44, 0.9, 0.15)
      cyl(g, 0x224d59, 0, y + 1.95, 0, 0, w * 1.17, 2.15, 4, 0, Math.PI / 4)
      box(g, gold, 0, y + 0.91, 0, w * 1.67, 0.13, w * 1.67)
    }
    box(g, gold, 0, 13.6, 0, 0.19, 3, 0.19)
    rock(g, gold, 0, 14.8, 0, 0.34, 0.54, 0.34)
  } else if (model === 'arena') {
    // Two tiers of Roman aqueduct across the bay.
    for (let j = 0; j < 2; j++) {
      const y = 5 * j
      for (let i = -1; i <= 4; i++) {
        const x = i * 5
        box(g, 0xc08057, x, y + 0.55, 0, 1.2, 5.1, 2.1)
        if (i === 4) continue
        for (let k = -4; k <= 4; k++) {
          const a = (k * Math.PI) / 9
          box(
            g,
            0xeaaa78,
            x + 2.5 + 2.45 * Math.sin(a),
            y + 2.27 + 2.45 * Math.cos(a),
            0,
            0.92,
            1.13,
            2.18,
            0,
            0,
            -a,
          )
        }
      }
      box(g, 0xb86c4c, 7.5, y + 5.34, 0, 26.6, 0.76, 2.6)
    }
  } else if (model === 'tower') {
    // Tethered festival balloon with a ribbed envelope and wicker basket.
    rock(g, 0x65a154, 0, -2, 0, 4, 3, 4)
    for (let j = 0; j < 14; j++) {
      const a = (j * 2 * Math.PI) / 14,
        x = Math.sin(a),
        z = Math.cos(a)
      const color = j % 2 ? ivory : red
      rock(g, color, 2 * x, 12.7, 2 * z, 1, 3.5, 1.35, 0, a)
      beam(g, color, V(2.46 * x, 11, 2.46 * z), V(0.64 * x, 8.5, 0.64 * z), 0.85)
    }
    box(g, 0x895038, 0, 7.1, 0, 1.6, 1.35, 1.6)
    box(g, gold, 0, 7.78, 0, 1.8, 0.25, 1.8)
    for (const s of [-1, 1]) {
      beam(g, 0x764634, V(s * 0.67, 7, 0), V(s * 0.77, 9, 0), 0.1)
      beam(g, 0x764634, V(s * 0.67, 7, 0), V(s * 1.8, 0, 0), 0.05)
    }
  }
}

import { reefFloor } from './reef-space.js'

// Rank order follows the biology catalog. The coordinates below are game habitats.
const stock = [
  ['蓝鳍金枪鱼', 'tuna', 0x224370, 0xd2f6ff, 0xffdb41, 2.7, 10, 3, -7],
  ['雪蟹（松叶蟹）', 'crab', 0xd65836, 0xfff1ba, 0xff9268, 1.2, 22, 0, 2],
  ['纯白刺尾鱼', 'disc', 0xffffff, 0xbbe2ff, 0xe9edff, 1.35, 7, 4, -2],
  ['薄荷神仙鱼', 'bars', 0xef2543, 0xfffaf3, 0xffba32, 1, 21, 14, -8],
  ['蒙面神仙鱼', 'mask', 0xeafbff, 0x142037, 0xff9c2b, 1.3, 17, 12, 2],
  ['刃鳍鲈', 'blade', 0xfc7957, 0xffffff, 0xffd747, 0.95, 26, 17, -6],
  ['草海龙', 'dragon', 0xdb842b, 0xfcd773, 0xaac255, 1.4, -6, 6, -6],
  ['派氏皂鲈', 'spots', 0xe38136, 0x573142, 0xf99542, 1.1, 16, 9, -6],
  ['益田狐鲷', 'stripe', 0xe13744, 0xffd761, 0xf17822, 1.4, 12, 11, -1],
  ['虎纹神仙鱼', 'tiger', 0xf7c444, 0x242d52, 0xff8744, 1.25, 15, 8, 3],
  ['麻醉神仙鱼', 'spot', 0xffe525, 0x17172b, 0xf6b515, 0.93, 23, 15, -1],
  ['海王石斑鱼', 'bands', 0xd52948, 0xffd748, 0xe6434d, 1.85, 25, 13, -11],
  ['佩氏小鲈', 'bands', 0xfff1e0, 0xf63546, 0xf5897a, 0.88, 19, 16, -2],
  ['蓝纹阿南鱼', 'lines', 0xff9515, 0x46beff, 0x41aeff, 1.1, 9, 7, -10],
  ['线点鳞鲀', 'dots', 0x5796b5, 0x272857, 0xfdcf4e, 1.2, 13, 6, -8],
  ['糖果鲈', 'stripe', 0xe23597, 0xffd039, 0xf2823a, 0.93, 17, 11, -10],
  ['大型刺鲀', 'puff', 0xffc680, 0x382038, 0xf7cd59, 1.12, -9, 5, 2],
  ['龙纹海鳝', 'eel', 0x802e21, 0xfde39e, 0xe99a39, 2.15, 18, 15, 3],
  ['金点神仙鱼', 'dots', 0x413c4b, 0xffd345, 0x204589, 1.28, 11, 9, -6],
  ['珊瑚海长腹鳍花鮨', 'split', 0xcc5cdf, 0xffe347, 0xf17fb1, 0.94, 8, 8, 2],
  ['日本蒙面燕尾神仙鱼', 'mask', 0xb8eaff, 0x121f48, 0x327bce, 1.15, 13, 10, -11],
  ['缘带蝴蝶鱼', 'beak', 0xfffbeb, 0xff9826, 0xe86a19, 1.2, 5, 6, -8],
  ['杜氏刺尾鱼', 'lines', 0x24679e, 0xf9b135, 0x3897ee, 1.25, 2, 5, 3],
  ['黄化褐吊', 'disc', 0xf2bf13, 0xffe232, 0xffbb0a, 1.05, -8, 3, -10],
  ['科罗拉多日辉奶嘴海葵', 'anemone', 0xf95d65, 0xffc751, 0xfd6532, 1, -6, 0, 2],
  ['小丑神仙鱼', 'split', 0x232443, 0xffc800, 0xffc900, 1.12, 6, 6, -4],
  ['基里鳞鲀', 'dots', 0x4a889e, 0x082c36, 0xfbbc53, 1.16, 20, 7, 0],
  ['宝石吊', 'dots', 0x151938, 0xf1fcff, 0xf7d538, 1.2, 2, 4, 0],
  ['黄腹帝王神仙鱼', 'bars', 0x2975b6, 0xffc622, 0xffca19, 1.18, 14, 5, -2],
  ['涂鸦神仙鱼', 'maze', 0x1b326b, 0x47ddff, 0xf8c742, 1.15, 24, 8, 3],
  ['大溪地金色鹰鱼', 'spot', 0xffad12, 0xf06a16, 0xfbb62c, 0.94, -10, 6, -7],
  ['绿宝石小砗磲', 'clam', 0x365d8a, 0x35ffd1, 0x2cb57f, 1, 9, 0, 0],
  ['铜带蝴蝶鱼', 'beak', 0xfffbef, 0xef741e, 0xffea79, 1.18, -3, 5, -8],
  ['镰鱼', 'banner', 0xfff3d6, 0x131426, 0xffd936, 1.3, 3, 3, -6],
  ['穆氏蝴蝶鱼', 'beak', 0xf7db85, 0x462f28, 0xebc75d, 1.14, -7, 4, -2],
  ['钻尾闪光隆头鱼', 'lines', 0xf64e47, 0xfde850, 0x5edbee, 0.95, 4, 2, 3],
  ['鲍氏鹦嘴鱼', 'bands', 0x28ac97, 0x449ee2, 0xfa9487, 1.25, -10, 3, -5],
  ['阿基里斯吊', 'spot', 0x25263d, 0xfc4c16, 0xff8347, 1.15, 12, 5, 2],
  ['马尾藻鳞鲀', 'dots', 0x53899a, 0x163454, 0xff4e35, 1.15, 18, 4, -9],
  ['澳洲花斑猪齿鱼', 'bands', 0xf57628, 0x79c8ff, 0x4e8bdb, 1.24, 21, 9, -8],
  ['耳斑隆头鱼', 'spot', 0x4bbbaa, 0x272337, 0xf5965e, 1, -5, 4, 3],
  ['阿拉伯神仙鱼', 'band', 0x212a65, 0xffe833, 0x3556cb, 1.25, 26, 11, -2],
  ['蓝星豹纹隆头鱼', 'maze', 0xd9512a, 0x66efff, 0x63ddf7, 1, -2, 6, -3],
  ['里氏隆头鱼', 'lines', 0x16997a, 0xffa432, 0x54eafb, 1.06, 8, 5, 3],
  ['中华阿南鱼', 'dots', 0x244568, 0xfce768, 0xf5c440, 1.05, 25, 5, -8],
  ['珠斑豹纹隆头鱼', 'spots', 0xf7eed4, 0x232337, 0xec9954, 0.94, 4, 7, -10],
  ['黄尾阿南鱼', 'dots', 0x382644, 0xffd864, 0xffce11, 0.95, -10, 4, -1],
  ['华丽豹纹隆头鱼', 'maze', 0x32897e, 0xf78944, 0xffb739, 1.03, 17, 6, -3],
  ['双斑阿南鱼', 'spot', 0xdc8331, 0x201628, 0xe9d331, 1.05, 11, 8, -1],
  ['黑豹纹隆头鱼', 'spots', 0x161331, 0x689bff, 0x615adb, 1.08, 24, 13, 2],
]
export const marineLife = stock.map(([name, form, base, accent, fin, scale, x, depth, lane], i) => ({
  name,
  form,
  base,
  accent,
  fin,
  scale,
  x,
  depth,
  lane,
  rank: i + 1,
  zone: x < 7 ? '珊瑚浅湾' : x < 16 ? '蓝光海沟' : '沉城遗迹',
}))

export function populateReef(offset) {
  return marineLife.map((profile, i) => ({
    profile,
    kind: offset + i,
    scale: profile.scale,
    base: profile.x,
    x: profile.x,
    lane: profile.lane,
    z: profile.lane,
    depth: profile.depth,
    y: profile.depth ? -profile.depth : reefFloor(profile.x, profile.lane) + 0.42,
    phase: i * 2.39,
    respawn: 0,
  }))
}

export function journalCount(species) {
  return marineLife.filter((a) => species.includes(a.name)).length
}

export function firstBonus(profile, count) {
  return (profile.rank <= 5 ? 5 : profile.rank <= 15 ? 3 : 1) + (count === 50 ? 30 : count % 10 === 0 ? 8 : 0)
}

export function drawBottom(add, f, time) {
  const {
    x,
    y,
    z,
    profile: { form, base, accent, fin },
  } = f
  const size = f.specimen?.size ?? 1
  const part = (shape, c, u, v, w, a, b, d, tilt = 0, yaw = 0) =>
    add(shape, c, x + u * size, y + v * size, z + w * size, a * size, b * size, d * size, tilt, yaw)
  if (form === 'crab') {
    part('ball', base, 0, 0, 0, 0.41, 0.195, 0.35)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const v = 0.05 * Math.sin(time * 4 + i * 2 + side)
        part('ball', fin, side * 0.51, 0.02 + v, i * 0.19 - 0.32, 0.34, 0.046, 0.05, side * 0.31)
        part('ball', base, side * 0.88, -0.15 + v, i * 0.23 - 0.38, 0.39, 0.04, 0.04, -side * 1.02)
      }
      part('ball', 0x111638, side * 0.14, 0.11, 0.29, 0.057, 0.06, 0.055)
      part('ball', base, side * 0.39, 0.08, 0.4, 0.24, 0.123, 0.135, side * 0.4)
      for (const j of [-1, 1])
        part(
          'ball',
          accent,
          side * 0.57,
          0.14 + j * 0.079,
          0.41,
          0.13,
          0.043,
          0.06,
          j * side * (0.38 + 0.2 * Math.sin(time * 3)),
        )
    }
  } else if (form === 'anemone') {
    part('ball', base, 0, -0.23, 0, 0.42, 0.33, 0.4)
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        r = 0.47 * Math.sqrt(i / 32),
        h = 0.32 + 0.12 * Math.cos(i * 3)
      const tilt = 0.24 * Math.sin(time * 2 + i * 0.4) - r * 1.2
      const u = r * Math.cos(a),
        w = -r * Math.sin(a)
      part('ball', i % 2 ? base : fin, u, 0, w, 0.058, h, 0.058, tilt, a)
      part(
        'glow',
        accent,
        u - h * Math.sin(tilt) * Math.cos(a),
        h * Math.cos(tilt),
        w + h * Math.sin(tilt) * Math.sin(a),
        0.067,
        0.079,
        0.067,
      )
    }
  } else {
    for (const side of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        const h = 0.48 - 0.012 * i * i,
          spread = 0.23 + 0.05 * Math.sin(time * 1.5)
        part('ball', i % 2 ? base : 0x7395b3, i * 0.128, -0.07, side * spread, 0.14, h, 0.13, -i * 0.12)
        part('ball', i % 2 ? accent : fin, i * 0.138, h - 0.11, side * spread, 0.145, 0.075, 0.17)
      }
    }
    part('ball', 0xffecde, 0, 0.26, 0, 0.145, 0.145, 0.145)
  }
}

// Select once per capture so that crossing fish do not make the guide jump.
export function nearestUnseen(ranked, species, p) {
  let choice = null
  let best = Infinity
  for (const f of ranked) {
    if (species.includes(f.profile.name)) continue
    const distance = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z)
    if (distance < best) {
      best = distance
      choice = f
    }
  }
  return choice
}

export function journalMenu(species, tracked) {
  const count = journalCount(species)
  return `<details class="reefBook"><summary>珍稀生物追踪　${count} / 50　·　选择目标</summary>
    <p>点选后跟随方位提示游近，用手刀或鱼叉收录。每集齐 10 种额外奖励 8 海珠，最后一组奖励 30 海珠。</p>
    ${count < marineLife.length ? '<button class="reefAuto" data-auto>连续追踪 · 就近找未收录生物</button> <label><input type="checkbox" data-missing> 只看未收录</label>' : '<b>✦ 珍稀图鉴已集齐</b>'}
    ${tracked ? '<button data-track="0">停止追踪</button>' : ''}
    <div>${marineLife
      .map(
        (a) => `<section><button data-track="${a.rank}" class="${species.includes(a.name) ? 'found' : ''}">
      <small>#${a.rank}　${a.zone} · ${a.depth ? a.depth + 'm' : '海床'} ${species.includes(a.name) ? '✓' : ''}</small><br>${a.name}</button></section>`,
      )
      .join('')}</div></details>`
}

// Load article links on demand. Tracking stays usable if the catalog is offline.
export function linkReefArticles(book) {
  const sub = 'biology/most-expensive-marine-lifeTop50'
  book.addEventListener('toggle', async () => {
    if (!book.open || book.dataset.loading || book.querySelector('a')) return
    book.dataset.loading = 'true'
    try {
      const response = await fetch('data/entities/science/' + sub + '.json')
      if (!response.ok) return
      const articles = new Map((await response.json()).map((entry) => [entry.name, entry]))
      for (const button of book.querySelectorAll('section [data-track]')) {
        const entry = articles.get(marineLife[Number(button.dataset.track) - 1].name)
        if (!entry) continue
        const a = document.createElement('a')
        a.textContent = '介绍 ↗'
        a.setAttribute('aria-label', '查看' + entry.name + '介绍')
        a.href = 'entity.html?' + new URLSearchParams({ cat: 'science', sub, entity: entry.file })
        a.target = '_blank'
        a.rel = 'noopener'
        button.after(a)
      }
    } catch {
      // The ranking link below the journal remains available.
    } finally {
      delete book.dataset.loading
    }
  })
}

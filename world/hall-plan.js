export const mainScale = 1.75
export const shopScale = 0.73
export const hallNames = [
  '伦敦大本钟',
  '泰姬陵',
  '北京天坛祈年殿',
  '巴黎埃菲尔铁塔',
  '圣瓦西里大教堂',
  '悉尼歌剧院',
  '巴黎圣母院',
  '新天鹅堡',
  '比萨斜塔',
  '纽约帝国大厦',
  '大阪城天守阁',
  '罗马斗兽场',
  '墨西哥奇琴伊察金字塔',
  '马来西亚双子塔',
  '圣托里尼蓝顶教堂',
  '雅典帕特农神庙',
]

// Deal the least-used designs first. Local seeding keeps the layout independent of load order.
export function assignHalls(region) {
  const counts = hallNames.map(() => 0)
  for (const [cell, c] of region.grid) {
    if (!c.group) continue
    const [x, z] = cell.split(',').map(Number),
      blocked = new Set()
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) blocked.add(region.grid.get(x + dx + ',' + (z + dz))?.hall)
    let seed = 2166136261
    for (const ch of c.island + '/' + c.group.sub + '/' + c.address)
      seed = Math.imul(seed ^ ch.codePointAt(0), 16777619)
    let best = Infinity
    counts.forEach((n, i) => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const score = n + seed / 4294967296
      if (!blocked.has(i) && score < best) {
        best = score
        c.hall = i
      }
    })
    counts[c.hall]++
  }
}

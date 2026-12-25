import { valleyBlocked } from './town-valleys.js'
import { challenge } from './challenge.js'
import { rankings } from './rankings.js'
// Each court holds at most six rows of six exhibits. Aisles join across court boundaries.
export const SIZE = 36
export const SHORE = 38
export const topics = {
  athens: '人文与求知',
  giza: '自然与古史',
  beijing: '科技与创造',
  rome: '社会与竞技',
  paris: '艺术与演艺',
}
const homes = {
  culture: 'athens',
  education: 'athens',
  literature: 'athens',
  history: 'giza',
  religion: 'giza',
  science: 'beijing',
  economy: 'beijing',
  technology: 'beijing',
  military: 'rome',
  politics: 'rome',
  sports: 'rome',
  consumption: 'rome',
  art: 'paris',
  entertainment: 'paris',
}
export function destination(cat, sub) {
  const stem = sub.split('/')[0]
  if (cat === 'science') {
    if (
      [
        'geography',
        'geology',
        'natural-wondersTop50',
        'World-Unsolved-Mysteries-Top100',
        'famous-waterfallsTop50',
        'biology',
        'life-sciences',
      ].includes(stem)
    )
      return 'giza'
    if (
      [
        'mathematics',
        'psychology',
        'physics',
        'basic-science',
        'top-scientistsTop100',
        'nobel-physicsTop50',
      ].includes(stem)
    )
      return 'athens'
  }
  if (cat === 'entertainment') {
    if (['tourism', 'travel', 'World-National-Parks-Top50', 'world-top-zoosTop50'].includes(sub))
      return 'giza'
    if (
      [
        'games',
        'Chinese-Anime-Top100',
        'Japanese-Anime-Top100',
        'Anime-Characters-Top100',
        'educational-toys',
        'traditional-opera',
      ].includes(sub)
    )
      return 'beijing'
    if (['movies', 'sports', 'martial-arts', 'circuses', 'accommodation'].includes(sub)) return 'rome'
    if (sub === 'World-Top100-Best-selling-Childrens-Books') return 'athens'
  }
  return homes[cat]
}
const lanes = [-3, 3, -8, 8, -13, 13]
const rows = [-13, -8, -3, 3, 8, 13]
export function createCatalog(raw) {
  const regions = Object.fromEntries(
    Object.keys(topics).map((id) => [id, { id, courts: [], groups: [], items: [] }]),
  )
  const all = [],
    byKey = new Map()
  for (const [cat, catName, sub, subName, entries, topic] of rankings(raw)) {
    const island = destination(cat, sub)
    if (!island) throw Error('未分配分类 ' + cat)
    const region = regions[island]
    const group = { cat, catName, sub, subName, island, items: [] }
    region.groups.push(group)
    const parts = Math.ceil(entries.length / 36)
    const per = Math.ceil(entries.length / parts)
    entries.forEach(([name, file, id, fact, extra = []], i) => {
      if (i % per === 0) {
        const part = 1 + Math.floor(i / per)
        const section = parts > 1 ? '第 ' + part + ' 厅 / 共 ' + parts + ' 厅' : ''
        region.courts.push({ group, items: [], part, parts, section })
      }
      const court = region.courts.at(-1)
      const key = 'item-' + id
      if (byKey.has(key)) throw Error('展位重复 ' + key)
      const item = {
        key,
        fact,
        fields: fact ? [fact, ...extra] : [],
        cat,
        catName,
        sub,
        subName,
        topic,
        island,
        file,
        name,
        title: name,
        rank: i + 1,
        court,
        search: [name, file.replace(/[-_]/g, ' '), catName, topic, subName].join(' ').toLowerCase(),
      }
      group.items.push(item)
      court.items.push(item)
      region.items.push(item)
      all.push(item)
      byKey.set(key, item)
    })
  }
  const entrances = {
    athens: 'philosophy',
    giza: 'famous-archaeological-sitesTop50',
    beijing: 'inventions',
    rome: 'football-soccer',
    paris: 'painting',
  }
  for (const region of Object.values(regions)) {
    // Keep all streets of each ranking together along a continuous serpentine
    // route. Reserve single-street towns to the west of the bridge so the
    // featured town starts at x=0 and its neighbours stay reachable on foot.
    const entrance = region.groups.find((g) => g.sub === entrances[region.id])
    const cols = 2 * Math.floor(Math.sqrt(region.courts.length) / 2) + 1
    const depth = Math.ceil(region.courts.length / cols)
    const half = (cols - 1) / 2
    const west = region.groups.filter((g) => g !== entrance && g.items[0].court.parts === 1).slice(-half)
    const ordered = [
      ...west,
      entrance,
      ...region.groups.filter((g) => g !== entrance && !west.includes(g)),
    ].filter(Boolean)
    const route = ordered.flatMap((g) => region.courts.filter((c) => c.group === g))
    region.courts = [...route.slice(west.length), ...route.slice(0, west.length)]
    region.width = cols * SIZE
    region.end = SHORE + depth * SIZE
    region.grid = new Map()
    for (let n = 0; n < depth * cols; n++) {
      const row = Math.floor(n / cols),
        j = n % cols
      const col = (j - half) * (row % 2 ? -1 : 1)
      const c = route[n] || { items: [] }
      c.street = c.parts > 1 ? '第 ' + c.part + ' 街区 / 共 ' + c.parts + ' 区' : ''
      c.x = col * SIZE
      c.z = SHORE + (row + 0.5) * SIZE
      region.grid.set(col + ',' + row, c)
      c.items.forEach((item, i) => {
        item.x = c.x + lanes[i % 6]
        item.z = c.z + rows[Math.floor(i / 6)]
      })
    }
    region.at = (x, z) => region.grid.get(Math.round(x / SIZE) + ',' + Math.floor((z - SHORE) / SIZE))
    region.near = (x, z, radius) => {
      const nearby = []
      for (let col = Math.round((x - radius) / SIZE); col <= Math.round((x + radius) / SIZE); col++) {
        for (
          let row = Math.floor((z - SHORE - radius) / SIZE);
          row <= Math.floor((z - SHORE + radius) / SIZE);
          row++
        ) {
          const c = region.grid.get(col + ',' + row)
          if (c) nearby.push(c)
        }
      }
      return nearby
    }
  }
  return { all, regions, byKey, challenge }
}

export function onCampus(region, x, z) {
  if (!region) return false
  if (z >= 18 && z < SHORE + 0.6 && Math.abs(x) < 2.35) return true
  if (z < SHORE + 0.45 || z > region.end - 0.45 || Math.abs(x) > region.width / 2 - 0.45) return false
  const c = region.at(x, z)
  if (!c || valleyBlocked(x, z)) return false
  const dx = x - c.x,
    dz = z - c.z
  if (Math.abs(Math.abs(dz) - 10.5) < 1.49 && [5.5, 10.5].some((v) => Math.abs(Math.abs(dx) - v) < 1.49))
    return false
  if (Math.abs(Math.abs(dx) - 16.4) < 1.65 && Math.abs(Math.abs(dz) - 16.4) < 1.65) return false
  if (Math.abs(Math.abs(dx) - 2.2) < 0.58 && Math.abs(dz + 16) < 0.58) return false
  return true
}

export function inGallery(c, x, z) {
  return (
    Math.abs(x - c.x) <= 16.8 &&
    Math.abs(z - c.z) <= 16.8 &&
    !c.items.some((e) => (x - e.x) ** 2 + (z - e.z) ** 2 < 1.12)
  )
}

// A bounded local search. Distant jumps use the district directory instead.
export function pathTo(start, goal, allowed) {
  if (!allowed(goal.x, goal.z)) return []
  const clear = (a, b) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 7)
    for (let i = 1; i <= n; i++)
      if (!allowed(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false
    return true
  }
  if (clear(start, goal)) return [goal]
  if (Math.hypot(goal.x - start.x, goal.z - start.z) > 65) return []
  const queue = [{ x: start.x, z: start.z }],
    visited = new Set()
  for (let i = 0; i < queue.length && i < 32000; i++) {
    let p = queue[i]
    if (Math.hypot(goal.x - p.x, goal.z - p.z) < 0.76 && clear(p, goal)) {
      const result = [goal]
      while (p.prev) {
        if (!clear(p.prev, result[0])) result.unshift(p)
        p = p.prev
      }
      return result
    }
    for (const [u, v] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const x = p.x + u * 0.5,
        z = p.z + v * 0.5,
        k = Math.round(x * 2) + 4096 * Math.round(z * 2)
      if (visited.has(k) || !allowed(x, z)) continue
      visited.add(k)
      queue.push({ x, z, prev: p })
    }
  }
  return []
}

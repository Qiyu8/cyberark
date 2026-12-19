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
    byKey = new Map(),
    facts = new Map(),
    memberships = new Map()
  for (const [cat, catName, sub, subName, entries] of raw) {
    const island = destination(cat, sub)
    if (!island) throw Error('未分配分类 ' + cat)
    const region = regions[island]
    const group = { cat, catName, sub, subName, island, items: [] }
    region.groups.push(group)
    const parts = Math.ceil(entries.length / 36)
    const per = Math.ceil(entries.length / parts)
    entries.forEach(([name, file, id, fact], i) => {
      if (fact) {
        if (!facts.has(fact[0])) facts.set(fact[0], new Set())
        facts.get(fact[0]).add(fact[1])
      }
      if (!memberships.has(name)) memberships.set(name, new Set())
      memberships.get(name).add(subName)
      if (i % per === 0) region.courts.push({ group, items: [], part: 1 + Math.floor(i / per), parts })
      const court = region.courts.at(-1)
      const key = 'item-' + id
      if (byKey.has(key)) throw Error('展位重复 ' + key)
      const item = {
        key,
        fact,
        cat,
        catName,
        sub,
        subName,
        island,
        file,
        name,
        title: name,
        rank: i + 1,
        court,
        search: [name, file.replace(/[-_]/g, ' '), catName, subName].join(' ').toLowerCase(),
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
    const priority = (c) =>
      c.group.sub === entrances[region.id] && c.part === 1 ? -1 : Number(c.items.length < 10)
    region.courts.sort((a, b) => priority(a) - priority(b))
    const cols = 2 * Math.floor(Math.sqrt(region.courts.length) / 2) + 1
    const depth = Math.ceil(region.courts.length / cols)
    region.width = cols * SIZE
    region.end = SHORE + depth * SIZE
    region.grid = new Map()
    // Fill from the bridge outwards. The unused tail of the last row is a garden.
    for (let n = 0; n < depth * cols; n++) {
      const row = Math.floor(n / cols),
        j = n % cols
      const col = Math.ceil(j / 2) * (j % 2 ? -1 : 1)
      const c = region.courts[n] || { items: [] }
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
  const subjects = Array.from(new Set(raw.map((row) => row[3])))
  function challenge(e) {
    const seed = parseInt(e.key.slice(-6), 16)
    let answer = e.subName,
      question = '这条典藏收录在哪份榜单中？'
    let alternatives = subjects.filter((v) => !memberships.get(e.name).has(v))
    if (e.fact && facts.get(e.fact[0]).size >= 3) {
      const [field, value] = e.fact
      question = '根据方舟原文，哪一项是「' + e.name + '」的' + field + '？'
      answer = value
      alternatives = [...facts.get(field)].filter((v) => v !== value)
    }
    const a = alternatives.splice(seed % alternatives.length, 1)[0]
    const choices = [a, alternatives[Math.floor(seed / 7) % alternatives.length]]
    choices.splice(seed % 3, 0, answer)
    return { question, choices, answer: seed % 3 }
  }
  return { all, regions, byKey, challenge }
}

export function onCampus(region, x, z) {
  if (!region) return false
  if (z >= 18 && z < SHORE + 0.6 && Math.abs(x) < 2.35) return true
  if (z < SHORE + 0.45 || z > region.end - 0.45 || Math.abs(x) > region.width / 2 - 0.45) return false
  const c = region.at(x, z)
  if (!c) return false
  const dx = x - c.x,
    dz = z - c.z
  if (Math.abs(Math.abs(dz) - 10.5) < 0.57 && [5.5, 10.5].some((v) => Math.abs(Math.abs(dx) - v) < 0.57))
    return false
  if (Math.abs(Math.abs(dx) - 16.4) < 0.68 && Math.abs(Math.abs(dz) - 16.4) < 0.68) return false
  if (Math.abs(Math.abs(dx) - 2.2) < 0.58 && Math.abs(dz + 16) < 0.58) return false
  return !c.items.some((e) => (x - e.x) ** 2 + (z - e.z) ** 2 < 0.92)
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

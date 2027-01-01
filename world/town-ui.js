import { themes } from './town-themes.js'
import { entrances } from './rank-towns.js'
export function townGuide({ open, icon, catalog, islands, here, arrive, met, seals }) {
  const places = islands.flatMap((island) =>
    catalog.regions[island.id].groups.map((g) => {
      const streets = [...new Set(g.items.map((e) => e.court))]

      const names = g.items.map((e) => e.name + ' ' + e.topic).join(' ')
      return {
        island,
        g,
        streets,

        search: [
          g.subName,
          g.catName,
          island.name,
          themes[island.id].name,
          names,
          ...streets.map(
            (c) =>
              c.districtTitle +
              ' ' +
              entrances(c)
                .map((d) => d.address + ' ' + d.title)
                .join(' '),
          ),
        ]
          .join(' ')
          .toLowerCase(),
      }
    }),
  )
  open(
    '城镇名录',
    places.length + ' 座榜单城镇　/　T',
    `
 <section id="townGuide">
 <div class="townFlavors"></div>
 <div class="town-filters"><select aria-label="岛屿"></select><input type="search" placeholder="搜索门牌、街名、榜单或词条" aria-label="搜索城镇"></div>
 <div class="row"><strong role="status"></strong><button class="btn" id="newTown">随机走访</button></div>
 <div id="townResults"></div>
 </section>`,
  )
  const root = document.getElementById('townGuide'),
    pick = root.querySelector('select'),
    search = root.querySelector('input'),
    list = root.querySelector('#townResults')
  for (const i of islands) {
    const t = themes[i.id]
    const b = document.createElement('button')
    b.textContent = t.name
    b.title = i.name + ' · ' + t.spot
    b.style.background = t.ink
    b.onclick = () => arrive(catalog.regions[i.id].courts[0])
    root.querySelector('.townFlavors').append(b)
  }
  pick.add(new Option('全部群岛', ''))
  for (const i of islands) pick.add(new Option(i.name, i.id))
  pick.value = here.id
  let filtered = []
  function render() {
    const query = search.value.trim().toLowerCase()
    const address = /^[雅沙京罗艺]\d{3}(-\d{2})?$/.test(query)
    if (address) pick.value = ''
    filtered = places.filter((t) => (!pick.value || t.island.id === pick.value) && t.search.includes(query))
    root.querySelector('strong').textContent =
      filtered.length +
      ' 座城镇 · ' +
      filtered.filter((t) => met.has(t.g.items[0].key)).length +
      ' 座已结识居民'
    root.querySelector('#newTown').disabled = !filtered.length
    list.replaceChildren()
    if (!filtered.length) list.textContent = '换个关键词，或切换到全部群岛。'
    for (const { g, island, streets } of filtered) {
      const card = document.createElement('article')
      card.innerHTML = `<div class="row"><i class="icon">${icon(island.model)}</i><div><b></b><small></small></div></div><div class="street-links"></div>`
      card.querySelector('b').textContent = g.subName
      const wins = g.items.filter((e) => seals.has(e.key)).length
      card.querySelector('small').textContent = [
        island.name,
        themes[island.id].name,
        g.catName,
        wins + '/' + g.items.length + ' 印记',
        met.has(g.items[0].key) ? '已交谈' : '',
      ]
        .filter(Boolean)
        .join(' · ')
      const exact = streets.flatMap((c) =>
        entrances(c)
          .filter((d) => d.address === query || (d.title.toLowerCase() === query && d.kind !== 'main'))
          .map((d) => ({ c, d })),
      )
      for (const { c, d } of exact) {
        const btn = document.createElement('button')
        btn.className = 'btn primary'
        btn.textContent = d.address + ' · ' + d.title + '　带路'
        btn.onclick = () => arrive(c, false, d)
        card.lastChild.append(btn)
      }
      for (const c of streets) {
        const btn = document.createElement('button')
        btn.className = 'btn'
        btn.textContent = c.range + ' · ' + c.address
        btn.title = c.streetName + ' · ' + c.items[0].name + ' ～ ' + c.items.at(-1).name
        btn.onclick = () => arrive(c)
        card.lastChild.append(btn)
      }
      const hall = document.createElement('button')
      hall.className = 'btn'
      hall.textContent = '进入展馆'
      hall.onclick = () => arrive(streets[0], true)
      card.lastChild.append(hall)
      list.append(card)
    }
    list.scrollTop = 0
  }
  pick.onchange = search.oninput = render
  root.querySelector('#newTown').onclick = () => {
    const fresh = filtered.filter((t) => !met.has(t.g.items[0].key))
    const pool = fresh.length ? fresh : filtered
    if (pool.length) arrive(pool[Math.floor(Math.random() * pool.length)].streets[0])
  }
  render()
}

export function chat(person, { open, icon, show, walk, browse }) {
  const { item, role, name, lines } = person
  open(
    '',
    '街坊来信',
    `<div class="town-story">
  <div class="town-lines"></div>
  <button id="theirPick" class="place row"><i class="icon">${icon('book')}</i><span></span>${icon('arrow', 16)}</button>
  <button class="btn primary across" id="walkPick">${icon('pin', 17)}去推荐展台</button>
  <button class="btn across" id="askTown">查看本镇榜单</button></div>`,
  )
  const get = (id) => document.getElementById(id)
  get('panelTitle').textContent = name + ' · ' + role
  get('panelTitle').previousElementSibling.textContent = item.subName + '　/　街坊交谈'
  for (const text of lines) {
    const paragraph = document.createElement('p')
    paragraph.textContent = text
    document.querySelector('.town-lines').append(paragraph)
  }
  const link = get('theirPick').querySelector('span')
  link.textContent = item.name
  const caption = document.createElement('small')
  caption.textContent = '第 ' + item.rank + ' 位 · 查看词条'
  link.append(caption)
  get('theirPick').onclick = () => show(item)
  get('walkPick').onclick = () => walk(item)
  get('askTown').onclick = () => browse(item.court.group)
}

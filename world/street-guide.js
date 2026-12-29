import { entrances } from './rank-towns.js'
import { trail } from './street-life.js'
import { riverX } from './town-valleys.js'
import { cartPoint } from './districts.js'
const shopTypes = [
  '主馆',
  '书铺',
  '旅行',
  '精选',
  '八音',
  '冒险',
  '邮局',
  '集市',
  '驿站',
  '压轴',
  '谜题',
  '收藏',
]
function streetMap(c, player, choose) {
  const el = $('streetMap')
  const x = (v) => 180 + (c.x - v) * 9
  const y = (v) => 123 + (c.z - v) * 5.95
  const water = Array.from({ length: 37 }, (_, i) => {
    const z = c.z + i - 18
    return x(riverX(c, z)) + ',' + y(z)
  }).join(' ')
  const river = x(riverX(c, c.z)),
    cart = cartPoint(c)
  const roads = [-10.5, 0, 10.5]
  el.innerHTML = `<svg viewBox="0 0 360 246" aria-hidden="true">
 <rect width="360" height="246" rx="12" fill="#c5d8ae"/>
 <path d="M180 0V246M0 123H360" stroke="#efe4c3" stroke-width="17"/>
 <path d="M48 42H312V204H48Z" fill="none" stroke="#e2cd9f" stroke-width="7"/>
 <polyline stroke="#68b7c5" stroke-width="15" fill="none" points="${water}"/>
 ${roads.map((d) => '<rect x="' + (river - 13) + '" y="' + (y(c.z + d) - 6) + '" width="26" height="12" rx="2" fill="#dfa566" stroke="#946538"/>').join('')}
 <g fill="#72a76e" stroke="#98bf89" stroke-width="4">${[86, 275].flatMap((a) => [95, 151].map((b) => '<circle cx="' + a + '" cy="' + b + '" r="10"/>')).join('')}</g>
 <text x="${x(cart.x)}" y="${y(cart.z) + 5}" text-anchor="middle" fill="#954121" font-size="12" font-weight="bold">果摊</text>
 <text x="${x(cart.x)}" y="${y(c.z + 4.55) + 5}" text-anchor="middle" fill="${c.theme.ink}" font-size="12" font-weight="bold">${c.theme.spot}</text>
 <text x="180" y="129" text-anchor="middle" fill="#614533" font-size="13">广场</text>
 <text x="180" y="235" text-anchor="middle" fill="#614533" font-size="13">街口</text>
 </svg>`
  for (const door of entrances(c)) {
    const b = document.createElement('button')
    b.textContent = shopTypes[door.index]
    b.title = door.address + ' · ' + door.title
    b.setAttribute('aria-label', b.title)
    b.style.left = x(door.x) / 3.6 + '%'
    b.style.top = y(door.z) / 2.46 + '%'
    b.style.background = '#' + door.color.toString(16).padStart(6, '0')
    b.onclick = () => choose(door)
    el.append(b)
  }
  const dot = document.createElement('i')
  dot.style.left = x(player.x) / 3.6 + '%'
  dot.style.top = y(player.z) / 2.46 + '%'
  dot.title = '当前位置'
  el.append(dot)
}
const $ = (id) => document.getElementById(id)
const pitch = [262, 294, 330, 392, 440]
export function streetGuide({
  game,
  open,
  close,
  stop,
  save,
  raw,
  tone,
  toast,
  meet,
  catalog,
  islands,
  explore,
  revisit,
}) {
  const button = $('streetGuide')
  const courts = Object.values(catalog.regions).flatMap((r) => r.courts)
  const records = Object.fromEntries(Object.entries(raw || {}).filter(([, v]) => Number.isFinite(v) && v > 0))
  let active, race
  function album() {
    const saved = courts.filter((c) => records[c.items[0].key])
    open(
      '街区纪念章',
      '追风邮差　/　' + saved.length + ' 枚已收集',
      '<button id="backStreet" class="btn across">返回街区向导</button><div id="stampAlbum"></div>',
    )
    $('backStreet').onclick = journal
    for (const island of islands) {
      const list = saved.filter((c) => c.group.island === island.id)
      const title = document.createElement('h3')
      title.textContent = island.name + '　' + list.length + ' / ' + catalog.regions[island.id].courts.length
      $('stampAlbum').append(title)
      for (const c of list) {
        const b = document.createElement('button')
        b.className = 'place row'
        b.textContent =
          '✦ ' +
          c.address +
          ' · ' +
          c.streetName +
          ' · ' +
          c.group.subName +
          '　' +
          records[c.items[0].key] +
          ' 秒'
        b.title = '回访街区'
        b.onclick = () => {
          close()
          revisit(c)
        }
        $('stampAlbum').append(b)
      }
    }
  }
  function finish() {
    const seconds = Math.max(0.1, Math.round((performance.now() - race.start) / 100) / 10)
    const key = race.court.items[0].key
    records[key] = Math.min(records[key] || Infinity, seconds)
    save(records)
    cancel()
    tone([392, 523, 659, 784, 1047])
    open(
      '明信片已送达',
      '追风邮差　/　街区纪念章',
      '<div class="mailStamp">✦<b></b><span></span></div><p>本次 ' +
        seconds +
        ' 秒　·　个人最佳 ' +
        records[key] +
        ' 秒<br>已收集 ' +
        Object.keys(records).length +
        ' 枚街区纪念章</p><button class="btn primary across" id="streetAgain">再跑一次</button><button class="btn across" id="openAlbum">查看纪念章</button><button class="btn across" id="streetDone">继续逛街</button>',
    )
    document.querySelector('.mailStamp b').textContent = active.group.subName
    document.querySelector('.mailStamp span').textContent = active.districtTitle
    $('streetAgain').onclick = start
    $('openAlbum').onclick = album
    $('streetDone').onclick = close
  }
  function cancel() {
    race = null
    game.race(null)
  }
  function start() {
    close()
    stop()
    game.arrive(active.x, active.z - 9.45)
    race = { court: active, start: performance.now(), index: 0, points: trail(active) }
    game.race(race)
    tone([330, 440, 660])
    toast('穿过金环收信，送到邮局 · 点击右上角目标可带路')
  }
  function update(c) {
    active = c?.group && !game.room ? c : null
    if (race && race.court !== active) cancel()
    button.hidden = !active || game.surveying
    if (!active) return
    if (race) {
      const point = race.points[race.index]
      const range = Math.hypot(point.x - game.pos.x, point.z - game.pos.z)
      if (range < 1.2 && game.altitude < 0.3) {
        if (++race.index === race.points.length) {
          finish()
          return
        }
        tone([pitch[race.index], 660])
      }
      const next = race.points[race.index]
      const text =
        '✉ ' +
        (race.index + 1) +
        '/4 · ' +
        next.name +
        ' ' +
        Math.ceil(Math.hypot(next.x - game.pos.x, next.z - game.pos.z)) +
        'm'
      if (button.textContent !== text) button.textContent = text
      return
    }
    const title = '✦ ' + active.theme.name + ' · 逛街'
    if (button.textContent !== title) button.textContent = title
  }
  function journal() {
    if (!active) return
    const c = active
    const best = records[c.items[0].key]
    open(
      '街区向导',
      c.districtTitle,
      `<h3 id="streetName"></h3>
   <button class="btn across" id="streetFeature" style="background:${c.theme.ink};color:white">${c.theme.name} · ${c.theme.action}　›</button>
   <button id="streetRun" class="btn primary across">✉　追风邮差 · ${best ? '最佳 ' + best + ' 秒' : '开始送信'}</button>
   <p>穿过三道金环，把明信片送回邮局，收集本街纪念章。飞行或离开街区会结束计时。</p>
   <div class="row streetSwitch"><button id="showDirectory" class="btn">街区地图</button><button class="btn" id="openAlbum">纪念章 · ${Object.keys(records).length}</button></div>
   <div class="streetGrid"></div><div id="streetMap" hidden></div><p id="streetTip">点选门牌带路。主馆从入口参观，精选和压轴直达对应展台。</p>`,
    )
    $('streetName').textContent = c.group.subName + '　·　主馆原型『' + entrances(c)[0].landmark + '』'
    $('streetFeature').onclick = () => {
      close()
      explore(c)
    }
    $('streetRun').onclick = start
    const grid = document.querySelector('.streetGrid')
    $('openAlbum').onclick = album
    const choose = (door) => {
      close()
      meet(door, c)
    }
    $('showDirectory').onclick = () => {
      grid.hidden = !grid.hidden
      $('streetMap').hidden = !grid.hidden
      $('showDirectory').textContent = grid.hidden ? '查看门牌' : '街区地图'
      $('streetTip').textContent = grid.hidden
        ? '红点是你的位置。点地图上的店铺即可带路。'
        : '点选门牌带路。主馆从入口参观，精选和压轴直达对应展台。'
      if (grid.hidden) streetMap(c, game.pos, choose)
    }
    for (const door of entrances(c)) {
      const b = document.createElement('button')
      const small = document.createElement('small')
      small.textContent = door.address + ' · ' + door.purpose
      b.style.borderLeftColor = '#' + door.color.toString(16).padStart(6, '0')
      const rank = document.createElement('span')
      rank.textContent = door.rankLabel
      b.append(small, door.ranking, rank)
      if (door.item) b.append(door.item.name)
      b.title = door.title
      b.onclick = () => choose(door)
      grid.append(b)
    }
  }
  function instrument(c, door) {
    const j = Number(c.address.slice(1))
    const notes = [j % 5, (j + 2) % 5, (j + 4) % 5, (j + 1) % 5, (j + 2) % 5]
    open(
      door.title,
      door.address + '　/　街头小乐队',
      '<p>按灯亮的顺序敲响五支音管，为这条街奏一段小曲。</p><div class="streetKeys"></div><p id="musicHint" aria-live="polite"></p><button class="btn across" id="closeChime">回到街上</button>',
    )
    const keys = document.querySelector('.streetKeys')
    let n = 0
    function render() {
      for (const [i, b] of Array.from(keys.children).entries()) b.classList.toggle('next', notes[n] === i)
      $('musicHint').textContent = n === 5 ? '演奏成功！自由试试其他旋律吧。' : '已奏响 ' + n + ' / 5'
    }
    pitch.forEach((hz, i) => {
      const b = document.createElement('button')
      b.textContent = ['宫', '商', '角', '徵', '羽'][i]
      b.onclick = () => {
        tone([hz])
        if (n === 5) return
        if (notes[n] === i) n++
        else n = 0
        render()
      }
      keys.append(b)
    })
    render()
    $('closeChime').onclick = close
  }
  function radar(dot) {
    if (!race) return
    const next = race.points[race.index]
    dot(next.x, next.z, 2.35, '#143444')
    dot(next.x, next.z, 1.73, '#fff584')
  }
  button.onclick = () => {
    if (!race) return journal()
    const target = race.points[race.index]
    stop()
    if (!game.navigate(target.x, target.z)) toast('请靠近小地图上的黄色目标')
  }
  return { update, journal, radar, instrument, meet, running: () => !!race }
}

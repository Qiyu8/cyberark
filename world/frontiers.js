import { curtain } from './passage.js'
import { vista } from './vistas.js'
const routes = {
  trail: ['五岛遗珍', '按线索寻找三道铭文，解开街区宝箱。', '前往寻宝'],
  dive: ['深海渔猎', '追随蓝鲸和鲸鲨，收集珍稀鱼类，布置私人水族馆。', '下潜'],
  skies: ['驭龙云海', '驭龙或御剑穿越浮岛，点亮灯塔，寻找来自天外的访客。', '起飞'],
}
export function travelRecord(raw) {
  const record = {}
  for (const id of [...Object.keys(routes), 'market']) {
    const v = raw?.[id]
    record[id] = v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  }
  return record
}
export function milestones({ trail, dive, skies }) {
  const count = (v) => (Array.isArray(v) ? new Set(v).size : 0)
  return {
    trail: { score: '遗珍 ' + count(trail.relics) + ' / 5', done: count(trail.relics) >= 5 },
    dive: {
      score: '鱼种 ' + count(dive.species) + ' / 56　捕获 ' + (Number(dive.total) || 0),
      done: !!dive.relic,
    },
    skies: { score: '灯塔 ' + count(skies.beacons) + ' / 3', done: !!skies.crown },
  }
}
export function nextTrail(courts, trails = {}) {
  const pending = courts.filter((c) => trails?.[c.address] > 0 && trails[c.address] < 4)
  return (
    pending.sort((a, b) => trails[b.address] - trails[a.address])[0] ||
    courts.find((c) => trails?.[c.address] !== 4) ||
    courts[0]
  )
}
export function createFrontiers({
  record,
  save,
  stop,
  toast,
  trail,
  canTravel,
  destinations,
  exchange,
  passageShot,
}) {
  const dialog = document.getElementById('frontiers')
  const trigger = document.getElementById('voyage')
  let cleanup,
    session = 0,
    active
  let shot,
    returning = false
  async function returnHome(reason) {
    if (returning || !active) return
    if (!shot && reason !== 'surface' && reason !== 'descent') return exit()
    returning = true
    const ticket = session
    const veil = curtain(dialog, active, true)
    try {
      if (!(await veil.cover()) || session !== ticket) return
      cleanup?.()
      cleanup = null
      dialog.classList.add('crossing')
      dialog.querySelector('.realmRoot')?.remove()
      await veil.reveal(shot)
    } finally {
      if (session === ticket) exit()
    }
  }
  function exit() {
    if (!dialog.open) return
    session++
    try {
      cleanup?.()
    } finally {
      returning = false
      shot = null
      dialog.classList.remove('crossing')
      cleanup = null
      dialog.close()
      dialog.replaceChildren()
      stop()
      if (active) {
        save()
        const item = milestones(record)[active]
        toast('已返回群岛 · ' + item.score + (item.done ? ' · 远征完成' : ''))
      }
      active = null
      trigger.blur()
    }
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    exit()
  }
  dialog.onclick = (e) => {
    if (e.target === dialog && !active) exit()
  }
  function begin(id) {
    if (!canTravel()) return
    stop()
    dialog.classList.toggle('realm', !!id)
    if (!dialog.open) dialog.showModal()
    dialog.focus()
    return true
  }
  function menu() {
    if (!begin()) return
    const progress = milestones(record)
    dialog.innerHTML = `<section class="voyageMenu">
    <button class="voyageClose" aria-label="关闭远征">×</button>
    <small>文明群岛　/　探险家航志</small><h2>海陆空远征</h2>
    <div class="voyageGrid">${Object.entries(routes)
      .map(
        ([id, [name, desc, action]]) => `
      <button data-route="${id}">${vista(id)}<span class="routeScore">${progress[id].done ? '✦ 已完成' : progress[id].score}</span>
      <strong>${name}</strong><span class="routeDescription">${desc}</span><span class="routeGo">${action}　→</span></button>`,
      )
      .join('')}</div>
    <div class="trailPorts" aria-label="各岛寻宝进度"></div>
    <button class="voyageMarket">三界集市 <span></span> ›</button>
    <footer>完成 ${Object.values(progress).filter((p) => p.done).length} / 3　·　集齐五岛遗珍、海底秘宝和星冠</footer></section>`
    const trade = dialog.querySelector('.voyageMarket')
    const { land, sea, sky } = record.market.stock
    trade.querySelector('span').textContent = '陆晶 ' + land + '　海珠 ' + sea + '　星砂 ' + sky
    trade.onclick = () => {
      exit()
      exchange.open()
    }
    const ports = dialog.querySelector('.trailPorts')
    for (const { c, name, relic } of destinations()) {
      const btn = document.createElement('button')
      const owned = Array.isArray(record.trail.relics) && record.trail.relics.includes(c.island)
      const n = record.trail.trails?.[c.address]
      const status = n > 0 && n < 4 ? '续玩 ' + c.address : owned ? '✓ ' + relic : '寻找' + relic
      btn.textContent = name
      const label = document.createElement('span')
      label.textContent = status
      btn.title = '前往' + c.districtTitle
      btn.append(label)
      btn.onclick = () => {
        exit()
        trail(c)
      }
      ports.append(btn)
    }
    dialog.querySelector('.voyageClose').onclick = exit
    for (const b of dialog.querySelectorAll('[data-route]')) b.onclick = () => launch(b.dataset.route)
  }
  const imports = {}
  function prepare(id) {
    if (!imports[id])
      imports[id] = (id === 'dive' ? import('./dive.js') : import('./skies.js')).catch((error) => {
        delete imports[id]
        throw error
      })
    return imports[id]
  }
  async function launch(id, passage = false) {
    if (id === 'trail') {
      if (!canTravel()) return
      exit()
      return trail()
    }
    if (!['dive', 'skies'].includes(id) || !begin(id)) return
    const ticket = ++session
    const root = document.createElement('div')
    root.className = 'realmRoot'
    try {
      let veil
      if (passage || id === 'skies') {
        dialog.classList.add('crossing')
        dialog.replaceChildren()
        shot = passage ? passageShot(id) : null
        veil = curtain(dialog, id)
      } else {
        dialog.innerHTML = '<button class="realmWait">正在前往' + routes[id][0] + '…　取消</button>'
        dialog.firstChild.onclick = exit
      }
      const [module] = await Promise.all([prepare(id), veil?.cover(shot)])
      if (ticket !== session) return
      const init = id === 'dive' ? module.startDive : module.startSkies
      if (veil) dialog.prepend(root)
      else dialog.replaceChildren(root)
      active = id
      const release = await init({
        root,
        exit: returnHome,
        state: record[id],
        save,
        passage,
        equipment: exchange.equipment(),
        earn: (kind, n) => exchange.earn(kind, n),
      })
      if (ticket !== session) release?.()
      else {
        cleanup = release
        if (veil) {
          await veil.reveal()
          if (ticket === session && !returning) dialog.classList.remove('crossing')
        }
      }
    } catch (error) {
      if (ticket !== session) return
      console.error(error)
      active = null
      exit()
      toast('暂时无法进入' + routes[id][0] + '，请稍后重试')
    }
  }
  trigger.onclick = menu
  return {
    menu,
    preload(id) {
      prepare(id).catch(() => {})
    },
    launch,
    exit,
    get open() {
      return dialog.open
    },
  }
}

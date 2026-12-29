import { commissions, itemLabels, workshops } from './hall-quests.js'
import { ringAt } from './star-lock.js'
import { createQuests } from './quest-core.js'
import { storyDialogue } from './story-npc.js'

const contract = {
  id: 'dial',
  title: '星盘的回声',
  steps: [
    { event: 'accept', text: '和世界名画第一厅的修复师林岚交谈', log: '林岚委托我重新校准星盘。' },
    {
      event: 'trace',
      text: '在《星夜》展台拓印星盘图纸',
      give: { chart: 1 },
      log: '从画框背面拓下了一张星盘图纸。',
    },
    {
      event: 'unlock',
      text: '按画中的方位转动宝匣的三道环',
      need: { chart: 1 },
      give: { star: 1 },
      log: '星盘开启，取出了失落的星芯。',
    },
    {
      event: 'deliver',
      text: '将星芯交给林岚，领取徽章',
      take: { star: 1 },
      give: { badge: 1 },
      log: '星芯已归还，获赠「星盘守望者」徽章。',
    },
  ],
}
const compass = ['北', '东', '南', '西']
const rings = ['外环 · 月亮', '中环 · 柏树', '内环 · 村庄']
const objects = { ...itemLabels, chart: '星盘图纸', star: '星芯', badge: '星盘守望者 · 徽章' }
export function expedition(raw) {
  const q = createQuests([contract, ...commissions], raw?.quests)
  const puzzles = Object.fromEntries(commissions.map(({ id }) => [id, raw?.puzzles?.[id]]))
  const status = () => q.status(contract.id)
  const stage = () => ['offer', 'seek', 'align', 'return', 'done'][status().index]
  const opened = () => status().index >= 3
  const answer = [1, 3, 2]
  const angles = opened()
    ? answer.slice()
    : rings.map((_, i) => (compass[raw?.rings?.[i]] && Number.isInteger(raw.rings[i]) ? raw.rings[i] : 0))
  function advance(event) {
    if (event === 'unlock' && !angles.every((v, i) => v === answer[i])) return false
    return q.fire(contract.id, event)
  }
  return {
    advance,
    status,
    stage,
    opened,
    bag: q.bag,
    engine: q,
    puzzles,
    lock: () => ({ rings: angles.slice(), opened: opened() }),
    snapshot: () => ({ quests: q.snapshot(), rings: angles.slice(), puzzles: { ...puzzles } }),
    turn(i) {
      if (stage() !== 'align' || !Number.isInteger(i) || i < 0 || i >= 3) return false
      angles[i] = (angles[i] + 1) % 4
      return advance('unlock')
    },
  }
}
const $ = (id) => document.getElementById(id)
const drawing =
  '<div class="starDrawing"><img src="world/plates/gallery-0.jpg" alt="星夜，月在右上，柏树在左，村庄在下"><span>北 ↑</span></div>'
export function questBook({
  game,
  catalog,
  raw,
  persist,
  open,
  close,
  stop,
  tone,
  mystery,
  visit,
  enterGallery,
  oldState,
}) {
  const painting = [...catalog.byKey.values()].find(
    (e) => e.name === '星夜 The Starry Night' && e.subName.startsWith('世界名画'),
  )
  if (!painting) return
  const hall = painting.court
  const mission = expedition(raw)
  const { status, stage, opened } = mission
  const controls = $('dialControls')
  const tours = workshops({
    game,
    catalog,
    engine: mission.engine,
    puzzles: mission.puzzles,
    save,
    open,
    close,
    stop,
    visit,
    enterGallery,
    tone,
    controls,
  })
  const actors = [
    { key: 'restorer', title: '修复师 · 林岚', talk: true, tag: $('restorerTag'), height: 2.5 },
    { key: 'astrolabe', title: '星盘宝匣', tag: $('dialTag'), height: 2.8 },
  ]
  function sync() {
    game.setLock(mission.lock())
    $('adventure').hidden = false
    const active = [contract, ...commissions].filter(({ id }) => {
      const state = mission.engine.status(id)
      return state.started && !state.done
    }).length
    $('adventure').textContent = '✦ 冒险手记' + (active ? ' · ' + active : '')
  }
  function save() {
    sync()
    persist(mission.snapshot())
  }
  function advance(event) {
    if (!mission.advance(event)) return false
    save()
    tone(event === 'deliver' ? [523, 659, 784] : [440, 554, 659])
    return true
  }
  function journal() {
    const s = status()
    const previous = oldState()
    const bag = Object.keys(mission.bag())
      .filter((id) => mission.bag()[id] > 0)
      .map((id) => objects[id])
    if (previous.done) bag.push('星夜修复师 · 纪念章')
    open(
      '冒险手记',
      '文明群岛　/　展馆委托',
      `
    <section class="routeList">${tours.cards()}
    <button id="starRoute" class="questRoute"><small>星盘的回声　·　${s.done ? '已完成' : s.index + ' / 4'}</small><strong>${s.step?.text || '回访修复师林岚'}</strong></button>
    <button id="artRoute" class="questRoute"><small>失落的星光　·　${previous.done ? '已完成' : previous.step + ' / 3'}</small><strong>${previous.done ? '回看修复的《星夜》' : previous.step === 3 ? '重拼星夜' : '翻阅寻画手记'}</strong></button>
    </section><h3>随身背包</h3>
    <div class="starBag">${bag.map((x) => '<span>✦ ' + x + '</span>').join('') || '尚未获得道具'}</div>
    ${mission.bag().chart ? '<details class="starNotes"><summary>展开星盘图纸</summary>' + drawing + '外环找月亮，中环找柏树，内环找村庄。画面上方为北。</details>' : ''}
    ${tours.logs()}
    ${s.log.length ? '<details class="starNotes"><summary>委托记录</summary><ol>' + s.log.map((x) => '<li>' + x + '</li>').join('') + '</ol></details>' : ''}`,
    )
    for (const card of document.querySelectorAll('[data-route]'))
      card.onclick = () => tours.travel(tours.find(card.dataset.route))
    $('artRoute').onclick = mystery.journal
    $('starRoute').onclick = travel
  }
  function travel(id) {
    if (typeof id === 'string' && tours.find(id)) return tours.travel(tours.find(id))
    close()
    if (stage() === 'seek') return visit(painting, true)
    if (game.room !== hall) enterGallery(painting)
    const actor = actors[stage() === 'align' ? 1 : 0]
    const point = actor.talk ? game.restorer : game.lock
    if (!point) return
    if (actor.talk) game.arrive(hall.x, hall.z - 15.15, Math.PI, hall)
    else game.arrive(point.x, point.z - 2.1, Math.PI, hall)
    game.update(performance.now() / 1000, 0, { x: 0, y: 0, run: false })
    interact(actor)
  }
  function interact(actor) {
    if (tours.current()) return tours.interact(actor.talk)
    stop()
    if (actor.talk) {
      storyDialogue({
        open,
        stage: stage(),
        close,
        travel,
        accept() {
          return advance('accept')
        },
        claim() {
          return advance('deliver')
        },
      })
      return
    }
    if (!mission.bag().chart) {
      open(
        '沉睡的宝匣',
        '黄铜铭文',
        '<p>「当夜空落在画布上，请借一双画家的眼睛。」三道铜环纹丝不动。</p><button class="btn primary across" id="dialLead">' +
          (stage() === 'offer' ? '去找林岚' : '前往《星夜》') +
          '</button>',
      )
      $('dialLead').onclick = travel
      return
    }
    close()
    game.focusLock(true)
    document.body.classList.add('dialView')
    renderDial()
    controls.showModal()
  }
  function renderDial() {
    controls.innerHTML = `<button id="dialExit" aria-label="退出星盘">×</button>${
      opened()
        ? '<strong>✦　星盘已开启</strong><p>' +
          (stage() === 'return' ? '星芯已放入背包。' : '星芯已交还，星盘重新开始运转。') +
          '</p><button class="btn primary across" id="dialBack">去见林岚</button>'
        : drawing +
          '<strong>星盘图纸　·　上北下南</strong><p>按景物方位，点铜环或下方按钮顺时针转动。</p><div class="ringRow">' +
          rings.map((r, i) => '<button data-ring="' + i + '">' + r + '<b></b></button>').join('') +
          '</div>'
    }`
    $('dialExit').onclick = () => controls.close()
    if (opened()) {
      $('dialBack').onclick = () => {
        controls.close()
        travel()
      }
      return
    }
    function directions() {
      controls
        .querySelectorAll('[data-ring] b')
        .forEach((el, i) => (el.textContent = '↻ ' + compass[mission.lock().rings[i]]))
    }
    directions()
    controls.querySelectorAll('[data-ring]').forEach(
      (b, i) =>
        (b.onclick = () => {
          const won = mission.turn(i)
          save()
          tone(won ? [392, 494, 587, 784, 988] : [330 + 110 * i])
          if (won) renderDial()
          else directions()
        }),
    )
  }
  controls.onclick = (event) => {
    if (controls.dataset.hall || event.target !== controls || opened() || !game.lock) return
    const { clientX: x, clientY: y } = event
    const rect = controls.getBoundingClientRect()
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return
    const i = ringAt(game.lock, game.screen, x, y)
    if (i >= 0) controls.querySelector('[data-ring="' + i + '"]').click()
  }
  controls.onclose = () => {
    tours.dispose()
    game.focusLock(false)
    document.body.classList.remove('dialView')
  }
  function attach(e) {
    tours.attach(e)
    if (e !== painting || stage() !== 'seek') return
    $('itemIntro').insertAdjacentHTML(
      'afterend',
      '<button class="btn primary across" id="traceChart">✦　拓印画框背面的图纸</button>',
    )
    $('traceChart').onclick = () => {
      advance('trace')
      open(
        '获得星盘图纸',
        '背包　/　修复师的委托',
        drawing +
          '<p>图纸的上方是北。外环对应月亮，中环对应柏树，内环对应村庄。记住它们相对画面中央的方位。</p><button class="btn primary across" id="dialGo">前往星盘宝匣</button><button class="btn across" id="dialWalk">自己去找</button>',
      )
      $('dialGo').onclick = travel
      $('dialWalk').onclick = close
    }
  }
  function markers(rects, hud, near, distance, approach) {
    const q = tours.current()?.quest
    if (!q && game.room !== hall) return near
    for (const actor of actors) {
      const el = actor.tag
      const p = actor.talk ? game.restorer : game.lock
      el.hidden = true
      if (!p) continue
      const key = (q?.id || 'dial') + (actor.talk ? '-npc' : '-lock')
      if (actor.key !== key) {
        actor.key = key
        actor.title = actor.talk ? (q ? q.role + ' · ' + q.npc : '修复师 · 林岚') : q?.machine || '星盘宝匣'
        el.textContent = (actor.talk ? '✦ ' : '✧ ') + actor.title
      }
      actor.x = p.x
      actor.z = p.z
      const d = distance(actor)
      if (d < 2.5 && (!near || d < distance(near))) near = actor
      const spot = game.screen(actor.x, actor.height, actor.z)
      if (
        d > 17 ||
        spot.behind ||
        spot.x < 77 ||
        spot.x > innerWidth - 77 ||
        spot.y < 108 ||
        spot.y > innerHeight * 0.77 ||
        (spot.x < hud.right + 72 && spot.y < hud.bottom + 40) ||
        rects.some((q) => Math.abs(q.x - spot.x) < 140 && Math.abs(q.y - spot.y) < 54)
      )
        continue
      rects.push(spot)
      el.hidden = false
      el.style.left = spot.x + 'px'
      el.style.top = spot.y + 'px'
      el.onclick = () => approach(actor)
    }
    return near
  }
  function radar(dot) {
    if (game.room !== hall && !tours.current()) return
    for (const p of [game.restorer, game.lock]) if (p) dot(p.x, p.z, 1.45, '#56fff2')
  }
  sync()
  $('adventure').onclick = journal
  return { journal, travel, markers, attach, interact, radar, has: (key) => !!tours.find(key) }
}

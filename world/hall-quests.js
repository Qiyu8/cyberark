import melody from './melody-quest.js'
import optics from './optics-quest.js'
import chronicle from './chronicle-quest.js'

const halls = { melody: '音乐馆', optics: '科学馆', chronicle: '历史馆' }
const motif = Object.fromEntries(
  Object.entries({
    melody: 'M10 23V8l16-4v16M10 12l16-4M10 23a4 3 0 1 1-8 0a4 3 0 1 1 8 0M26 20a4 3 0 1 1-8 0a4 3 0 1 1 8 0',
    optics: 'M3 26L16 4l13 22ZM1 17h12l7 1 11 4M20 18l11-1M20 18l11 10',
    chronicle: 'M6 3h20M6 29h20M8 3v4q0 5 7 9-7 4-7 9v4M24 3v4q0 5-7 9 7 4 7 9v4M10 10h12M10 27l6-5 6 5Z',
  }).map(([id, path]) => [
    id,
    '<svg width="48" height="48" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="' +
      path +
      '"/></svg>',
  ]),
)
export const routes = [melody, optics, chronicle]
export const itemLabels = {}
export const commissions = routes.map((q) => {
  const { id, title, npc, clue, prize, badge, machine } = q
  itemLabels[id + 'Clue'] = clue
  itemLabels[id + 'Prize'] = prize
  itemLabels[id + 'Badge'] = badge + ' · 徽章'
  const evidence = { [id + 'Clue']: 1 },
    artifact = { [id + 'Prize']: 1 }
  return {
    id,
    title,
    steps: [
      { event: 'accept', text: '拜访' + q.role + npc, log: npc + '委托我重启' + machine + '。' },
      { event: 'find', text: '寻找' + clue, give: evidence, log: '已获得' + clue + '。' },
      {
        event: 'solve',
        text: '操作' + machine,
        need: evidence,
        give: artifact,
        log: '解开机关，得到' + prize + '。',
      },
      {
        event: 'claim',
        text: '把' + prize + '交给' + npc,
        take: artifact,
        give: { [id + 'Badge']: 1 },
        log: '获得「' + badge + '」徽章。',
      },
    ],
  }
})
const $ = (id) => document.getElementById(id)
export function workshops({
  game,
  catalog,
  engine,
  puzzles,
  save,
  open,
  close,
  stop,
  visit,
  enterGallery,
  tone,
  controls,
}) {
  const all = [...catalog.byKey.values()]
  const available = []
  let cleanup
  for (const quest of routes) {
    const e = all.find(quest.match)
    if (!e) continue
    const { id } = quest
    const status = () => engine.status(id)
    const state = () => ({
      opened: engine.has(id + 'Prize') || engine.has(id + 'Badge'),
      puzzle: puzzles[id],
    })
    const route = { quest, e, status, state }
    available.push(route)
    game.workshops.set(e.court, route)
  }
  const current = () => game.workshops.get(game.room)
  function update(route, event) {
    if (!engine.fire(route.quest.id, event)) return false
    save()
    tone(event === 'claim' ? [392, 523, 659, 784, 1047] : event === 'solve' ? [523, 659, 784] : [440, 554])
    return true
  }
  function travel(route) {
    const { e, status } = route
    close()
    if (status().index === 1) return visit(e, true)
    if (game.room !== e.court) enterGallery(e)
    const talk = status().index !== 2
    const { x, z } = e.court
    game.arrive(x, z - (talk ? 15.15 : 2.15), Math.PI, e.court)
    game.update(performance.now() / 1000, 0, { x: 0, y: 0, run: false })
    interact(talk)
  }
  function dialogue(route, help = false) {
    const { quest: q, e, status } = route
    const i = status().index
    const text = [
      q.offer,
      '展台里的线索应该还在。找到「' + e.name + '」，把' + q.clue + '带到' + q.machine + '前。',
      q.hint,
      '你找到了' + q.prize + '！交给我，就能完成这次委托。',
      q.success,
    ][i]
    const actions = [
      '接受委托',
      '前往展台',
      '操作' + q.machine,
      '交还' + q.prize + '，领取徽章',
      '查看冒险手记',
    ]
    open(
      q.npc,
      halls[q.id] + '　/　' + q.role,
      `
      <div class="missionBanner ${q.id}"><b>${motif[q.id]}</b><strong>${q.title}</strong><span>${e.subName} · 第 ${e.court.part} 厅</span></div>
      <p>${help ? q.hint : text}</p>
      ${i === 4 ? '<div class="starBag"><span>✦ ' + q.badge + ' · 徽章</span></div>' : ''}
      <button class="btn primary across" id="commissionNext">${actions[i]}</button>
      ${i < 2 ? '<button id="commissionHelp" class="btn across">' + (help ? '回到委托' : '怎样操作机关？') + '</button>' : ''}
      <button class="btn across" id="commissionLeave">${i === 1 || i === 2 ? '我自己去找' : '留在展厅'}</button>`,
    )
    $('commissionNext').onclick = () => {
      if (i === 0 || i === 3) {
        if (update(route, i === 0 ? 'accept' : 'claim')) dialogue(route)
      } else if (i === 4) $('adventure').click()
      else travel(route)
    }
    if (i < 2) $('commissionHelp').onclick = () => dialogue(route, !help)
    $('commissionLeave').onclick = close
  }
  function attach(e) {
    const route = available.find((r) => r.e === e)
    if (!route || route.status().index !== 1) return
    const q = route.quest
    $('itemIntro').insertAdjacentHTML(
      'afterend',
      '<button class="btn primary across" id="collectClue">✦　取出' + q.clue + '</button>',
    )
    $('collectClue').onclick = () => {
      if (!update(route, 'find')) return
      open(
        q.clue,
        halls[q.id] + '　/　已放入背包',
        '<p>' +
          q.discovery +
          '</p><div class="lostNote">' +
          q.hint +
          '</div><button class="btn primary across" id="tryMachine">前往' +
          q.machine +
          '</button><button class="btn across" id="freeWalk">自己去展厅中央寻找</button>',
      )
      $('tryMachine').onclick = () => travel(route)
      $('freeWalk').onclick = close
    }
  }
  function interact(talk) {
    const route = current()
    if (!route) return
    stop()
    const { quest: q, status } = route
    if (talk) return dialogue(route)
    if (status().index < 2) {
      open(
        q.machine,
        q.title,
        '<p>还缺少' +
          q.clue +
          '。' +
          (status().index ? '去「' + route.e.name + '」展台看看。' : '去入口问问' + q.npc + '吧。') +
          '</p><button class="btn primary across" id="findLead">前往调查</button>',
      )
      $('findLead').onclick = () => travel(route)
      return
    }
    close()
    game.focusLock(true)
    document.body.classList.add('dialView')
    controls.dataset.hall = q.id
    controls.setAttribute('aria-label', q.machine)
    controls.innerHTML =
      '<button id="dialExit" aria-label="退出机关">×</button><div id="machineControls"></div>'
    $('dialExit').onclick = () => controls.close()
    const root = $('machineControls')
    controls.showModal()
    const complete = () => {
      root.innerHTML =
        '<strong>✦　' +
        q.title +
        ' · 机关已解开</strong><p>' +
        (status().done ? q.success : q.prize + '已存入背包。') +
        '</p><button class="btn primary across" id="returnKeeper">回访' +
        q.npc +
        '</button>'
      $('returnKeeper').onclick = () => {
        controls.close()
        travel(route)
      }
    }
    if (route.state().opened) return complete()
    const active = () => controls.open && root.isConnected && current() === route && status().index === 2
    cleanup = q.mount({
      root,
      model: game.apparatus,
      raw: puzzles[q.id],
      tone,
      save(value) {
        if (active()) {
          puzzles[q.id] = value
          save()
        }
      },
      win() {
        if (active() && update(route, 'solve')) {
          cleanup?.()
          cleanup = null
          complete()
        }
      },
    })
  }
  function dispose() {
    cleanup?.()
    cleanup = null
    delete controls.dataset.hall
    controls.setAttribute('aria-label', '操作星盘')
  }
  function cards() {
    return available
      .map(({ quest: q, status }) => {
        const s = status()
        return `<button data-route="${q.id}" class="questRoute ${q.id}"><small>${halls[q.id]}　·　${s.done ? '已完成' : s.index + ' / 4'}</small><strong>${q.title}</strong><span>${s.step?.text || '回访' + q.npc}</span><b>${motif[q.id]}</b></button>`
      })
      .join('')
  }
  function logs() {
    return available
      .map(({ quest: q, status }) => {
        const s = status()
        return s.started
          ? `<details class="starNotes"><summary>${q.title} · 委托记录</summary><ol>${s.log.map((x) => '<li>' + x + '</li>').join('')}</ol>${s.index >= 2 ? q.discovery + ' ' + q.hint : ''}</details>`
          : ''
      })
      .join('')
  }
  const find = (id) => available.find((r) => r.quest.id === id)
  return { current, find, dispose, cards, logs, travel, attach, interact }
}

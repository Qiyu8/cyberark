import { spirits, spiritById } from './spirit-data.js'
import { duel, gyms, intent, moves, resolve, settle } from './arena-rules.js'
import { gymFlag, arenaView } from './arena-view.js'

const el = (tag, cls, txt) => {
  const node = document.createElement(tag)
  node.className = cls
  if (txt !== undefined) node.textContent = txt
  return node
}
export function createArenas({ game, state, save, progress, tone }) {
  const flag = gymFlag(game.scene)
  const pin = el('button', 'gymPin')
  pin.hidden = true
  document.body.append(pin)
  const ui = el('dialog', 'gymModal')
  ui.setAttribute('aria-labelledby', 'dojoTitle')
  document.body.append(ui)
  ui.innerHTML = `<div class="gymHeading"><div><small>文明精灵　/　五岛联赛</small><h2 id="dojoTitle">五大道馆</h2></div><strong></strong><button class="gymClose" aria-label="关闭道馆" autofocus>×</button></div>
 <div class="gymTabs"></div>
 <section class="gymStage"><div class="gymHUD left"></div><div class="gymHUD right"></div><div class="gymNotice" role="status"></div></section>
 <div class="gymTools"></div>`
  const $ = (s) => ui.querySelector(s)
  let gym = gyms[0],
    hero,
    foe,
    model,
    dueling,
    lock,
    timer,
    award,
    practice
  let near = false
  function update(ctx) {
    const g = ctx && gyms.find((x) => x.id === ctx.island)
    const show = !!g && !ctx.c && ctx.p.z < 26 && ctx.altitude < 12 && !ui.open
    flag.node.visible = show
    near = show && Math.hypot(ctx.p.x - 2.9, ctx.p.z - 7.8) < 5
    if (!show) {
      pin.hidden = true
      return
    }
    const y = game.elevationAt?.(2.9, 7.8) ?? 0
    flag.node.position.set(2.9, y, 7.8)
    flag.update(g, ctx.time, state.badges.includes(g.id))
    if (near && !ctx.altitude) {
      const p = game.screen(2.9, 2.72, 7.8)
      if (!p.behind && p.x > 72 && p.x < innerWidth - 72 && p.y > 166 && p.y < innerHeight - 108) {
        pin.style.left = Math.round(p.x) + 'px'
        pin.style.top = Math.round(p.y) + 'px'
        const title = 'Y · ' + g.name + '道馆'
        if (pin.textContent !== title) pin.textContent = title
        pin.hidden = false
        return
      }
    }
    pin.hidden = true
  }
  function clear() {
    clearTimeout(timer)
    lock = false
    model?.dispose()
    model = null
    dueling = null
  }
  function close() {
    clear()
    ui.close()
  }
  ui.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  $('.gymClose').onclick = close
  function open() {
    if (ui.open) return
    gym = gyms.find((g) => g.id === game.currentIsland?.()) || gyms[0]
    hero = spiritById(state.active) || spirits.find((s) => state.owned[s.id]) || spirits[0]
    ui.showModal()
    model = arenaView($('.gymStage'))
    home()
  }
  pin.onclick = () => progress.open('arenas')
  function slot() {
    const s = state.owned[hero.id]?.skill
    return ['heal', 'focus', 'nova'].includes(s) ? s : 'heal'
  }
  function preview(training = false) {
    return duel(gym, hero, progress.level(hero.id) || 1, !!state.owned[hero.id]?.evolved, training, slot())
  }
  function heading() {
    $('.gymHeading strong').textContent =
      state.badges.length === 5 ? '✦ 五岛冠军' : '徽章 ' + state.badges.length + ' / 5'
    $('#dojoTitle').textContent = gym.name + '道馆'
    const tabs = $('.gymTabs')
    tabs.replaceChildren()
    for (const g of gyms) {
      const got = state.badges.includes(g.id)
      const b = el('button', g === gym ? 'selected' : '')
      b.setAttribute('aria-pressed', String(g === gym))
      b.disabled = !!dueling
      b.innerHTML =
        '<i style="--t:#' +
        g.color.toString(16).padStart(6, '0') +
        '">' +
        g.crest +
        '</i><span>' +
        g.name +
        '<small>' +
        (got ? '✓ 已获章' : '推荐 Lv.' + g.level) +
        '</small></span>'
      b.title = g.city + ' · ' + g.name + '徽章'
      b.onclick = () => {
        gym = g
        home()
      }
      tabs.append(b)
    }
  }
  function bars(b) {
    const h = state.owned[hero.id]
    const name = h ? progress.name(hero.id) : hero.name
    for (const [target, title, hp, total] of [
      ['left', name + ' · ' + (h ? 'Lv.' + b.level : '试用'), b.hero, b.max],
      [
        'right',
        (b.training ? foe.name : foe.form) + ' · ' + (b.training ? '陪练' : '守护者'),
        b.foe,
        b.total,
      ],
    ]) {
      const node = $('.gymHUD.' + target)
      node.innerHTML =
        '<b>' +
        title +
        '</b><div><i style="width:' +
        (100 * hp) / total +
        '%"></i></div><small>' +
        hp +
        ' / ' +
        total +
        '</small>'
    }
  }
  function notice(msg) {
    $('.gymNotice').textContent = msg
  }
  function stage(training) {
    foe = spiritById(gym.id + '-3')
    if (foe === hero) foe = spiritById(gym.id + '-2')
    model.change(hero, !!state.owned[hero.id]?.evolved, foe, !training, gym)
  }
  function home(msg) {
    dueling = null
    clearTimeout(timer)
    lock = false
    heading()
    stage(false)
    bars(preview())
    notice(msg || gym.city + ' · ' + gym.name + '徽章')
    const tools = $('.gymTools')
    const own = state.owned[hero.id]
    const lv = progress.level(hero.id)
    tools.innerHTML = `<p class="gymRule">${gym.rule}</p>${
      own
        ? `
   <div class="gymSetup"><label>出战精灵<select class="gymPick" aria-label="出战精灵"></select></label>
   <label>第四技能<select class="gymSlot" aria-label="第四技能"><option value="heal">回春 · 恢复体力</option><option value="focus">凝神 · 灵力 +3</option><option value="nova" ${own.evolved ? '' : 'disabled'}>觉醒星爆 · ${own.evolved ? '强力穿盾' : '进化解锁'}</option></select></label>
   <button class="gymEvolve" ${lv < 3 || own.evolved ? 'disabled' : ''}>${own.evolved ? '✦ 已进化' : lv < 3 ? 'Lv.3 进化' : '进化为' + hero.form}</button></div>
   <p class="gymXp">${hero.element}系　·　${moves(preview())[2].name}　·　${lv === 20 ? '已满级' : '距升级还需 ' + (30 - (own.xp % 30)) + ' 经验'}</p>`
        : '<p class="gymXp">还没有精灵？可以试用星眸小鸮练习，捕获自己的伙伴后再争夺徽章。</p>'
    }
   <div class="gymActions"><button class="gymTrain">${own ? '训练赛 · 胜得 30 经验' : '免费试练'}</button><button class="gymGo">${own ? '挑战守护者' : '去精灵图鉴'}　›</button></div>`
    $('.gymTrain').onclick = () => start(true)
    $('.gymGo').onclick = () => {
      if (own) start(false)
      else {
        close()
        progress.open('spirits')
      }
    }
    if (!own) return
    const pick = $('.gymPick')
    for (const s of spirits)
      if (state.owned[s.id]) pick.add(new Option(progress.name(s.id) + '　Lv.' + progress.level(s.id), s.id))
    pick.value = hero.id
    pick.onchange = () => {
      hero = spiritById(pick.value)
      home()
    }
    const choose = $('.gymSlot')
    choose.value = slot()
    choose.onchange = () => {
      own.skill = choose.value
      save()
      notice('已装备 · ' + moves(preview())[3].name)
    }
    $('.gymEvolve').onclick = () => {
      if (!progress.evolve(hero.id)) return
      own.skill = 'nova'
      save()
      home('✦ ' + hero.name + ' 进化为 ' + hero.form + ' · 觉醒星爆已装备')
      $('.gymStage').animate([{ filter: 'brightness(2.8)' }, { filter: 'brightness(1)' }], { duration: 850 })
      tone([392, 494, 587, 784, 988])
    }
  }
  function start(training) {
    practice = training
    dueling = preview(training)
    heading()
    stage(training)
    award = null
    battle('观察对方意图，格挡重击后再反攻')
    tone([330, 440, 659])
  }
  function battle(message) {
    const b = dueling
    bars(b)
    notice(message)
    const tools = $('.gymTools')
    if (b.result) {
      const win = b.result === 'win'
      tools.innerHTML = `<div class="gymResult"><h3>${win ? '✦ 挑战成功' : b.turn === 30 ? '回合耗尽' : '惜败 · 调整技能再战'}</h3>
     <p>${award?.badge ? '获得' + gym.name + '徽章　' : ''}${award ? progress.name(hero.id) + '　经验 +' + award.xp + '　Lv.' + progress.level(hero.id) : '试练结束 · 捕获精灵后可以积累经验'}</p></div>
     <div class="gymActions"><button class="gymAgain">再战一场</button><button class="gymGo">返回道馆　›</button></div>`
      $('.gymAgain').onclick = () => start(practice)
      $('.gymGo').onclick = () => home()
      return
    }
    tools.innerHTML = `<div class="gymTurn"><b>回合 ${b.turn}/30</b><span>对方将用 ${intent(b).label}</span><button class="gymRetreat">撤退</button></div>
    <div class="gymPower">灵力　${'◆'.repeat(b.energy) + '◇'.repeat(4 - b.energy)}　·　${b.element}系</div>
    <div class="gymSkills"></div>`
    $('.gymRetreat').onclick = () => home('已撤退，不消耗体力')
    moves(b).forEach((m, i) => {
      const btn = el('button', '')
      btn.innerHTML =
        '<b>' +
        (i + 1) +
        '　' +
        m.name +
        '</b>' +
        (m.cost > 0 ? '<em>耗 ' + m.cost + '</em>' : '') +
        '<small>' +
        m.hint +
        '</small>'
      btn.disabled = m.disabled || lock
      btn.onclick = () => act(i)
      $('.gymSkills').append(btn)
    })
  }
  function act(i) {
    const b = dueling
    if (lock || !b || b.result) return
    const r = resolve(b, i)
    if (!r) return
    lock = true
    model.attack(r)
    const parts = [r.skill]
    if (r.hit) parts.push('对方 −' + r.hit)
    if (r.blocked) parts.push('被格挡')
    if (r.guard) parts.push(intentBeforeShield(r))
    if (r.restore) parts.push('回复 +' + r.restore)
    if (r.taken) parts.push('我方 −' + r.taken)
    if (r.drain) parts.push('对方回复 ' + r.drain)
    const msg = parts.join('　')
    if (b.result && state.owned[hero.id]) {
      award = settle(b, state.badges)
      award.xp = progress.xp(hero.id, award.xp)
      save()
      heading()
    }
    tone(b.result === 'win' ? [392, 523, 659, 784] : r.guard ? [330, 440] : [196, 147])
    battle(msg)
    if (b.result) {
      lock = false
      return
    }
    timer = setTimeout(() => {
      lock = false
      battle(msg)
    }, 420)
  }
  function intentBeforeShield(r) {
    return r.enemy === '盾' ? '双方防守' : '成功格挡'
  }
  ui.addEventListener('keydown', (e) => {
    if (!dueling || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (/^Digit[1-4]$/.test(e.code)) act(Number(e.code.slice(-1)) - 1)
  })
  return {
    update,
    open,
    close,
    get visible() {
      return ui.open
    },
    interact() {
      if (near) {
        open()
        return true
      }
      return false
    },
  }
}

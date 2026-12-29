import { createSpirits } from './spirits.js'
import { createSanctuaries } from './sanctuaries.js'
import { createArenas } from './arenas.js'
import { spiritProgress, spirits, spiritById } from './spirit-data.js'

export function createCompanions({ game, state, save, stop, tone, toast, travel, openPanel, panel, busy }) {
  const progress = spiritProgress(state, save)
  const button = document.getElementById('companions')
  const menuKeys = { KeyC: 'spirits', KeyH: 'sanctuaries', KeyY: 'arenas' }
  function close() {
    for (const module of Object.values(systems)) if (module.visible) module.close()
  }
  function allowed() {
    if (!busy()) return true
    toast('送信计时中，完成后再探索精灵')
    return false
  }
  function open(key) {
    if (!Object.hasOwn(systems, key) || !allowed()) return
    stop()
    close()
    if (panel.open) panel.close()
    systems[key].open()
  }
  progress.open = open
  progress.travel = travel
  const args = { game, state, progress, tone, toast, save, stop, environment: game.atmosphere }
  const systems = {
    sanctuaries: createSanctuaries(args),
    spirits: createSpirits(args),
    arenas: createArenas(args),
  }
  function hub() {
    if (!allowed()) return
    const def = spiritById(state.active)
    const lv = progress.level(state.active)
    const owned = state.owned[state.active]
    const status = def
      ? owned.evolved
        ? '已进化'
        : lv >= 3
          ? '可在道馆进化'
          : '距进化还需 ' + (60 - owned.xp) + ' 经验'
      : '走近主岛上的精灵，按 Z 回应它的光点。'
    const entries = [
      [
        'spirits',
        'C',
        '精灵图鉴',
        '寻找、结契与更换同行伙伴',
        Object.keys(state.owned).length,
        spirits.length,
      ],
      ['sanctuaries', 'H', '秘境手册', '查看天气和石门开放时间', state.secrets.length, 5],
      ['arenas', 'Y', '五大道馆', '训练、进化与挑战守护者', state.badges.length, 5],
    ]
    openPanel(
      '精灵之旅',
      '文明群岛　/　同行伙伴',
      `<section class="journey">
      <div class="journeyHero"><div><b>${def ? progress.name(state.active) + '　Lv. ' + lv : '结识第一位伙伴'}</b>
      <span>${def ? def.element + ' · ' + def.ability + '　' : ''}${status}</span></div>${button.querySelector('svg').outerHTML}</div>
      ${entries.map(([key, k, name, intro, n, total]) => `<button data-journey="${key}"><kbd>${k}</kbd><span><b>${name}</b><small>${intro}</small></span><em>${n} / ${total}</em>›</button>`).join('')}
      <p>每次新获文明印记，同行精灵获得 10 点经验。达到 3 级后可在道馆进化。</p></section>`,
    )
    for (const b of panel.querySelectorAll('[data-journey]')) b.onclick = () => open(b.dataset.journey)
  }
  button.onclick = hub
  return {
    open,
    close,
    hub,
    get visible() {
      return Object.values(systems).some((s) => s.visible)
    },
    key(code) {
      if (Object.hasOwn(menuKeys, code)) return open(menuKeys[code])
      if (code !== 'KeyZ' && code !== 'KeyL') return
      if (!allowed()) return
      const capture = code === 'KeyZ'
      const module = capture ? systems.spirits : systems.sanctuaries
      if (module.interact()) stop()
      else toast(capture ? '靠近野生精灵再按 Z，按 C 查看出没地' : '靠近主岛石门再按 L，按 H 查看秘境地图')
    },
    learn() {
      const n = progress.xp(state.active, 10)
      return n ? '　·　' + progress.name(state.active) + ' 经验 +' + n : ''
    },
    update(time, dt) {
      const p = game.pos
      const ctx =
        game.surveying || game.room || busy()
          ? null
          : {
              island: game.currentIsland(),
              p,
              time,
              dt,
              c: game.courtAt(p.x, p.z),
              heading: game.heading,
              altitude: game.altitude,
            }
      for (const module of Object.values(systems)) module.update(ctx)
    },
  }
}

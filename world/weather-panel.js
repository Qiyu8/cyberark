import { weatherNames } from './sanctuary-world.js'

export function weatherPanel(clock, state, change, map, stop) {
  const panel = document.createElement('section')
  panel.id = 'weatherPanel'
  panel.popover = 'auto'
  panel.setAttribute('aria-label', '天气与时间')
  const modes = { auto: '自动', ...weatherNames }
  const symbols = ['◌', '☀', '≋', '✿', '☂', '❄']
  panel.innerHTML = `
    <div class="wcTop"><b>天气与时间</b><button aria-label="关闭天气面板" data-close>×</button></div>
    <div class="wcModes">${Object.entries(modes)
      .map(
        ([key, label], i) =>
          `<button data-sky="${key}"><span aria-hidden="true">${symbols[i]}</span>${label}</button>`,
      )
      .join('')}</div>
    <div class="wcTop"><output for="wcTime"></output><button data-clock></button></div>
    <input id="wcTime" type="range" min="0" max="1439" step="1" aria-label="一天中的时间"/>
    <div class="wcPresets">${['清晨', '正午', '黄昏', '深夜'].map((label, i) => `<button data-hour="${[6, 12, 18, 23][i]}">${label}</button>`).join('')}</div>
    <div class="wcTop wcFooter"><button data-reset>恢复自然变化</button><button data-map>秘境地图　H</button></div>`
  document.body.append(panel)
  clock.popoverTargetElement = panel
  const get = (q) => panel.querySelector(q)
  panel.addEventListener('keydown', (e) => {
    if (e.code === 'KeyH' && !e.repeat) {
      e.preventDefault()
      panel.hidePopover()
      map()
    }
  })
  const slider = get('input')
  const play = get('[data-clock]')
  const options = panel.querySelectorAll('[data-sky]')
  function refresh() {
    const mins = Math.floor(state.hour * 60 + 1e-8)
    const time = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0')
    get('output').textContent = time
    slider.value = mins
    slider.setAttribute('aria-valuetext', time)
    play.textContent = state.timePaused ? '▶ 继续流动' : 'Ⅱ 暂停时间'
    for (const b of options)
      b.setAttribute('aria-pressed', String(b.dataset.sky === (state.weatherMode || 'auto')))
  }
  function setTime(h, persist = true) {
    state.timePaused = true
    change(h, persist)
    refresh()
  }
  slider.oninput = () => setTime(+slider.value / 60, false)
  slider.onchange = () => setTime(+slider.value / 60)
  for (const b of options)
    b.onclick = () => {
      state.weatherMode = b.dataset.sky
      change(state.hour, true)
      refresh()
    }
  for (const b of panel.querySelectorAll('[data-hour]')) b.onclick = () => setTime(Number(b.dataset.hour))
  play.onclick = () => {
    state.timePaused = !state.timePaused
    change(state.hour, true)
    refresh()
  }
  get('[data-reset]').onclick = () => {
    state.weatherMode = 'auto'
    state.timePaused = false
    change(state.hour, true)
    refresh()
  }
  get('[data-close]').onclick = () => panel.hidePopover()
  get('[data-map]').onclick = () => {
    panel.hidePopover()
    map()
  }
  panel.onbeforetoggle = (e) => {
    if (e.newState === 'open') {
      stop()
      refresh()
    }
  }
  return {
    refresh,
    hide() {
      if (panel.matches(':popover-open')) panel.hidePopover()
    },
    dispose() {
      panel.remove()
    },
  }
}

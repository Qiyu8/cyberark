import { gamePick } from './game-picks.js'

export function labTitle(entry) {
  return gamePick(entry) ? '游戏试玩' : null
}

export function identity(entry) {
  return gamePick(entry)?.url
}

export function caption(entry) {
  return '试玩 · ' + gamePick(entry).title
}

export function labSection(entry) {
  const pick = gamePick(entry)
  if (!pick) return null
  const url = new URL(pick.url)
  if (url.protocol !== 'https:' || url.origin === location.origin) return null
  const section = document.createElement('section')
  section.className = 'arcade-card'
  section.innerHTML = `<div class="arcade-kicker">玩法体验　/　独立小游戏</div>
    <h2></h2><p></p><button type="button">▶　弹窗试玩</button>
    <small></small>`
  section.querySelector('h2').textContent = pick.title
  section.querySelector('p').textContent = pick.reason
  section.querySelector('small').textContent = '选自 Astra 游戏合集 · ' + url.hostname + '　/　需联网'
  section.querySelector('button').onclick = () => launch(pick, url)
  return section
}

function launch(pick, url) {
  const dialog = document.createElement('dialog')
  dialog.className = 'arcade-player'
  dialog.setAttribute('aria-label', '试玩 ' + pick.title)
  dialog.innerHTML = `<div class="arcade-controls"><strong></strong>
    <button type="button" data-restart>重新加载</button>
    <button type="button" data-close autofocus>退出试玩</button></div>
    <div class="arcade-screen"><div role="status">正在连接游戏…</div></div>
    <div class="arcade-info"><span></span><span>点击画面操作 · 横屏体验更佳 · 空白时可重新加载</span></div>`
  dialog.querySelector('strong').textContent = pick.title
  dialog.querySelector('.arcade-info span').textContent = 'Astra 游戏合集 · ' + url.hostname
  const screen = dialog.querySelector('.arcade-screen')
  const status = screen.querySelector('[role=status]')
  const restart = dialog.querySelector('[data-restart]')
  let timer
  function mount() {
    clearTimeout(timer)
    screen.querySelector('iframe')?.remove()
    status.hidden = false
    status.textContent = '正在连接游戏…'
    const frame = document.createElement('iframe')
    frame.title = pick.title
    frame.referrerPolicy = 'no-referrer'
    frame.sandbox = 'allow-scripts allow-pointer-lock allow-same-origin'
    frame.allow = "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'"
    frame.onload = () => {
      if (!frame.isConnected) return
      clearTimeout(timer)
      status.hidden = true
    }
    frame.src = url.href
    screen.append(frame)
    timer = setTimeout(() => {
      status.textContent = '连接较慢，可以重新加载或退出试玩'
    }, 15000)
  }
  function preview(playing) {
    document.dispatchEvent(new CustomEvent('ark-preview', { detail: { playing } }))
  }
  function exit() {
    dialog.close()
  }
  function cleanup() {
    clearTimeout(timer)
    screen.replaceChildren()
    window.removeEventListener('hashchange', exit)
    window.removeEventListener('pagehide', exit)
    dialog.remove()
    preview(false)
  }
  dialog.addEventListener('close', cleanup, { once: true })
  window.addEventListener('hashchange', exit)
  window.addEventListener('pagehide', exit)
  dialog.querySelector('[data-close]').onclick = exit
  restart.onclick = mount
  document.body.append(dialog)
  dialog.showModal()
  preview(true)
  mount()
}

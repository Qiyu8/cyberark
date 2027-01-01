import { gamePick as remotePick } from './game-picks.js'
import { vibePick } from './vibe-picks.js'

const cave = {
  title: '拾光洞天 · 韩松洞',
  reason: '戴上头灯，追踪晶体反光。穿过地下雨林与暗河，记录 12 份标本，攀上越南长城。',
  url: './cave.html',
}
export function isCave(entry) {
  return (
    entry?.key === 'item-cfef006e3152f307' ||
    entry?.file === 'famous-cavesTop20/001_Son-Doong-Cave.md' ||
    (entry?.sub === 'geography/famous-cavesTop20' && entry.file === '001_Son-Doong-Cave.md')
  )
}
export function launchCave() {
  launch(cave, new URL(cave.url, location.href))
}
const gamePick = (entry) => (isCave(entry) ? cave : (vibePick(entry) ?? remotePick(entry)))

export function searchTerms(entry) {
  const pick = gamePick(entry)
  if (!pick) return ''
  if (pick === cave) return '拾光洞天 韩松洞 越南洞穴 son doong sơn đoòng son-doong sondoong 矿物图鉴 暗河'
  return [
    pick.title,
    pick.topic,
    pick.author,
    pick.slug,
    pick.slug?.replaceAll('-', ' '),
    pick.slug && 'VibeGamer',
  ]
    .filter(Boolean)
    .join(' ')
}

export function play(entry) {
  const pick = gamePick(entry)
  if (!pick) return
  const url = new URL(pick.url, location.href)
  if (pick !== cave && (url.protocol !== 'https:' || url.origin === location.origin)) return
  launch(pick, url)
}

export function labTitle(entry) {
  return gamePick(entry) ? '游戏试玩' : null
}

export function identity(entry) {
  return gamePick(entry)?.url
}

export function caption(entry) {
  return gamePick(entry).title
}

export function labSection(entry) {
  const pick = gamePick(entry)
  if (!pick) return null
  const url = new URL(pick.url, location.href)
  if (pick !== cave && (url.protocol !== 'https:' || url.origin === location.origin)) return null
  const section = document.createElement('section')
  section.className = 'arcade-card'
  section.innerHTML = `<div class="arcade-kicker">玩法体验　/　独立小游戏</div>
    <h2></h2><p></p><button type="button">▶　弹窗试玩</button>
    <small></small>`
  section.querySelector('h2').textContent = pick.title
  section.querySelector('p').textContent = pick.reason
  if (pick === cave) {
    section.querySelector('.arcade-kicker').textContent = '互动游戏　/　第一人称洞穴考察'
    section.querySelector('button').textContent = '▶　进入游戏'
  }
  if (pick.topic) section.querySelector('.arcade-kicker').textContent = '互动展馆　/　' + pick.topic
  section.querySelector('small').textContent =
    pick === cave
      ? '6 个洞段 · 本地运行 · 自动保存'
      : [pick.slug ? 'VibeGamer 精选' : 'Astra 游戏合集', pick.author, url.hostname, '需联网']
          .filter(Boolean)
          .join(' · ')
  section.querySelector('button').onclick = () => play(entry)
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
  dialog.querySelector('.arcade-info span').textContent =
    pick === cave
      ? '韩松洞 · 野外考察'
      : (pick.slug ? 'VibeGamer 精选 · ' : 'Astra 游戏合集 · ') + url.hostname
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

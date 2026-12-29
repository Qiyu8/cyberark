import { render, tilt } from './stage.js'
import { PaperSound } from './paper-sound.js'
const $ = (s) => document.querySelector(s)
const sound = new PaperSound({ volume: 0.33 }),
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
export function turn({ intro, dir, display, side, done }) {
  let turned = intro
  if (!intro) {
    sound.unlock()
    sound.flap({ size: 0.85, up: false })
    $('article').style.opacity = 0
  }
  const start = performance.now()
  function step(now) {
    const t = Math.max(0, Math.min(1, (now - start) / (reduce ? 1 : intro ? 690 : 1000)))
    if (t >= 0.5 && !turned) {
      turned = true
      display()
    }
    const k = intro ? t : Math.max(0, 1 - 4 * Math.min(t, 1 - t))
    render(
      side(),
      intro || t > 0.5 ? 1 - (1 - k) ** 3 : k * k,
      t > 0.25 && t < 0.75 && !intro ? (t - 0.25) * 2 : -1,
      dir,
    )
    if (t > 0.71) $('article').style.opacity = 1
    if (t < 1) requestAnimationFrame(step)
    else {
      done()
    }
  }
  requestAnimationFrame(step)
}

export function controls({ menu, step, busy, dismiss }) {
  function close() {
    if (parent !== window) parent.postMessage('ark-thinking-close', location.origin)
  }
  if (parent !== window) {
    $('#exit').hidden = false
    $('#exit').onclick = close
  }
  addEventListener('keydown', (e) => {
    if (!menu.hidden) {
      if (e.key === 'Escape') dismiss()
      return
    }
    if (e.key === 'Escape') close()
    if (!e.repeat && ['ArrowLeft', 'ArrowRight'].includes(e.key)) step(e.key === 'ArrowLeft' ? -1 : 1)
  })
  let start = null
  const axis = (e) => (matchMedia('(orientation:portrait)').matches ? e.clientY : e.clientX)
  $('main').onpointerdown = (e) => {
    if (menu.hidden && !e.target.closest('button')) start = axis(e)
  }
  addEventListener('pointerup', (e) => {
    if (start !== null && menu.hidden && Math.abs(start - axis(e)) > 45) step(Math.sign(start - axis(e)))
    start = null
  })
  addEventListener('pointercancel', () => (start = null))
  $('canvas').onpointermove = (e) => {
    if (!reduce && !busy() && e.pointerType === 'mouse')
      tilt((e.offsetX / e.target.clientWidth) * 2 - 1, (e.offsetY / e.target.clientHeight) * 2 - 1)
  }
}

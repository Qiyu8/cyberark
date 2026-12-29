export function createSound(button, icon, toast) {
  const key = 'cyberark.world.muted'
  const music = new Audio()
  music.loop = true
  music.preload = 'none'
  music.src = new URL('./island-breeze.mp3', import.meta.url).href
  let muted = false,
    previewing = false
  try {
    muted = localStorage.getItem(key) === '1'
  } catch {
    // The preference still works for this visit.
  }
  let audio, background, effects
  function render() {
    button.innerHTML = icon(muted ? 'muted' : 'sound')
    button.title = muted ? '开启背景音乐和音效' : '关闭背景音乐和音效'
    button.setAttribute('aria-label', button.title)
  }
  function mix() {
    if (!audio) return
    const level = document.querySelector('#dialControls[open][data-hall=melody]')
      ? 0
      : document.querySelector('dialog[open]')
        ? 0.13
        : 0.36
    background.gain.setTargetAtTime(level, audio.currentTime, 0.18)
  }
  function play() {
    if (muted || previewing || document.hidden) return
    if (!audio) {
      audio = new AudioContext()
      background = audio.createGain()
      effects = audio.createGain()
      audio.createMediaElementSource(music).connect(background).connect(audio.destination)
      effects.connect(audio.destination)
    }
    effects.gain.value = 1
    audio.resume().catch(() => {})
    if (!music.paused || music.error) return
    background.gain.cancelScheduledValues(audio.currentTime)
    background.gain.setValueAtTime(0, audio.currentTime)
    mix()
    music.play().catch((error) => {
      if (error.name === 'AbortError' || error.name === 'NotAllowedError') return
      toast('背景音乐暂时无法播放')
    })
  }
  function pause() {
    music.pause()
    if (audio) effects.gain.value = 0
  }
  function start(event) {
    if (
      muted ||
      button.contains(event.target) ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return
    if (music.paused || audio?.state !== 'running') play()
  }
  // A trusted gesture unlocks both the soundtrack and the short game cues.
  for (const type of ['pointerup', 'keydown', 'click']) window.addEventListener(type, start, true)
  document.addEventListener('ark-preview', ({ detail }) => {
    previewing = detail.playing
    if (previewing) pause()
    else if (audio) play()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    else if (audio) play()
  })
  const observer = new MutationObserver(mix)
  for (const dialog of document.querySelectorAll('dialog'))
    observer.observe(dialog, { attributeFilter: ['open'] })
  render()
  button.onclick = () => {
    muted = !muted
    render()
    if (muted) pause()
    else {
      if (music.error) music.load()
      play()
    }
    try {
      localStorage.setItem(key, muted ? '1' : '0')
    } catch {}
    toast(muted ? '已静音' : '正在播放 · 海岛微风')
  }
  return function tone(notes) {
    if (!audio || muted || previewing || document.hidden) return
    notes.forEach((hz, i) => {
      const osc = audio.createOscillator(),
        vol = audio.createGain(),
        start = audio.currentTime + i * 0.115
      osc.frequency.value = hz
      vol.gain.setValueAtTime(0.001, start)
      vol.gain.exponentialRampToValueAtTime(0.095, start + 0.025)
      vol.gain.exponentialRampToValueAtTime(0.001, start + 0.65)
      osc.connect(vol).connect(effects)
      osc.start(start)
      osc.stop(start + 0.7)
    })
  }
}

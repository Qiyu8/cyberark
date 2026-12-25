import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSound } from './sound.js'

test('music starts on interaction, ducks in dialogs and respects visibility and mute', () => {
  const events = {},
    levels = [],
    prefs = new Map()
  let track,
    observe,
    open = false,
    plays = 0
  const button = { contains: (target) => target === button, setAttribute() {} }
  const listen = (name, handler) => (events[name] = handler)
  globalThis.window = { addEventListener: listen }
  globalThis.document = { addEventListener: listen, querySelector: () => open, querySelectorAll: () => [] }
  globalThis.localStorage = {
    getItem: (key) => prefs.get(key),
    setItem: (key, value) => prefs.set(key, value),
  }
  globalThis.MutationObserver = class {
    constructor(fn) {
      observe = fn
    }
  }
  globalThis.Audio = class {
    paused = true
    constructor() {
      track = this
    }
    async play() {
      this.paused = false
      plays++
    }
    pause() {
      this.paused = true
    }
  }
  globalThis.AudioContext = class {
    state = 'running'
    async resume() {}
    createGain() {
      return {
        connect() {},
        gain: {
          cancelScheduledValues() {},
          setValueAtTime() {},
          setTargetAtTime(v) {
            levels.push(v)
          },
        },
      }
    }
    createMediaElementSource() {
      return { connect: (node) => node }
    }
  }
  const init = () =>
    createSound(
      button,
      (name) => name,
      () => {},
    )
  init()
  assert.equal(track.loop, true)
  assert.equal(plays, 0)
  events.keydown({})
  events.click({})
  assert.equal(plays, 1)
  open = true
  observe()
  assert.ok(levels[1] < levels[0])
  open = false
  observe()
  assert.equal(levels[2], levels[0])
  document.hidden = true
  events.visibilitychange()
  assert.ok(track.paused)
  document.hidden = false
  events.visibilitychange()
  assert.equal(plays, 2)
  button.onclick()
  assert.ok(track.paused)
  init()
  events.keydown({})
  assert.equal(plays, 2)
  assert.equal(button.innerHTML, 'muted')
  button.onclick()
  assert.equal(plays, 3)
  events['ark-preview']({ detail: { playing: true } })
  events.click({})
  assert.ok(track.paused)
  events['ark-preview']({ detail: { playing: false } })
  assert.equal(plays, 4)
  button.onclick()
  events['ark-preview']({ detail: { playing: true } })
  events['ark-preview']({ detail: { playing: false } })
  assert.ok(track.paused)
})

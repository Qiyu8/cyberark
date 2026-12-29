import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import * as T from '../vendor/three.module.min.js'
import chronicle, { orderOf } from './chronicle-quest.js'

test('Chronicle locates one explorer and keeps its seals visible on phone and desktop', () => {
  const { byKey } = createCatalog(
    JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
  )
  const works = [...byKey.values()].filter(chronicle.match)
  assert.equal(works.length, 1)
  const { x, z } = works[0].court
  const m = chronicle.build({ x, z })
  for (const [w, h] of [
    [390, 844],
    [1280, 800],
    [750, 375],
  ]) {
    const camera = new T.PerspectiveCamera(50, w / h, 0.1, 150)
    m.view(camera, h)
    camera.updateMatrixWorld()
    m.group.updateMatrixWorld()
    const first = new T.Vector3(x + 0.585 * 1.5, 1.705, z - 0.34).project(camera)
    assert.equal(m.stampAt(((first.x + 1) * w) / 2, ((1 - first.y) * h) / 2, w, h), 2)
    assert.equal(m.stampAt(0, 0, w, h), -1)
    for (const edge of [1.35, -1.35])
      for (const height of [1.05, 2.8]) {
        const point = new T.Vector3(x + edge, height, z - 0.3).project(camera)
        assert.ok(Math.abs(point.x) < 1 && point.y <= 1 && point.y >= -1 + 380 / h)
      }
  }
  m.update(0, 0, {})
  m.update(1, 0.02, { opened: true })
  m.dispose()
  assert.equal(m.group.children.length, 0)
})
test('Voyage stamps reject malformed saves, read logs, swap and resume', () => {
  assert.deepEqual(orderOf({ order: [1, 1, 2, 0] }), [2, 3, 1, 0])
  const buttons = Array.from({ length: 4 }, () => ({
    querySelector: () => ({}),
    style: { setProperty() {} },
    setAttribute() {},
  }))
  const note = {}
  let raw,
    count = 0
  const options = {
    root: { querySelectorAll: () => buttons, querySelector: () => note },
    model: { highlight() {} },
    tone() {},
    save(v) {
      raw = v
    },
    win() {
      count++
    },
  }
  const stop = chronicle.mount(options)
  buttons[0].onclick()
  assert.match(note.textContent, /阿姆斯特朗/)
  buttons[3].onclick()
  stop()
  assert.deepEqual(raw.order, [0, 3, 1, 2])
  const finish = chronicle.mount({ ...options, raw })
  for (const k of [1, 2, 2, 3, 2]) buttons[k].onclick()
  assert.equal(count, 1)
  assert.deepEqual(raw.order, [0, 1, 2, 3])
  finish()
})

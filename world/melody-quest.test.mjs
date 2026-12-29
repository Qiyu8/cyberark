import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import * as T from '../vendor/three.module.min.js'
import organ, { playNote, melodyProgress } from './melody-quest.js'

test('Ode to Joy is anchored to one real classical music exhibit', () => {
  const { byKey } = createCatalog(
    JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
  )
  const exhibits = [...byKey.values()].filter(organ.match)
  assert.equal(exhibits.length, 1)
  assert.equal(exhibits[0].court.part, 1)
})

test('Wrong notes preserve the melody, the second phrase resumes and the cadence wins', () => {
  let state = melodyProgress({ verse: 6, position: 11, assist: true })
  assert.deepEqual(state, { verse: 0, position: 0, assist: true })
  for (const n of '33455432') state = playNote(state, Number(n)).state
  assert.deepEqual(state, { verse: 1, position: 0, assist: true })
  for (const n of '1123') state = playNote(state, Number(n)).state
  assert.deepEqual(playNote(state, 5), { state, miss: true })
  state = melodyProgress(JSON.parse(JSON.stringify(state)))
  for (const n of '32') state = playNote(state, Number(n)).state
  assert.equal(playNote(state, 2).done, true)
})
test('Instrument fits desktop and portrait views and releases its meshes', () => {
  const model = organ.build({ x: 72, z: 236 })
  model.strike(1)
  model.update(1, 0.05, { opened: false })
  for (const [w, h] of [
    [1150, 780],
    [390, 844],
  ]) {
    const cam = new T.PerspectiveCamera(50, w / h, 0.1, 300)
    model.view(cam, h)
    cam.updateMatrixWorld()
    for (const [x, y] of [
      [-1.2, 1.1],
      [1.2, 1.1],
      [0.78, 3.39],
    ]) {
      const p = new T.Vector3(72 + x, y, 235.2).project(cam)
      assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1)
      assert.ok(((1 - p.y) * h) / 2 < h - 180)
    }
  }
  model.dispose()
  assert.equal(model.group.children.length, 0)
})

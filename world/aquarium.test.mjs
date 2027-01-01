import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Object3D } from '../vendor/three.module.min.js'
import { rollSpecimen, grades, collection, keepSpecimen, capacity, toggleDisplay } from './aquarium.js'
import { giantGeometry, createShoals, stepShoals, migration } from './ocean-life.js'
import { reefFloor } from './reef-space.js'

test('all six grades follow the advertised odds and retain individual measurements', () => {
  const tally = grades.map(() => 0)
  for (let i = 0; i < 10000; i++) {
    const fish = rollSpecimen({ kind: 0 }, () => i / 10000)
    assert.ok(fish.cm > 0 && fish.size > 0)
    tally[fish.grade]++
  }
  assert.deepEqual(tally, [6000, 2500, 1000, 400, 90, 10])
})
test('old fish are unmeasured, and saved specimens improve by grade then length', () => {
  const names = ['小丑鱼', '蓝唐王鱼']
  const log = collection(null, names, names)
  assert.equal(log.best['小丑鱼'].cm, 0)
  for (const [grade, cm, ok] of [
    [0, 13, true],
    [2, 11, true],
    [1, 17, false],
    [2, 10, false],
    [2, 12, true],
  ]) {
    assert.equal(keepSpecimen(log, names[0], { grade, cm, size: 1 }), ok)
  }
  log.theme = 2
  log.seen.push('鲸鲨')
  const saved = collection(JSON.parse(JSON.stringify(log)), names, names)
  assert.deepEqual(saved, log)
  assert.equal(saved.best[names[0]].cm, 12)
})
test('a full display protects the roster, every five species unlocks slots, empty choices persist', () => {
  const names = Array.from({ length: 16 }, (_, i) => '鱼' + i)
  const log = collection(undefined, [], names)
  for (let i = 0; i < 16; i++) {
    keepSpecimen(log, names[i], { grade: 0, cm: 10, size: 1 })
    assert.ok(log.display.length <= capacity(log))
  }
  assert.equal(capacity(log), 10)
  assert.equal(log.display.length, 10)
  assert.ok(!log.display.includes(names[6]))
  assert.equal(toggleDisplay(log, names[6]), false)
  assert.equal(Object.keys(log.best).length, 16)
  toggleDisplay(log, names[0])
  assert.ok(toggleDisplay(log, names[6]))
  for (const n of [...log.display]) toggleDisplay(log, n)
  assert.deepEqual(collection(log, names, names).display, [])
})
test('giant paths remain submerged with finite geometry', () => {
  for (const index of [0, 1]) {
    const g = giantGeometry(!!index)
    assert.ok(g.index.array.every((v) => v < g.attributes.position.count))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    g.dispose()
    const obj = new Object3D()
    for (let i = 0; i < 720; i++) {
      const { x, y, z } = migration(index, i * 0.1, obj).position
      assert.ok(y < -1 && y > reefFloor(x, z) + 1)
    }
  }
})
test('shoals separate around a diver then return to their route', () => {
  const a = createShoals(32),
    b = createShoals(32)
  const away = new Vector3(70, 25, 70)
  stepShoals(a, 0, 0, away, [])
  const visitor = a[3].pos.clone().addScalar(0.1)
  for (let i = 1; i < 300; i++) {
    stepShoals(a, i / 30, 1 / 30, i < 20 ? visitor : away, [])
    stepShoals(b, i / 30, 1 / 30, away, [])
    if (i === 18) assert.ok(a[3].pos.distanceTo(visitor) > b[3].pos.distanceTo(visitor))
    for (const { pos } of a) assert.ok(pos.y > reefFloor(pos.x, pos.z) && pos.y < 0)
  }
  assert.ok(a[3].pos.distanceTo(b[3].pos) < 0.1)
})

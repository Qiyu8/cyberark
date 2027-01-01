import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import { coastDistance, crossingIntent, passageShot } from './passage.js'
import { travelRecord } from './frontiers.js'
import { ledger } from './exchange.js'
import { airCapacity } from './dive.js'

test('only intentional movement toward open water crosses either shore, including a rotated camera', () => {
  const move = { x: 1, y: 0, fly: false }
  const p = { x: 5.9, z: 13.35 }
  assert.equal(crossingIntent(p, 0, 0, move), 'dive')
  assert.equal(crossingIntent(p, Math.PI, 0, move), null)
  assert.equal(crossingIntent({ x: -5.9, z: 13.35 }, Math.PI, 0, move), 'dive')
  assert.equal(crossingIntent(p, 0, 0, { ...move, fly: true }), null)
  assert.equal(crossingIntent(p, 0, 2, move), null)
  assert.equal(coastDistance(0, 17), Infinity)
  assert.equal(coastDistance(10, 50), Infinity)
  assert.equal(crossingIntent({ x: 0, z: 13 }, 0, 0, move), null)
})
test('holding flight alone crosses at the cloud ceiling, releasing cancels', () => {
  const p = { x: 0, z: 8 }
  const fly = { x: 0, y: 0, fly: true, run: true }
  assert.equal(crossingIntent(p, 0, 38, fly), 'skies')
  assert.equal(crossingIntent(p, 0, 37, fly), null)
  assert.equal(crossingIntent(p, 0, 38, { ...fly, run: false }), 'skies')
  assert.equal(crossingIntent(p, 0, 38, { ...fly, fly: false }), null)
})
test('transition renders leave explorer and main camera in the same place, even on interruption', () => {
  for (const id of ['skies', 'dive']) {
    const player = new T.Object3D(),
      camera = new T.PerspectiveCamera()
    player.position.set(5.9, id === 'skies' ? 38 : 0, 13.35)
    camera.position.set(5, player.position.y + 2, 20)
    const before = player.position.clone(),
      eye = camera.position.clone()
    let y
    const scene = { fog: { density: 0.02 } }
    const shot = passageShot(
      {
        scene,
        player,
        camera,
        renderer: {
          render() {
            y = player.position.y
          },
        },
        animate() {},
        weather: { update() {} },
      },
      id,
    )
    for (const t of [0, 0.25, 0.7, 1]) {
      shot(t, false)
      assert.ok(player.position.equals(before))
      assert.ok(camera.position.equals(eye))
      assert.equal(scene.fog.density, 0.02)
    }
    assert.ok(id === 'dive' ? y < -1.78 : y > 55)
    shot(0.48, true)
    assert.ok(player.position.equals(before))
  }
})
test('earnings can be exchanged across worlds, spent on equipment and retained across reloads', () => {
  const record = travelRecord()
  const bank = ledger(
    record,
    () => {},
    () => 0,
  )
  bank.earn('land', 4)
  const q = bank.quote('land', 'sea')
  assert.ok(bank.trade('land', 'sea', 1, q.cost))
  assert.ok(bank.upgrade('sea'))
  const restored = travelRecord(JSON.parse(JSON.stringify(record)))
  const gear = ledger(restored, () => {}).equipment()
  assert.equal(airCapacity(false, gear.sea), 120)
  assert.equal(restored.market.stock.sea, 0)
  assert.equal(restored.market.stock.sky, 0)
})

test('all four outer town coasts allow continued outward movement, not inland rivers or the bridge', () => {
  const region = { width: 180, end: 218 }
  for (const [x, z, dx, dz] of [
    [89, 82, 1, 0],
    [-89, 128, -1, 0],
    [24, 39, 0, -1],
    [0, 217, 0, 1],
    [4, 18.4, 0, 1],
  ]) {
    assert.equal(crossingIntent({ x, z }, 0, 0, { x: dx, y: dz }, region), 'dive')
    assert.equal(crossingIntent({ x, z }, 0, 0, { x: -dx, y: -dz }, region), null)
  }
  for (const [x, z] of [
    [0, 39],
    [2, 23],
    [12, 70],
  ])
    assert.ok(coastDistance(x, z, region) > 2.2)
})

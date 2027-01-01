import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import { createDiveHero } from './dive-hero.js'

test('diver is life-sized, batched per joint and releases its resources', () => {
  const scene = new T.Scene(),
    hero = createDiveHero(scene)
  const forward = new T.Vector3(0, 0, -1),
    p = new T.Vector3()
  hero.update(0, 0.016, p, forward, 0, 0)
  let count = 0,
    released = 0
  hero.group.traverse((obj) => {
    if (!obj.isMesh) return
    count++
    const g = obj.geometry
    assert.equal(g.attributes.position.count, g.attributes.color.count)
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    g.addEventListener('dispose', () => released++)
  })
  assert.ok(count > 10 && count <= 20)
  const size = new T.Box3().setFromObject(hero.group, true).getSize(new T.Vector3())
  assert.ok(size.z > 2.3 && size.z < 2.85)
  assert.ok(size.x < 1 && size.y < 0.85)
  hero.dispose()
  assert.equal(scene.children.length, 0)
  assert.equal(released, count)
})

test('diver follows world heading and leaves independent weapon and mask sockets', () => {
  const scene = new T.Scene(),
    p = new T.Vector3(18, -6, 3)
  for (const axis of [
    [1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [-1, 0, 0],
    [0, 0, -1],
    [0, 0, 1],
  ]) {
    const hero = createDiveHero(scene),
      f = new T.Vector3(...axis)
    hero.update(0, 0.016, p, f, 1, 0)
    assert.deepEqual(f.toArray(), axis)
    assert.ok(hero.bubbles.clone().sub(p).dot(f) > 0.76)
    assert.ok(hero.muzzle.clone().sub(p).dot(f) > 1.08)
    assert.ok(hero.muzzle.distanceTo(hero.bubbles) > 0.35)
    hero.dispose()
  }
})

test('swimming and striking articulate fins and gloves independently of the cylinder', () => {
  const hero = createDiveHero(new T.Scene())
  const p = new T.Vector3(),
    forward = new T.Vector3(0, 0, -1)
  const sample = (name) => hero.group.getObjectByName(name).getWorldPosition(new T.Vector3())
  hero.update(0, 0, p, forward, 1, 0)
  const wrist = sample('Left wrist'),
    tip = hero.muzzle.clone()
  hero.update(0, 0, p, forward, 1, 1)
  assert.ok(wrist.distanceTo(sample('Left wrist')) > 0.36)
  assert.ok(tip.distanceTo(hero.muzzle) < 0.001)
  let kick = 0
  for (let frame = 0; frame < 60; frame++) {
    hero.update(frame / 60, 1 / 60, p, forward, 1, 0)
    kick = Math.max(kick, Math.abs(sample('Left ankle').y - sample('Right ankle').y))
  }
  assert.ok(kick > 0.24)
  hero.dispose()
})

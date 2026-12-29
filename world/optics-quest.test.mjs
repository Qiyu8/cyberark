import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import optics, { traceOptics } from './optics-quest.js'

test('Only aligned mirrors and the upright prism illuminate the screen', () => {
  const solutions = []
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 2; k++) {
        const { stage, rays } = traceOptics([i, j, k])
        assert.ok(rays.flat(2).every(Number.isFinite))
        if (stage === 3) solutions.push([i, j, k])
      }
  assert.deepEqual(solutions, [[0, 0, 0]])
  assert.equal(traceOptics(null).stage, 0)
  assert.equal(traceOptics([0, 1, 1]).stage, 1)
  assert.equal(traceOptics([0, 0, 1]).stage, 2)
  const hits = traceOptics([0, 0, 0]).rays.filter(([, end]) => end[0] === 1.04)
  assert.equal(hits.length, 7)
  hits.forEach(([, end], i) => {
    if (i) assert.ok(end[1] < hits[i - 1][1][1])
  })
})
test('Optical bench frames its display above controls and releases its meshes', () => {
  const point = { x: 36, z: 344 }
  const model = optics.build(point)
  for (const [w, h] of [
    [390, 844],
    [1200, 768],
  ]) {
    const camera = new T.PerspectiveCamera(52, w / h, 0.1, 800)
    model.view(camera, h)
    camera.updateMatrixWorld()
    for (const x of [-1.25, 1.25])
      for (const y of [1.74 - 0.93, 1.74 + 0.93]) {
        const p = new T.Vector3(point.x + x, y, point.z - 0.34).project(camera)
        assert.ok(Math.abs(p.x) < 1 && p.y < 1 && p.y > (2 * 190) / h - 1)
      }
  }
  model.update(1, 0.016, { opened: true })
  model.update(2, 0.016, { puzzle: [0, 1, 1] })
  model.dispose()
  assert.equal(model.group.children.length, 0)
})

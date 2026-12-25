import test from 'node:test'
import assert from 'node:assert/strict'
import { layout } from './overview.js'
import { islands } from './atlas.js'

test('all five islands and labels fit desktop, tablet and phone maps', () => {
  for (const [w, h] of [
    [1280, 1007],
    [1920, 1080],
    [1024, 720],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ]) {
    const points = layout(w, h)
    assert.equal(points.length, islands.length)
    for (const [i, { x, y, size }] of points.entries()) {
      const halfWidth = Math.max(size * 0.5, 65)
      assert.ok(x >= halfWidth && x + halfWidth <= w)
      assert.ok(y - size * 0.4 > 0 && y + size * 0.32 + (h <= 510 ? 26 : 62) < h)
      for (const other of points.slice(i + 1)) {
        assert.ok(Math.abs(x - other.x) >= 2 * halfWidth || Math.abs(y - other.y) >= size * 0.8)
      }
    }
  }
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from '../vendor/three.module.min.js'
import { createCatalog } from './districts.js'
import { islands } from './atlas.js'
import { buildIndoorItems } from './indoor-items.js'

const { regions } = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
)

test('Plinths and focus rings follow each exhibit in world coordinates and release with the hall', () => {
  const scene = new T.Scene()
  const matrix = new T.Matrix4()
  for (const { id, model } of islands) {
    for (const court of regions[id].courts) {
      const fittings = buildIndoorItems(court, model)
      scene.add(fittings.group)
      const bases = fittings.group.children.find((m) => m.isInstancedMesh)
      const focus = fittings.group.getObjectByName('Nearest exhibit')
      const stride = bases.count / court.items.length
      assert.ok(Number.isInteger(stride) && stride > 0)
      court.items.forEach((e, index) => {
        bases.getMatrixAt(index * stride, matrix)
        assert.equal(matrix.elements[12], e.x)
        assert.equal(matrix.elements[14], e.z)
        fittings.update({ x: e.x, z: e.z - 1.94 })
        assert.ok(focus.visible)
        assert.equal(focus.position.x, e.x)
        assert.equal(focus.position.z, e.z)
      })
      fittings.update({ x: court.x, z: court.z })
      assert.equal(focus.visible, false)
      fittings.dispose()
      assert.equal(scene.children.length, 0)
    }
  }
})

test('One shared texture labels both faces, with bilingual lettering and actual rank ranges', () => {
  const text = []
  const ctx = { measureText: (s) => ({ width: s.length * 26 }), fillText: (s) => text.push(s) }
  for (const op of [
    'save',
    'translate',
    'restore',
    'fillRect',
    'strokeRect',
    'beginPath',
    'moveTo',
    'lineTo',
    'fill',
  ])
    ctx[op] = () => {}
  const previous = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  try {
    const c = {
      x: 0,
      z: 56,
      items: [
        { x: -3, z: 43, name: '柏拉图 Plato', rank: 37 },
        { x: 3, z: 43, name: '苏格拉底 Socrates', rank: 38 },
        { x: -3, z: 48, name: '孟子', rank: 39 },
      ],
    }
    const room = buildIndoorItems(c, 'temple')
    const labels = room.group.getObjectByName('Gallery inscriptions')
    assert.equal(labels.geometry.attributes.position.count, (2 * 3 + 2) * 4)
    assert.equal(room.group.children.length, 3)
    assert.ok(text.includes('Plato') && text.includes('Socrates') && text.includes('37–38'))
    assert.equal(text.filter((t) => t === '39').length, 2)
    let disposed = false
    labels.material.map.addEventListener('dispose', () => (disposed = true))
    room.dispose()
    assert.ok(disposed)
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { islands } from './atlas.js'
import { createCatalog } from './districts.js'
import { hallTheme } from './hall-themes.js'
import { buildInterior } from './interior.js'

test('Seven themed halls build, respond to proximity and unload', () => {
  const catalog = createCatalog(
    JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
  )
  const seen = new Set()
  for (const { id, model } of islands)
    for (const c of catalog.regions[id].courts) {
      const theme = hallTheme(c)
      if (seen.has(theme.id)) continue
      seen.add(theme.id)
      const shell = buildInterior(c, model)
      const camera = { position: { x: c.x, y: 4, z: c.z } }
      shell.update(c, camera)
      const mobile = shell.group.getObjectByName(theme.name)
      assert.ok(mobile.scale.x > 0.85)
      assert.ok(mobile.rotation.y > 0)
      shell.group.traverse((obj) => {
        if (obj.isInstancedMesh) assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
      })
      camera.position.y = 10
      shell.update(c, camera)
      assert.equal(mobile.parent.visible, false)
      shell.dispose()
      assert.equal(shell.group.children.length, 0)
    }
  assert.equal(seen.size, 7)
})

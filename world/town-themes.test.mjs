import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from '../vendor/three.module.min.js'
import { createCatalog, onCampus } from './districts.js'
import { courtPlane, campusHeight } from './terraces.js'
import { themes, landmark, viewingPoint } from './town-themes.js'
import { buildLandmark } from './town-landmarks.js'

const { regions } = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
)
for (const region of Object.values(regions)) {
  test(region.id + ' has accessible landmarks on the same plane as its streets', () => {
    for (const c of region.courts) {
      assert.equal(c.theme, themes[region.id])
      const p = viewingPoint(c),
        q = landmark(c)
      assert.ok(onCampus(region, p.x, p.z), c.address)
      assert.ok(!onCampus(region, q.x, q.z), c.address)
      assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < 3.3)
      const height = new Vector3(p.x, 0, p.z).applyMatrix4(courtPlane(c)).y
      assert.ok(Math.abs(height - campusHeight(region, p.x, p.z)) < 1e-6)
    }
  })
  test(region.id + ' street animation can be triggered again after cooldown', () => {
    const c = region.courts[0],
      feature = buildLandmark(c)
    assert.equal(feature.group.name, c.theme.spot)
    for (const t of [1, 21]) {
      feature.update(t)
      const visible = () => feature.group.children.filter((n) => n.visible).length
      const initial = visible()
      feature.trigger()
      feature.update(t + 1)
      assert.ok(visible() > initial)
      feature.update(t + 13)
      assert.equal(visible(), initial)
    }
    feature.dispose()
  })
}

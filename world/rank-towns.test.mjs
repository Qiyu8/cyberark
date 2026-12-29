import { mainScale } from './hall-plan.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from '../vendor/three.module.min.js'
import { townStyle, buildTown, entrances } from './rank-towns.js'
import { islands } from './atlas.js'
import { createCatalog, onCampus } from './districts.js'

const { regions } = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8')),
)
test('Rankings retain their full names across sections, with different architecture for each block', () => {
  const kinds = new Set()
  for (const { model, id } of islands) {
    const district = regions[id]
    const first = new Map()
    for (const c of district.courts) {
      const profile = townStyle(c, model)
      assert.equal(profile.name, c.group.subName)
      kinds.add(profile.type)
      if (c.part === 1) first.set(c.group, profile)
    }
    for (const c of district.courts) {
      const profile = townStyle(c, model)
      const origin = first.get(c.group)
      assert.equal(origin.accent, profile.accent)
      if (c.part > 1) assert.notEqual(profile.variant, origin.variant)
    }
  }
  assert.equal(kinds.size, 11)
})
test('Town walls and gallery doors respect collision envelopes, arcades leave headroom', () => {
  const instance = new T.Matrix4()
  const aabb = new T.Box3()
  const scene = new T.Scene()
  for (const { model, id } of islands) {
    for (const c of Array.from(new Map(regions[id].courts.map((c) => [c.hall, c])).values())) {
      const town = buildTown(c, model)
      scene.add(town.group)
      let draws = 0
      town.group.traverse((mesh) => {
        if (!mesh.isInstancedMesh) return
        draws++
        mesh.geometry.computeBoundingBox()
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, instance)
          aabb.copy(mesh.geometry.boundingBox).applyMatrix4(instance)
          const main =
            Math.abs(instance.elements[12] - c.x + 5.5) < 1.6 * mainScale &&
            Math.abs(instance.elements[14] - c.z + 10.5) < 1.6 * mainScale
          assert.ok(
            aabb.max.y < (main ? 8 * mainScale : 6.72),
            [main, aabb.max.y, instance.elements[12] - c.x, instance.elements[14] - c.z].join(','),
          )
          if (aabb.min.y >= 2.65) continue
          for (const x of [aabb.min.x, aabb.max.x])
            for (const z of [aabb.min.z, aabb.max.z]) {
              const u = Math.abs(x - c.x),
                v = Math.abs(z - c.z)
              const corner = Math.abs(u - 16.4) < 1.44 && Math.abs(v - 16.4) < 1.44
              const shop = Math.abs(v - 10.5) < 1.25 && [5.5, 10.5].some((a) => Math.abs(u - a) < 1.25)
              const hall =
                Math.abs(x - c.x + 5.5) < 1.25 * mainScale && Math.abs(z - c.z + 10.5) < 1.25 * mainScale
              assert.ok(hall || corner || shop, model + ' ' + u + ',' + v)
            }
        }
      })
      assert.ok(draws >= 4 && draws <= 9)
      town.update({ x: c.x + 72, z: c.z })
      assert.ok(town.group.children.some((obj) => !obj.visible))
      town.update(c)
      assert.ok(town.group.children.every((obj) => obj.visible))
      town.dispose()
      assert.equal(scene.children.length, 0)
    }
  }
})

test('All twelve entrances per street are walkable and point to the correct court', () => {
  for (const district of Object.values(regions))
    for (const c of district.grid.values()) {
      const doors = entrances(c)
      assert.equal(doors.length, c.group ? 12 : 0)
      assert.equal(new Set(doors.map(({ x, z }) => x + ':' + z)).size, doors.length)
      for (const { x, z } of doors) {
        assert.equal(district.at(x, z), c)
        assert.ok(onCampus(district, x, z), district.id + ' ' + x + ',' + z)
      }
    }
})

test('Every sign preserves the ranking title, rank and distinct purpose', () => {
  const text = []
  const ctx = new Proxy(
    {
      fillText: (s) => text.push(s),
      measureText: (s) => ({ width: s.length * 90 }),
      createLinearGradient: () => ({ addColorStop() {} }),
    },
    { get: (target, key) => target[key] || (() => {}) },
  )
  const previous = globalThis.document
  try {
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
    const c = regions.athens.courts[0]
    for (const subName of ['世界顶级高尔夫球场 Top30', '学术', '诺贝尔生理学或医学奖 Top50']) {
      const sample = { ...c, group: { ...c.group, subName } }
      text.length = 0
      const town = buildTown(sample, 'temple')
      for (const d of entrances(sample)) {
        assert.equal(text[d.index * 2], subName)
        assert.equal(text[d.index * 2 + 1], d.rankLabel + ' · ' + d.purpose)
      }
      assert.equal(new Set(text.filter((_, i) => i % 2 === 1)).size, 12)
      assert.equal(text.length, 24)
      const board = town.group.children.find((o) => o.name === subName)
      assert.equal(board.geometry.index.count, entrances(c).length * 6)
      town.dispose()
    }
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})
import { cartPoint, pathTo } from './districts.js'
import { streetLife, trail } from './street-life.js'

test('Street addresses, service signs and routes remain distinct and reachable across the archipelago', () => {
  const addresses = new Set(),
    streets = new Set()
  for (const { id, model } of islands) {
    const region = regions[id]
    for (const c of region.courts) {
      assert.ok(!streets.has(c.streetName), c.streetName)
      streets.add(c.streetName)
      const doors = entrances(c)
      assert.equal(new Set(doors.map((d) => d.title)).size, 12)
      for (const d of doors) {
        assert.ok(!addresses.has(d.address), d.address)
        addresses.add(d.address)
        if (d.item) assert.equal(d.item.court, c)
        const first = d.item?.rank ?? c.items[0].rank,
          last = d.item?.rank ?? c.items.at(-1).rank
        const expected = '第 ' + first + (first === last ? '' : '–' + last) + ' 名'
        assert.equal(d.rankLabel, expected)
        assert.ok(d.title.startsWith(c.group.subName + ' · ' + expected + ' · ' + d.purpose))
        assert.ok(!d.title.includes(c.streetName))
      }
      const cart = cartPoint(c)
      assert.equal(onCampus(region, cart.x, cart.z), false)
      let p = { x: c.x, z: c.z - 9.45 }
      for (const dest of trail(c)) {
        assert.ok(pathTo(p, dest, (x, z) => onCampus(region, x, z)).length, c.address)
        p = dest
      }
    }
    const c = region.courts[0]
    const life = streetLife(c, model)
    const scene = new T.Scene()
    scene.add(life.group)
    for (const i of [-1, 0, 1, 2, 3]) life.update(1, c, i)
    life.dispose()
    assert.equal(scene.children.length, 0)
  }
  assert.equal(addresses.size, streets.size * 12)
})
import { hallNames } from './hall-plan.js'
test('Main halls balance landmark styles without repeating in adjacent blocks', () => {
  let count = 0
  for (const { id, model } of islands) {
    const { grid, courts } = regions[id]
    const seen = new Set()
    for (const [cell, c] of grid) {
      if (!c.group) continue
      const [x, z] = cell.split(',').map(Number)
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          const other = grid.get(x + dx + ',' + (z + dz))
          if (other?.group && other !== c) assert.notEqual(c.hall, other.hall)
        }
      const [door, ...shops] = entrances(c)
      assert.equal(door.landmark, hallNames[c.hall])
      assert.ok(door.landmark && shops.every((s) => !s.landmark))
      seen.add(c.hall)
      count++
    }
    assert.equal(seen.size, Math.min(hallNames.length, courts.length))
  }
  console.log({ mainHalls: count })
})

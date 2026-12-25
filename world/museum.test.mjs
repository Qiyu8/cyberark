import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { museumTitle, observation, museumSection } from './museum.js'

test('museum matches real science exhibits only', () => {
  const catalog = JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url), 'utf8'))
  const counts = {}
  for (const [cat, , , , items] of catalog) {
    for (const [name] of items) {
      const title = museumTitle({ cat, name })
      if (title) counts[title] = (counts[title] || 0) + 1
    }
  }
  console.log(counts)
  assert.equal(counts['天空散射'], 2)
  assert.ok(counts['黑体辐射'] >= 5)
  assert.ok(counts['光电效应'] >= 5)
  assert.equal(museumSection({ cat: 'art', name: '瑞利' }), null)
  assert.equal(museumSection({ cat: 'science', name: '瑞利散射以外' }), null)
})
test('low sun lengthens optical path and peak wavelength halves as temperature doubles', () => {
  assert.ok(observation('sky', 2).distance > observation('sky', 65).distance)
  assert.equal(observation('heat', 3000).peak, 2 * observation('heat', 6000).peak)
})
test('single photon threshold at 2.5 eV', () => {
  assert.equal(observation('light', 496).emitted, false)
  assert.equal(observation('light', 495).emitted, true)
})
test('orbit, pendulum and buoyancy obey their reference cases', () => {
  assert.equal(observation('orbit', 4).years, 8)
  assert.equal(observation('pendulum', 100).period, 2 * observation('pendulum', 25).period)
  assert.equal(observation('buoyancy', 600).fraction, 0.6)
  assert.equal(observation('buoyancy', 1400).fraction, 1)
  assert.match(observation('buoyancy', 1000).label, /悬浮/)
  assert.equal(museumTitle({ cat: 'science', name: '开普勒太空望远镜' }), null)
})

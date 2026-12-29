import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import { stoneFinish, wind, noiseMap } from './surfaces.js'
import { skyAt } from './sanctuary-world.js'
import {
  butterflies,
  meadowActive,
  updateOutdoorLight,
  windowLights,
  passingClouds,
} from './outdoor-light.js'

function compile(material, shader) {
  const { vertexShader, fragmentShader } = T.ShaderLib[shader]
  const program = { uniforms: {}, vertexShader, fragmentShader }
  material.onBeforeCompile(program)
  return program
}

test('Cloud shadows retain instanced masonry grain and share terrain noise and wind', () => {
  const stone = new T.MeshStandardMaterial()
  stoneFinish(stone)
  const previous = stone.customProgramCacheKey()
  passingClouds(stone)
  assert.notEqual(stone.customProgramCacheKey(), previous)
  const { vertexShader, fragmentShader, uniforms } = compile(stone, 'standard')
  assert.match(vertexShader, /instanceMatrix\s*\*\s*posCloud/)
  assert.match(fragmentShader, /texture2D\(grit,/)
  assert.match(fragmentShader, /passingShade\),dayStrength/)
  assert.equal(uniforms.grit.value, noiseMap())
  assert.equal(uniforms.cloudNoise.value, noiseMap())
  assert.equal(uniforms.cloudTime, wind)
})

test('Daylight, window glow and fireflies follow the same weather without recompiling', () => {
  const stone = new T.MeshStandardMaterial()
  passingClouds(stone)
  const { dayStrength } = compile(stone, 'standard').uniforms
  const windows = new T.MeshLambertMaterial()
  windowLights(windows)
  const panes = compile(windows, 'lambert')
  assert.match(panes.fragmentShader, /outgoingLight\+=duskGlow/)
  const swarm = butterflies()
  assert.equal(swarm.visible, false)
  assert.equal(swarm.geometry.attributes.position.count, swarm.geometry.attributes.color.count)
  assert.equal(swarm.material.uniforms.clock, wind)
  assert.equal(swarm.material.uniforms.dusk, panes.uniforms.duskGlow)
  for (const [darkness, cover, sunlight] of [
    [0, 0, 1],
    [0.5, 0.5, 0.3],
    [1, 0, 0],
    [0, 0, 1],
  ]) {
    updateOutdoorLight(darkness, cover)
    assert.equal(dayStrength.value, sunlight)
    assert.equal(panes.uniforms.duskGlow.value, darkness)
  }
})

test('Visitors stay on the ground and shelter even at the start of a shower or snowfall', () => {
  const day = skyAt('athens', 10)
  assert.equal(meadowActive(day, 0, false), true)
  assert.equal(meadowActive(day, 4, false), false)
  assert.equal(meadowActive(day, 0, true), false)
  assert.equal(meadowActive(skyAt('athens', 15), 0, false), false)
  assert.equal(meadowActive(skyAt('beijing', 19), 0, false), false)
  assert.equal(meadowActive(skyAt('giza', 22), 0, false), true)
})

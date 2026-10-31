import assert from 'node:assert/strict'
import test from 'node:test'

import {
  limitSceneLights,
  limitSceneObjects,
  MATERIAL_KINDS,
  MAX_SCENE_LIGHTS,
  MAX_SCENE_OBJECTS,
  SCENE_PRESETS,
} from './scene.ts'
import type { SceneLight, SceneObject } from './scene.ts'

const makeObject = (index: number): SceneObject => ({
  id: `object-${index}`,
  kind: index % 2 === 0 ? 'sphere' : 'box',
  name: `Object ${index}`,
  position: [0, 1, 0],
  scale: [1, 1, 1],
  color: '#ffffff',
  material: 'diffuse',
})

test('keeps every object while the scene fits in the shader arrays', () => {
  const objects = Array.from({ length: 3 }, (_, index) => makeObject(index))

  assert.deepEqual(limitSceneObjects(objects), objects)
})

test('keeps the newest objects when the shader array limit is reached', () => {
  const objects = Array.from({ length: 10 }, (_, index) => makeObject(index))
  const limited = limitSceneObjects(objects)

  assert.equal(limited.length, MAX_SCENE_OBJECTS)
  assert.equal(limited[0]?.id, 'object-2')
  assert.equal(limited.at(-1)?.id, 'object-9')
})

test('keeps the newest lights within the WebGL uniform limit', () => {
  const lights: SceneLight[] = Array.from({ length: 6 }, (_, index) => ({
    id: `light-${index}`,
    name: `Light ${index}`,
    position: [0, 2, 0],
    color: '#ffffff',
    intensity: 2,
  }))

  const limited = limitSceneLights(lights)
  assert.equal(limited.length, MAX_SCENE_LIGHTS)
  assert.equal(limited[0]?.id, 'light-2')
})

test('provides three valid classroom presets within renderer limits', () => {
  assert.equal(SCENE_PRESETS.length, 3)
  assert.equal(new Set(SCENE_PRESETS.map((preset) => preset.id)).size, 3)
  for (const preset of SCENE_PRESETS) {
    assert.ok(preset.objects.length > 0)
    assert.ok(preset.objects.length <= MAX_SCENE_OBJECTS)
    assert.ok(preset.lights.length > 0)
    assert.ok(preset.lights.length <= MAX_SCENE_LIGHTS)
    for (const object of preset.objects) assert.ok(MATERIAL_KINDS.includes(object.material))
  }
})

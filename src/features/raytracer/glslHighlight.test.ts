import assert from 'node:assert/strict'
import test from 'node:test'

import { tokenizeGlsl } from './glslHighlight.ts'

test('classifies the GLSL constructs used by the starter shader', () => {
  const source = '#version 300 es\nuniform vec3 uColor; // material\nfloat value = normalize(uColor).x + 1.0;'
  const tokens = tokenizeGlsl(source)

  assert.equal(tokens.map((token) => token.value).join(''), source)
  assert.ok(tokens.some((token) => token.kind === 'preprocessor' && token.value === '#version 300 es'))
  assert.ok(tokens.some((token) => token.kind === 'keyword' && token.value === 'uniform'))
  assert.ok(tokens.some((token) => token.kind === 'type' && token.value === 'vec3'))
  assert.ok(tokens.some((token) => token.kind === 'uniform' && token.value === 'uColor'))
  assert.ok(tokens.some((token) => token.kind === 'builtin' && token.value === 'normalize'))
  assert.ok(tokens.some((token) => token.kind === 'number' && token.value === '1.0'))
  assert.ok(tokens.some((token) => token.kind === 'comment' && token.value === '// material'))
})

test('keeps multiline comments as one highlighted token', () => {
  const source = '/* first line\nsecond line */\nvec4 color;'
  const tokens = tokenizeGlsl(source)

  assert.equal(tokens.map((token) => token.value).join(''), source)
  assert.equal(tokens[0]?.kind, 'comment')
  assert.equal(tokens[0]?.value, '/* first line\nsecond line */')
})

export type GlslTokenKind = 'plain' | 'comment' | 'preprocessor' | 'keyword' | 'type' | 'builtin' | 'number' | 'operator' | 'uniform'

export interface GlslToken {
  kind: GlslTokenKind
  value: string
}

const KEYWORDS = new Set([
  'break', 'case', 'const', 'continue', 'default', 'discard', 'do', 'else', 'for', 'if',
  'in', 'inout', 'layout', 'out', 'precision', 'return', 'struct', 'switch', 'uniform',
  'while', 'highp', 'mediump', 'lowp', 'flat', 'smooth', 'centroid',
])

const TYPES = new Set([
  'void', 'bool', 'int', 'uint', 'float', 'double',
  'vec2', 'vec3', 'vec4', 'dvec2', 'dvec3', 'dvec4',
  'bvec2', 'bvec3', 'bvec4', 'ivec2', 'ivec3', 'ivec4', 'uvec2', 'uvec3', 'uvec4',
  'mat2', 'mat3', 'mat4', 'mat2x3', 'mat2x4', 'mat3x2', 'mat3x4', 'mat4x2', 'mat4x3',
  'sampler2D', 'sampler3D', 'samplerCube', 'sampler2DShadow', 'samplerCubeShadow',
])

const BUILTINS = new Set([
  'abs', 'acos', 'asin', 'atan', 'ceil', 'clamp', 'cos', 'cross', 'distance', 'dot',
  'exp', 'floor', 'fract', 'length', 'log', 'max', 'min', 'mix', 'mod', 'normalize',
  'pow', 'radians', 'reflect', 'refract', 'sign', 'sin', 'smoothstep', 'sqrt', 'step',
  'tan', 'texture', 'transpose',
])

const TOKEN_PATTERN = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[uU]?|[A-Za-z_]\w*|[{}()[\];,.+\-*/%=<>!&|?:]+/g

const classify = (value: string): GlslTokenKind => {
  if (value.startsWith('//') || value.startsWith('/*')) return 'comment'
  if (value.startsWith('#')) return 'preprocessor'
  if (/^(?:\d|\.\d)/.test(value)) return 'number'
  if (KEYWORDS.has(value)) return 'keyword'
  if (TYPES.has(value)) return 'type'
  if (BUILTINS.has(value) || value.startsWith('gl_')) return 'builtin'
  if (/^u[A-Z]/.test(value)) return 'uniform'
  if (/^[A-Za-z_]/.test(value)) return 'plain'
  return 'operator'
}

export const tokenizeGlsl = (source: string): GlslToken[] => {
  const tokens: GlslToken[] = []
  let cursor = 0

  for (const match of source.matchAll(TOKEN_PATTERN)) {
    const index = match.index
    if (index > cursor) tokens.push({ kind: 'plain', value: source.slice(cursor, index) })
    tokens.push({ kind: classify(match[0]), value: match[0] })
    cursor = index + match[0].length
  }

  if (cursor < source.length) tokens.push({ kind: 'plain', value: source.slice(cursor) })
  return tokens
}

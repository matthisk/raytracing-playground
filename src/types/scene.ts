export type Vec3 = [number, number, number]

export type SceneObjectKind = 'sphere' | 'box'
export type MaterialKind = 'diffuse' | 'glass' | 'mirror'
export type TransformMode = 'translate' | 'scale'

export const MATERIAL_KINDS: readonly MaterialKind[] = ['diffuse', 'glass', 'mirror']

export const MATERIAL_LABELS: Record<MaterialKind, string> = {
  diffuse: 'Diffuse',
  glass: 'Glass',
  mirror: 'Mirror',
}

export interface SceneObject {
  id: string
  kind: SceneObjectKind
  name: string
  position: Vec3
  scale: Vec3
  color: string
  material: MaterialKind
}

export interface SceneLight {
  id: string
  name: string
  position: Vec3
  color: string
  intensity: number
}

export interface CameraState {
  position: Vec3
  target: Vec3
  fov: number
}

export interface ScenePreset {
  id: string
  name: string
  description: string
  camera: CameraState
  objects: SceneObject[]
  lights: SceneLight[]
}

export const MAX_SCENE_OBJECTS = 8
export const MAX_SCENE_LIGHTS = 4

export const limitSceneObjects = (objects: SceneObject[]) => objects.slice(-MAX_SCENE_OBJECTS)
export const limitSceneLights = (lights: SceneLight[]) => lights.slice(-MAX_SCENE_LIGHTS)

export const SCENE_PRESETS: ScenePreset[] = [
  {
    id: 'starter-shapes',
    name: 'Starter shapes',
    description: 'A balanced sphere and box scene for first intersections.',
    camera: { position: [5.4, 3.8, 6.4], target: [0, 0.75, 0], fov: 45 },
    objects: [
      { id: 'starter-sunset-sphere', kind: 'sphere', name: 'Sunset sphere', position: [-1.35, 0.85, 0.2], scale: [0.85, 0.85, 0.85], color: '#fb6b55', material: 'diffuse' },
      { id: 'starter-golden-cube', kind: 'box', name: 'Golden cube', position: [0.85, 0.65, 0.55], scale: [1.3, 1.3, 1.3], color: '#f6c85f', material: 'diffuse' },
      { id: 'starter-blue-sphere', kind: 'sphere', name: 'Blue sphere', position: [1.5, 0.45, -1.15], scale: [0.45, 0.45, 0.45], color: '#4da6ff', material: 'diffuse' },
    ],
    lights: [
      { id: 'starter-key', name: 'Warm key', position: [-3.5, 5, 4], color: '#fff0c2', intensity: 2.8 },
    ],
  },
  {
    id: 'sphere-study',
    name: 'Sphere study',
    description: 'Four radii under opposing warm and cool lights.',
    camera: { position: [6.4, 3.6, 7.4], target: [0, 0.8, 0], fov: 43 },
    objects: [
      { id: 'study-s1', kind: 'sphere', name: 'Small coral', position: [-2.2, 0.38, 0.4], scale: [0.38, 0.38, 0.38], color: '#ff786a', material: 'diffuse' },
      { id: 'study-s2', kind: 'sphere', name: 'Amber', position: [-0.85, 0.65, -0.2], scale: [0.65, 0.65, 0.65], color: '#ffc857', material: 'diffuse' },
      { id: 'study-s3', kind: 'sphere', name: 'Violet', position: [0.8, 0.95, 0.15], scale: [0.95, 0.95, 0.95], color: '#9b8afb', material: 'diffuse' },
      { id: 'study-s4', kind: 'sphere', name: 'Tiny cyan', position: [2.25, 0.28, -0.5], scale: [0.28, 0.28, 0.28], color: '#56d7da', material: 'diffuse' },
    ],
    lights: [
      { id: 'study-warm', name: 'Warm light', position: [-3, 4.5, 3], color: '#ffb36b', intensity: 2.6 },
      { id: 'study-cool', name: 'Cool light', position: [3.5, 3, -2], color: '#78aaff', intensity: 2.1 },
    ],
  },
  {
    id: 'light-lab',
    name: 'Colored light lab',
    description: 'Neutral geometry reveals additive colored lighting.',
    camera: { position: [6.2, 4.2, 7.2], target: [0, 0.9, 0], fov: 46 },
    objects: [
      { id: 'lab-column-left', kind: 'box', name: 'Tall column', position: [-1.8, 1.25, 0], scale: [0.8, 2.5, 0.8], color: '#d8dbe2', material: 'diffuse' },
      { id: 'lab-center-sphere', kind: 'sphere', name: 'Center sphere', position: [0, 0.9, 0.25], scale: [0.9, 0.9, 0.9], color: '#e5e7eb', material: 'diffuse' },
      { id: 'lab-step', kind: 'box', name: 'Wide step', position: [1.8, 0.4, -0.35], scale: [1.8, 0.8, 1.2], color: '#c9ced8', material: 'diffuse' },
      { id: 'lab-back-sphere', kind: 'sphere', name: 'Back sphere', position: [0.5, 0.48, -1.8], scale: [0.48, 0.48, 0.48], color: '#f2f3f5', material: 'diffuse' },
    ],
    lights: [
      { id: 'lab-magenta', name: 'Magenta light', position: [-2.8, 2.8, 2.2], color: '#ff4fa3', intensity: 3.2 },
      { id: 'lab-cyan', name: 'Cyan light', position: [2.8, 2.4, 1.4], color: '#42d9ff', intensity: 3 },
      { id: 'lab-rim', name: 'Violet rim', position: [0, 3.8, -2.8], color: '#8b6cff', intensity: 2.2 },
    ],
  },
]

export const INITIAL_PRESET = SCENE_PRESETS[0]
export const INITIAL_CAMERA = INITIAL_PRESET.camera
export const INITIAL_SCENE = INITIAL_PRESET.objects
export const INITIAL_LIGHTS = INITIAL_PRESET.lights

import { useCallback, useState } from 'react'

import { ReferenceViewport } from './components/viewport/ReferenceViewport'
import { RaytracerViewport } from './features/raytracer/RaytracerViewport'
import { ShaderPanel } from './features/raytracer/ShaderPanel'
import { ScenePanel } from './features/scene-editor/ScenePanel'
import { DEFAULT_FRAGMENT_SHADER } from './shaders/defaultFragment'
import {
  INITIAL_CAMERA,
  INITIAL_LIGHTS,
  INITIAL_PRESET,
  INITIAL_SCENE,
  limitSceneLights,
  limitSceneObjects,
  SCENE_PRESETS,
} from './types/scene'
import type {
  CameraState,
  SceneLight,
  SceneObject,
  SceneObjectKind,
  TransformMode,
} from './types/scene'

type RenderMode = 'reference' | 'raytracer'

let nextEntityNumber = 1

export function App() {
  const [objects, setObjects] = useState<SceneObject[]>(INITIAL_SCENE)
  const [lights, setLights] = useState<SceneLight[]>(INITIAL_LIGHTS)
  const [selectedId, setSelectedId] = useState<string | null>(INITIAL_SCENE[0].id)
  const [camera, setCamera] = useState<CameraState>(INITIAL_CAMERA)
  const [transformMode, setTransformMode] = useState<TransformMode>('translate')
  const [presetId, setPresetId] = useState(INITIAL_PRESET.id)
  const [renderMode, setRenderMode] = useState<RenderMode>('reference')
  const [shaderOpen, setShaderOpen] = useState(true)
  const [shaderDraft, setShaderDraft] = useState(DEFAULT_FRAGMENT_SHADER)
  const [activeShader, setActiveShader] = useState(DEFAULT_FRAGMENT_SHADER)
  const [shaderError, setShaderError] = useState<string | null>(null)

  const markCustom = () => setPresetId('custom')

  const updateObject = useCallback((id: string, patch: Partial<SceneObject>) => {
    setObjects((current) => current.map((object) => (object.id === id ? { ...object, ...patch } : object)))
    setPresetId('custom')
  }, [])

  const updateLight = useCallback((id: string, patch: Partial<SceneLight>) => {
    setLights((current) => current.map((light) => (light.id === id ? { ...light, ...patch } : light)))
    setPresetId('custom')
  }, [])

  const addObject = (kind: SceneObjectKind) => {
    const number = nextEntityNumber++
    const id = `${kind}-${Date.now()}-${number}`
    const isSphere = kind === 'sphere'
    const object: SceneObject = {
      id,
      kind,
      name: `${isSphere ? 'Sphere' : 'Cube'} ${objects.filter((item) => item.kind === kind).length + 1}`,
      position: [0, isSphere ? 0.65 : 0.55, 0],
      scale: isSphere ? [0.65, 0.65, 0.65] : [1.1, 1.1, 1.1],
      color: isSphere ? '#8b7cf6' : '#5ed4a8',
    }
    setObjects((current) => limitSceneObjects([...current, object]))
    setSelectedId(id)
    setTransformMode('translate')
    markCustom()
  }

  const addLight = () => {
    const number = nextEntityNumber++
    const light: SceneLight = {
      id: `light-${Date.now()}-${number}`,
      name: `Point light ${lights.length + 1}`,
      position: [0, 3, 2],
      color: '#fff2c2',
      intensity: 2.5,
    }
    setLights((current) => limitSceneLights([...current, light]))
    setSelectedId(light.id)
    setTransformMode('translate')
    markCustom()
  }

  const deleteEntity = (id: string) => {
    setObjects((current) => current.filter((object) => object.id !== id))
    setLights((current) => current.filter((light) => light.id !== id))
    setSelectedId(null)
    markCustom()
  }

  const selectEntity = (id: string | null) => {
    setSelectedId(id)
    if (lights.some((light) => light.id === id)) setTransformMode('translate')
  }

  const applyPreset = (id: string) => {
    const preset = SCENE_PRESETS.find((candidate) => candidate.id === id)
    if (!preset) return
    setObjects(preset.objects.map((object) => ({ ...object, position: [...object.position], scale: [...object.scale] })))
    setLights(preset.lights.map((light) => ({ ...light, position: [...light.position] })))
    setCamera({ ...preset.camera, position: [...preset.camera.position], target: [...preset.camera.target] })
    setSelectedId(preset.objects[0]?.id ?? preset.lights[0]?.id ?? null)
    setTransformMode('translate')
    setPresetId(preset.id)
  }

  const applyShader = () => {
    setShaderError(null)
    setActiveShader(shaderDraft)
    setRenderMode('raytracer')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true"><i /></span>
          <span><strong>Raylab</strong><small>Tracing playground</small></span>
        </div>
        <div className="mode-switch" aria-label="Renderer selection">
          <button type="button" className={renderMode === 'reference' ? 'is-active' : ''} onClick={() => setRenderMode('reference')}>
            <span className="mode-icon">◇</span>
            <span className="mode-copy"><strong>Three.js</strong><small>Reference</small></span>
          </button>
          <button type="button" className={renderMode === 'raytracer' ? 'is-active' : ''} onClick={() => setRenderMode('raytracer')}>
            <span className="mode-icon">⌁</span>
            <span className="mode-copy"><strong>Ray tracer</strong><small>Your shader</small></span>
          </button>
        </div>
        <div className="topbar-actions">
          <span className="saved-status"><i /> Local session</span>
          <button type="button" className="shader-toggle" onClick={() => setShaderOpen((open) => !open)}>
            <span>&lt;/&gt;</span>{shaderOpen ? 'Hide shader' : 'Edit shader'}
          </button>
        </div>
      </header>

      <div className={shaderOpen ? 'workspace' : 'workspace shader-is-closed'}>
        <ScenePanel
          objects={objects}
          lights={lights}
          presets={SCENE_PRESETS}
          presetId={presetId}
          selectedId={selectedId}
          transformMode={transformMode}
          onAddObject={addObject}
          onAddLight={addLight}
          onObjectChange={updateObject}
          onLightChange={updateLight}
          onDelete={deleteEntity}
          onPresetChange={applyPreset}
          onSelect={selectEntity}
          onTransformModeChange={setTransformMode}
        />

        <section className="viewport-stage">
          {renderMode === 'reference' ? (
            <ReferenceViewport
              cameraState={camera}
              lights={lights}
              objects={objects}
              selectedId={selectedId}
              transformMode={transformMode}
              onCameraChange={setCamera}
              onLightChange={updateLight}
              onObjectChange={updateObject}
              onSelect={selectEntity}
            />
          ) : (
            <RaytracerViewport
              cameraState={camera}
              fragmentShader={activeShader}
              lights={lights}
              objects={objects}
              onCameraChange={setCamera}
              onShaderError={setShaderError}
            />
          )}
          <div className="viewport-badge">
            <span className={renderMode === 'reference' ? 'status-dot status-dot--blue' : 'status-dot'} />
            {renderMode === 'reference' ? 'Three.js reference' : 'Custom WebGL shader'}
          </div>
          <div className="camera-readout">
            <span>CAMERA</span>
            {camera.position.map((value, index) => <code key={index}>{value.toFixed(1)}</code>)}
          </div>
          <div className="viewport-tip">
            <span>⌘</span>
            {renderMode === 'reference' ? `${transformMode === 'scale' ? 'Drag handles to resize' : 'Drag arrows to move'} the selection` : 'Drag to orbit · scroll to zoom'}
          </div>
        </section>

        {shaderOpen && (
          <ShaderPanel
            draft={shaderDraft}
            error={shaderError}
            isDirty={shaderDraft !== activeShader}
            onApply={applyShader}
            onChange={setShaderDraft}
            onClose={() => setShaderOpen(false)}
            onReset={() => setShaderDraft(DEFAULT_FRAGMENT_SHADER)}
          />
        )}
      </div>
    </main>
  )
}

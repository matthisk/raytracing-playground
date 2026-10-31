import { MATERIAL_KINDS, MATERIAL_LABELS } from '../../types/scene'
import type {
  MaterialKind,
  SceneLight,
  SceneObject,
  SceneObjectKind,
  ScenePreset,
  TransformMode,
  Vec3,
} from '../../types/scene'

interface ScenePanelProps {
  objects: SceneObject[]
  lights: SceneLight[]
  presets: ScenePreset[]
  presetId: string
  selectedId: string | null
  transformMode: TransformMode
  onAddObject: (kind: SceneObjectKind) => void
  onAddLight: () => void
  onObjectChange: (id: string, patch: Partial<SceneObject>) => void
  onLightChange: (id: string, patch: Partial<SceneLight>) => void
  onDelete: (id: string) => void
  onPresetChange: (id: string) => void
  onSelect: (id: string | null) => void
  onTransformModeChange: (mode: TransformMode) => void
}

const ObjectIcon = ({ kind }: { kind: SceneObjectKind }) => (
  <span className={`object-icon object-icon--${kind}`} aria-hidden="true" />
)

const LightIcon = () => <span className="light-icon" aria-hidden="true">✦</span>

const clampScale = (value: number) => Math.max(0.15, Math.min(4, value || 0.15))

export function ScenePanel({
  objects,
  lights,
  presets,
  presetId,
  selectedId,
  transformMode,
  onAddObject,
  onAddLight,
  onObjectChange,
  onLightChange,
  onDelete,
  onPresetChange,
  onSelect,
  onTransformModeChange,
}: ScenePanelProps) {
  const selectedObject = objects.find((object) => object.id === selectedId)
  const selectedLight = lights.find((light) => light.id === selectedId)

  const updatePosition = (position: Vec3, axis: number, value: number) => {
    const nextPosition = [...position] as Vec3
    nextPosition[axis] = value
    if (selectedObject) onObjectChange(selectedObject.id, { position: nextPosition })
    if (selectedLight) onLightChange(selectedLight.id, { position: nextPosition })
  }

  const updateScale = (axis: number, value: number) => {
    if (!selectedObject) return
    const size = clampScale(value)
    if (selectedObject.kind === 'sphere') {
      onObjectChange(selectedObject.id, { scale: [size, size, size] })
      return
    }
    const scale = [...selectedObject.scale] as Vec3
    scale[axis] = size
    onObjectChange(selectedObject.id, { scale })
  }

  const selectedPosition = selectedObject?.position ?? selectedLight?.position

  return (
    <aside className="scene-panel">
      <div className="panel-heading">
        <div><span className="eyebrow">World</span><h2>Scene</h2></div>
        <span className="count-pill">{objects.length + lights.length}</span>
      </div>

      <label className="preset-picker">
        <span>Example scene</span>
        <select name="scene-preset" value={presetId} onChange={(event) => onPresetChange(event.target.value)}>
          {presetId === 'custom' && <option value="custom" disabled>Custom scene</option>}
          {presets.map((preset) => <option value={preset.id} key={preset.id}>{preset.name}</option>)}
        </select>
        <small>{presets.find((preset) => preset.id === presetId)?.description ?? 'Your edited version of an example scene.'}</small>
      </label>

      <div className="add-buttons">
        <button type="button" onClick={() => onAddObject('sphere')}><ObjectIcon kind="sphere" />Sphere<span>+</span></button>
        <button type="button" onClick={() => onAddObject('box')}><ObjectIcon kind="box" />Cube<span>+</span></button>
        <button type="button" className="add-light" onClick={onAddLight}><LightIcon />Point light<span>+</span></button>
      </div>

      <div className="entity-list" aria-label="Scene entities">
        <span className="list-label">Geometry</span>
        {objects.map((object) => (
          <button type="button" className={object.id === selectedId ? 'object-row is-selected' : 'object-row'} key={object.id} onClick={() => onSelect(object.id)}>
            <ObjectIcon kind={object.kind} />
            <span><strong>{object.name}</strong><small>{MATERIAL_LABELS[object.material]} · {object.scale.map((value) => value.toFixed(1)).join(' × ')}</small></span>
            <span className="row-chevron">›</span>
          </button>
        ))}
        <span className="list-label list-label--lights">Lights</span>
        {lights.map((light) => (
          <button type="button" className={light.id === selectedId ? 'object-row is-selected' : 'object-row'} key={light.id} onClick={() => onSelect(light.id)}>
            <LightIcon />
            <span><strong>{light.name}</strong><small>{light.intensity.toFixed(1)} intensity</small></span>
            <span className="row-chevron">›</span>
          </button>
        ))}
      </div>

      {(selectedObject || selectedLight) ? (
        <div className="inspector">
          <div className="inspector-title">
            <span>{selectedObject ? 'Transform & material' : 'Point light'}</span>
            <button type="button" className="text-button danger" onClick={() => onDelete((selectedObject ?? selectedLight)!.id)}>Delete</button>
          </div>

          {selectedObject && (
            <div className="transform-switch" aria-label="Transform tool">
              <button type="button" className={transformMode === 'translate' ? 'is-active' : ''} onClick={() => onTransformModeChange('translate')}>↗ Move</button>
              <button type="button" className={transformMode === 'scale' ? 'is-active' : ''} onClick={() => onTransformModeChange('scale')}>↔ Resize</button>
            </div>
          )}

          <label>
            Name
            <input
              name="entity-name"
              value={(selectedObject ?? selectedLight)!.name}
              onChange={(event) => selectedObject
                ? onObjectChange(selectedObject.id, { name: event.target.value })
                : onLightChange(selectedLight!.id, { name: event.target.value })}
            />
          </label>

          {selectedObject && (
            <label className="material-field">
              Material
              <select
                name="object-material"
                value={selectedObject.material}
                onChange={(event) => onObjectChange(selectedObject.id, { material: event.target.value as MaterialKind })}
              >
                {MATERIAL_KINDS.map((material) => (
                  <option value={material} key={material}>{MATERIAL_LABELS[material]}</option>
                ))}
              </select>
              <small>
                {selectedObject.material === 'glass'
                  ? 'Refracts rays through the object.'
                  : selectedObject.material === 'mirror'
                    ? 'Reflects rays from the surface.'
                    : 'Scatters direct light from the surface.'}
              </small>
            </label>
          )}

          <div className="field-label">Position</div>
          <div className="vector-inputs">
            {(['X', 'Y', 'Z'] as const).map((axis, index) => (
              <label key={axis}><span>{axis}</span><input type="number" name={`position-${axis.toLowerCase()}`} step="0.1" value={Number(selectedPosition![index].toFixed(2))} onChange={(event) => updatePosition(selectedPosition!, index, Number(event.target.value))} /></label>
            ))}
          </div>

          {selectedObject && (
            <>
              <div className="field-label">{selectedObject.kind === 'sphere' ? 'Radius' : 'Dimensions'}</div>
              <div className={selectedObject.kind === 'sphere' ? 'size-input' : 'vector-inputs'}>
                {(selectedObject.kind === 'sphere' ? ['R'] : ['X', 'Y', 'Z']).map((axis, index) => (
                  <label key={axis}><span>{axis}</span><input type="number" name={`scale-${axis.toLowerCase()}`} min="0.15" max="4" step="0.05" value={Number(selectedObject.scale[index].toFixed(2))} onChange={(event) => {
                    const value = event.currentTarget.valueAsNumber
                    if (!Number.isNaN(value)) updateScale(index, value)
                  }} /></label>
                ))}
              </div>
            </>
          )}

          {selectedLight && (
            <label>
              Intensity
              <input type="number" name="light-intensity" min="0" max="10" step="0.1" value={selectedLight.intensity} onChange={(event) => {
                const value = event.currentTarget.valueAsNumber
                if (!Number.isNaN(value)) onLightChange(selectedLight.id, { intensity: Math.max(0, Math.min(10, value)) })
              }} />
            </label>
          )}

          <label className="color-field">
            {selectedObject ? 'Material color' : 'Light color'}
            <span>
              <input type="color" name="entity-color" value={(selectedObject ?? selectedLight)!.color} onChange={(event) => selectedObject ? onObjectChange(selectedObject.id, { color: event.target.value }) : onLightChange(selectedLight!.id, { color: event.target.value })} />
              <code>{(selectedObject ?? selectedLight)!.color.toUpperCase()}</code>
            </span>
          </label>
        </div>
      ) : <div className="empty-inspector">Select geometry or a light to inspect it.</div>}

      <div className="scene-help"><span>◎</span><p><strong>Viewport controls</strong>Move and resize with the gizmo. Spheres resize uniformly to match the shader math.</p></div>
    </aside>
  )
}

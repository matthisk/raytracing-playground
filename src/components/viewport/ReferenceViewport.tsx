import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'

import type { CameraState, SceneLight, SceneObject, TransformMode, Vec3 } from '../../types/scene'

interface ReferenceViewportProps {
  cameraState: CameraState
  lights: SceneLight[]
  objects: SceneObject[]
  selectedId: string | null
  transformMode: TransformMode
  onCameraChange: (camera: CameraState) => void
  onLightChange: (id: string, patch: Partial<SceneLight>) => void
  onObjectChange: (id: string, patch: Partial<SceneObject>) => void
  onSelect: (id: string | null) => void
}

const makeGeometry = (kind: SceneObject['kind']) => kind === 'sphere'
  ? new THREE.SphereGeometry(1, 48, 32)
  : new THREE.BoxGeometry(1, 1, 1)

const makeMaterial = () => new THREE.MeshPhysicalMaterial()

const configureMaterial = (material: THREE.MeshPhysicalMaterial, object: SceneObject) => {
  material.color.set(object.color)
  material.attenuationColor.set(object.color)
  material.attenuationDistance = object.material === 'glass' ? 2.5 : Infinity
  material.ior = 1.5
  material.metalness = object.material === 'mirror' ? 1 : 0.06
  material.roughness = object.material === 'diffuse' ? 0.42 : 0.04
  material.thickness = object.material === 'glass' ? 0.8 : 0
  material.transmission = object.material === 'glass' ? 0.96 : 0
  material.needsUpdate = true
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

const disposeObject3D = (root: THREE.Object3D) => {
  root.traverse((child) => {
    if (child instanceof THREE.PointLight) child.dispose()

    const renderable = child as THREE.Object3D & {
      geometry?: THREE.BufferGeometry
      material?: THREE.Material | THREE.Material[]
    }
    renderable.geometry?.dispose()
    if (Array.isArray(renderable.material)) {
      renderable.material.forEach((material) => material.dispose())
    } else {
      renderable.material?.dispose()
    }
  })
}

export function ReferenceViewport({
  cameraState,
  lights,
  objects,
  selectedId,
  transformMode,
  onCameraChange,
  onLightChange,
  onObjectChange,
  onSelect,
}: ReferenceViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const transformRef = useRef<TransformControls | null>(null)
  const meshesRef = useRef(new Map<string, THREE.Mesh>())
  const lightGroupsRef = useRef(new Map<string, THREE.Group>())
  const pickablesRef = useRef(new Map<string, THREE.Object3D>())
  const animationRef = useRef<number | null>(null)
  const renderRef = useRef<(updateShadows?: boolean) => void>(() => undefined)
  const onCameraChangeRef = useRef(onCameraChange)
  const onLightChangeRef = useRef(onLightChange)
  const onObjectChangeRef = useRef(onObjectChange)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onCameraChangeRef.current = onCameraChange
    onLightChangeRef.current = onLightChange
    onObjectChangeRef.current = onObjectChange
    onSelectRef.current = onSelect
  }, [onCameraChange, onLightChange, onObjectChange, onSelect])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const meshes = meshesRef.current
    const lightGroups = lightGroupsRef.current
    const pickables = pickablesRef.current
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#11141a')
    scene.fog = new THREE.Fog('#11141a', 12, 25)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(cameraState.fov, 1, 0.1, 100)
    camera.position.fromArray(cameraState.position)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    container.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight('#b9c7df', 0.32))

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#20242c', roughness: 0.92, metalness: 0.05 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    floor.name = 'floor'
    scene.add(floor)

    const grid = new THREE.GridHelper(40, 40, '#424954', '#2e343d')
    grid.position.y = 0.002
    scene.add(grid)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.target.fromArray(cameraState.target)
    controls.minDistance = 2
    controls.maxDistance = 18
    controls.maxPolarAngle = Math.PI / 2 - 0.03
    controlsRef.current = controls

    const transform = new TransformControls(camera, renderer.domElement)
    transform.setMode('translate')
    transform.setSpace('world')
    transform.setSize(0.78)
    transformRef.current = transform
    scene.add(transform.getHelper())

    transform.addEventListener('dragging-changed', (event) => {
      controls.enabled = !event.value
    })
    transform.addEventListener('objectChange', () => {
      const selected = transform.object
      const id = selected?.userData.sceneId as string | undefined
      const entityType = selected?.userData.entityType as 'object' | 'light' | undefined
      if (!selected || !id || !entityType) return

      if (entityType === 'light') {
        selected.position.y = Math.max(0.2, selected.position.y)
        renderRef.current(true)
        onLightChangeRef.current(id, { position: selected.position.toArray() as Vec3 })
        return
      }

      const kind = selected.userData.objectKind as SceneObject['kind']
      const nextScale = selected.scale.toArray().map((value) => clamp(value, 0.15, 4)) as Vec3
      if (kind === 'sphere') {
        const axis = transform.axis
        const axisIndex = axis === 'X' ? 0 : axis === 'Y' ? 1 : axis === 'Z' ? 2 : 0
        const uniformSize = nextScale[axisIndex]
        nextScale.fill(uniformSize)
        selected.scale.setScalar(uniformSize)
      } else {
        selected.scale.fromArray(nextScale)
      }
      renderRef.current(true)
      onObjectChangeRef.current(id, {
        position: selected.position.toArray() as Vec3,
        scale: nextScale,
      })
    })

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const handlePointerDown = (event: PointerEvent) => {
      if (transform.dragging) return
      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects([...pickables.values()], false)
      onSelectRef.current((hits[0]?.object.userData.sceneId as string | undefined) ?? null)
    }
    renderer.domElement.addEventListener('pointerdown', handlePointerDown)

    const render = (updateShadows = false) => {
      if (updateShadows) {
        renderer.shadowMap.needsUpdate = true
        for (const group of lightGroups.values()) {
          const point = group.getObjectByName('source') as THREE.PointLight | undefined
          if (point) point.shadow.needsUpdate = true
        }
      }
      renderer.render(scene, camera)
    }
    renderRef.current = render

    let controlsActive = false
    let isSettlingControls = false
    const syncCamera = () => {
      onCameraChangeRef.current({ position: camera.position.toArray() as Vec3, target: controls.target.toArray() as Vec3, fov: camera.fov })
      render(false)
    }
    const settleControls = () => {
      animationRef.current = null
      isSettlingControls = true
      const changed = controls.update()
      isSettlingControls = false
      if (controlsActive || changed) animationRef.current = window.requestAnimationFrame(settleControls)
    }
    const scheduleControls = () => {
      if (animationRef.current === null) animationRef.current = window.requestAnimationFrame(settleControls)
    }
    const handleControlsStart = () => {
      controlsActive = true
      scheduleControls()
    }
    const handleControlsEnd = () => {
      controlsActive = false
      scheduleControls()
    }
    const handleControlsChange = () => {
      syncCamera()
      if (!isSettlingControls) scheduleControls()
    }
    controls.addEventListener('start', handleControlsStart)
    controls.addEventListener('end', handleControlsEnd)
    controls.addEventListener('change', handleControlsChange)

    const resize = () => {
      const width = container.clientWidth
      const height = container.clientHeight
      if (width === 0 || height === 0) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      render(false)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
    resize()

    return () => {
      if (animationRef.current !== null) window.cancelAnimationFrame(animationRef.current)
      resizeObserver.disconnect()
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      controls.removeEventListener('start', handleControlsStart)
      controls.removeEventListener('end', handleControlsEnd)
      controls.removeEventListener('change', handleControlsChange)
      scene.remove(transform.getHelper())
      transform.dispose()
      controls.dispose()
      disposeObject3D(scene)
      renderer.dispose()
      renderer.domElement.remove()
      scene.clear()
      sceneRef.current = null
      cameraRef.current = null
      controlsRef.current = null
      transformRef.current = null
      renderRef.current = () => undefined
      meshes.clear()
      lightGroups.clear()
      pickables.clear()
    }
    // The viewport owns the imperative renderer for its full lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    const activeIds = new Set(objects.map((object) => object.id))
    for (const [id, mesh] of meshesRef.current) {
      if (!activeIds.has(id)) {
        scene.remove(mesh)
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
        meshesRef.current.delete(id)
        pickablesRef.current.delete(id)
      }
    }
    for (const object of objects) {
      let mesh = meshesRef.current.get(object.id)
      if (!mesh) {
        mesh = new THREE.Mesh(makeGeometry(object.kind), makeMaterial())
        mesh.userData = { sceneId: object.id, entityType: 'object', objectKind: object.kind }
        mesh.receiveShadow = true
        scene.add(mesh)
        meshesRef.current.set(object.id, mesh)
        pickablesRef.current.set(object.id, mesh)
      }
      mesh.position.fromArray(object.position)
      mesh.scale.fromArray(object.scale)
      mesh.castShadow = object.material !== 'glass'
      configureMaterial(mesh.material as THREE.MeshPhysicalMaterial, object)
    }
    renderRef.current(true)
  }, [objects])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return
    const activeIds = new Set(lights.map((light) => light.id))
    for (const [id, group] of lightGroupsRef.current) {
      if (!activeIds.has(id)) {
        scene.remove(group)
        disposeObject3D(group)
        lightGroupsRef.current.delete(id)
        pickablesRef.current.delete(id)
      }
    }
    for (const light of lights) {
      let group = lightGroupsRef.current.get(light.id)
      if (!group) {
        group = new THREE.Group()
        group.userData = { sceneId: light.id, entityType: 'light' }
        const point = new THREE.PointLight(light.color, light.intensity * 60, 0, 2)
        point.castShadow = true
        point.shadow.autoUpdate = false
        point.shadow.mapSize.set(512, 512)
        point.name = 'source'
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshBasicMaterial({ color: light.color }))
        bulb.userData = { sceneId: light.id, entityType: 'light' }
        bulb.name = 'bulb'
        group.add(point, bulb)
        scene.add(group)
        lightGroupsRef.current.set(light.id, group)
        pickablesRef.current.set(light.id, bulb)
      }
      group.position.fromArray(light.position)
      const point = group.getObjectByName('source') as THREE.PointLight
      const bulb = group.getObjectByName('bulb') as THREE.Mesh
      point.color.set(light.color)
      point.intensity = light.intensity * 60
      ;(bulb.material as THREE.MeshBasicMaterial).color.set(light.color)
    }
    renderRef.current(true)
  }, [lights])

  useEffect(() => {
    const transform = transformRef.current
    if (!transform) return
    const selectedObject = selectedId ? meshesRef.current.get(selectedId) : undefined
    const selectedLight = selectedId ? lightGroupsRef.current.get(selectedId) : undefined
    const selected = selectedObject ?? selectedLight
    if (selected) {
      transform.attach(selected)
      transform.setMode(selectedLight ? 'translate' : transformMode)
    } else transform.detach()
    renderRef.current(false)
  }, [selectedId, transformMode, objects, lights])

  useEffect(() => {
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return
    const changed = camera.position.x !== cameraState.position[0]
      || camera.position.y !== cameraState.position[1]
      || camera.position.z !== cameraState.position[2]
      || controls.target.x !== cameraState.target[0]
      || controls.target.y !== cameraState.target[1]
      || controls.target.z !== cameraState.target[2]
      || camera.fov !== cameraState.fov
    if (!changed) return
    camera.position.fromArray(cameraState.position)
    camera.fov = cameraState.fov
    camera.updateProjectionMatrix()
    controls.target.fromArray(cameraState.target)
    controls.update()
    renderRef.current(false)
  }, [cameraState])

  return <div className="viewport-canvas" ref={containerRef} aria-label="Three.js reference viewport" />
}

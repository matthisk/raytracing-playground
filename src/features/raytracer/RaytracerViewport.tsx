import { useEffect, useRef, useState } from 'react'

import { MAX_SCENE_LIGHTS, MAX_SCENE_OBJECTS } from '../../types/scene'
import type { CameraState, SceneLight, SceneObject, Vec3 } from '../../types/scene'

interface RaytracerViewportProps {
  cameraState: CameraState
  fragmentShader: string
  lights: SceneLight[]
  objects: SceneObject[]
  onCameraChange: (camera: CameraState) => void
  onShaderError: (error: string | null) => void
}

const VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const hexToRgb = (hex: string): Vec3 => {
  const value = Number.parseInt(hex.replace('#', ''), 16)
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}

const materialToShaderId = (material: SceneObject['material']) => {
  if (material === 'glass') return 1
  if (material === 'mirror') return 2
  return 0
}

const normalize = (vector: Vec3): Vec3 => {
  const length = Math.hypot(...vector) || 1
  return vector.map((value) => value / length) as Vec3
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

const compileShader = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a WebGL shader.')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const details = gl.getShaderInfoLog(shader) ?? 'Unknown shader error'
    gl.deleteShader(shader)
    throw new Error(details.replace(/^ERROR: /gm, 'Line '))
  }
  return shader
}

const createProgram = (gl: WebGL2RenderingContext, fragmentSource: string) => {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const program = gl.createProgram()
  if (!program) throw new Error('Could not create a WebGL program.')
  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)
  gl.deleteShader(vertexShader)
  gl.deleteShader(fragmentShader)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const details = gl.getProgramInfoLog(program) ?? 'Unknown program link error'
    gl.deleteProgram(program)
    throw new Error(details)
  }
  return program
}

export function RaytracerViewport({
  cameraState,
  fragmentShader,
  lights,
  objects,
  onCameraChange,
  onShaderError,
}: RaytracerViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const programRef = useRef<WebGLProgram | null>(null)
  const glRef = useRef<WebGL2RenderingContext | null>(null)
  const renderRef = useRef<() => void>(() => undefined)
  const cameraRef = useRef(cameraState)
  const lightsRef = useRef(lights)
  const objectsRef = useRef(objects)
  const dragRef = useRef<{ x: number; y: number } | null>(null)
  const onCameraChangeRef = useRef(onCameraChange)
  const onShaderErrorRef = useRef(onShaderError)
  const [contextMissing, setContextMissing] = useState(false)

  useEffect(() => {
    cameraRef.current = cameraState
    lightsRef.current = lights
    objectsRef.current = objects
    onCameraChangeRef.current = onCameraChange
    onShaderErrorRef.current = onShaderError
    renderRef.current()
  }, [cameraState, lights, objects, onCameraChange, onShaderError])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl2', { antialias: false })
    if (!gl) {
      setContextMissing(true)
      return
    }
    glRef.current = gl

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 2)
      const width = Math.max(1, Math.floor(canvas.clientWidth * scale))
      const height = Math.max(1, Math.floor(canvas.clientHeight * scale))
      if (canvas.width === width && canvas.height === height) return
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, canvas.width, canvas.height)
      renderRef.current()
    }

    const render = () => {
      const program = programRef.current
      if (program) {
        gl.useProgram(program)
        const positionLocation = gl.getAttribLocation(program, 'aPosition')
        if (positionLocation >= 0) {
          gl.enableVertexAttribArray(positionLocation)
          gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0)
        }

        const camera = cameraRef.current
        const forward = normalize([
          camera.target[0] - camera.position[0],
          camera.target[1] - camera.position[1],
          camera.target[2] - camera.position[2],
        ])
        const right = normalize(cross(forward, [0, 1, 0]))
        const up = normalize(cross(right, forward))

        gl.uniform2f(gl.getUniformLocation(program, 'uResolution'), canvas.width, canvas.height)
        gl.uniform3fv(gl.getUniformLocation(program, 'uCameraPosition'), camera.position)
        gl.uniform3fv(gl.getUniformLocation(program, 'uCameraForward'), forward)
        gl.uniform3fv(gl.getUniformLocation(program, 'uCameraRight'), right)
        gl.uniform3fv(gl.getUniformLocation(program, 'uCameraUp'), up)
        gl.uniform1f(gl.getUniformLocation(program, 'uCameraFov'), camera.fov)
        const sceneObjects = objectsRef.current
        gl.uniform1i(gl.getUniformLocation(program, 'uObjectCount'), Math.min(sceneObjects.length, MAX_SCENE_OBJECTS))

        const kinds = new Int32Array(MAX_SCENE_OBJECTS)
        const materials = new Int32Array(MAX_SCENE_OBJECTS)
        const positions = new Float32Array(MAX_SCENE_OBJECTS * 3)
        const scales = new Float32Array(MAX_SCENE_OBJECTS * 3)
        const colors = new Float32Array(MAX_SCENE_OBJECTS * 3)
        sceneObjects.slice(0, MAX_SCENE_OBJECTS).forEach((object, index) => {
          kinds[index] = object.kind === 'sphere' ? 0 : 1
          materials[index] = materialToShaderId(object.material)
          positions.set(object.position, index * 3)
          scales.set(object.scale, index * 3)
          colors.set(hexToRgb(object.color), index * 3)
        })
        gl.uniform1iv(gl.getUniformLocation(program, 'uObjectKinds[0]'), kinds)
        gl.uniform1iv(gl.getUniformLocation(program, 'uObjectMaterials[0]'), materials)
        gl.uniform3fv(gl.getUniformLocation(program, 'uObjectPositions[0]'), positions)
        gl.uniform3fv(gl.getUniformLocation(program, 'uObjectScales[0]'), scales)
        gl.uniform3fv(gl.getUniformLocation(program, 'uObjectColors[0]'), colors)

        const sceneLights = lightsRef.current
        const lightPositions = new Float32Array(MAX_SCENE_LIGHTS * 3)
        const lightColors = new Float32Array(MAX_SCENE_LIGHTS * 3)
        const lightIntensities = new Float32Array(MAX_SCENE_LIGHTS)
        sceneLights.slice(0, MAX_SCENE_LIGHTS).forEach((light, index) => {
          lightPositions.set(light.position, index * 3)
          lightColors.set(hexToRgb(light.color), index * 3)
          lightIntensities[index] = light.intensity
        })
        gl.uniform1i(gl.getUniformLocation(program, 'uLightCount'), Math.min(sceneLights.length, MAX_SCENE_LIGHTS))
        gl.uniform3fv(gl.getUniformLocation(program, 'uLightPositions[0]'), lightPositions)
        gl.uniform3fv(gl.getUniformLocation(program, 'uLightColors[0]'), lightColors)
        gl.uniform1fv(gl.getUniformLocation(program, 'uLightIntensities[0]'), lightIntensities)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
    }
    renderRef.current = render

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    resize()
    render()

    return () => {
      resizeObserver.disconnect()
      if (programRef.current) gl.deleteProgram(programRef.current)
      if (buffer) gl.deleteBuffer(buffer)
      programRef.current = null
      glRef.current = null
      renderRef.current = () => undefined
    }
  }, [])

  useEffect(() => {
    const gl = glRef.current
    if (!gl) return
    try {
      const nextProgram = createProgram(gl, fragmentShader)
      if (programRef.current) gl.deleteProgram(programRef.current)
      programRef.current = nextProgram
      onShaderErrorRef.current(null)
      renderRef.current()
    } catch (error) {
      onShaderErrorRef.current(error instanceof Error ? error.message : 'Shader compilation failed.')
    }
  }, [fragmentShader])

  const updateOrbit = (deltaX: number, deltaY: number, zoom = 0) => {
    const camera = cameraRef.current
    const offset: Vec3 = [
      camera.position[0] - camera.target[0],
      camera.position[1] - camera.target[1],
      camera.position[2] - camera.target[2],
    ]
    const radius = Math.max(2, Math.min(18, Math.hypot(...offset) * Math.exp(zoom * 0.001)))
    const yaw = Math.atan2(offset[0], offset[2]) - deltaX * 0.006
    const currentPitch = Math.asin(offset[1] / Math.hypot(...offset))
    const pitch = Math.max(0.04, Math.min(Math.PI / 2 - 0.04, currentPitch + deltaY * 0.006))
    const horizontal = radius * Math.cos(pitch)
    const position: Vec3 = [
      camera.target[0] + horizontal * Math.sin(yaw),
      camera.target[1] + radius * Math.sin(pitch),
      camera.target[2] + horizontal * Math.cos(yaw),
    ]
    onCameraChangeRef.current({ ...camera, position })
  }

  return (
    <div className="viewport-canvas raytracer-viewport">
      <canvas
        ref={canvasRef}
        aria-label="WebGL ray tracer viewport"
        onPointerDown={(event) => {
          dragRef.current = { x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (!dragRef.current) return
          const deltaX = event.clientX - dragRef.current.x
          const deltaY = event.clientY - dragRef.current.y
          dragRef.current = { x: event.clientX, y: event.clientY }
          updateOrbit(deltaX, deltaY)
        }}
        onPointerUp={() => (dragRef.current = null)}
        onWheel={(event) => {
          event.preventDefault()
          updateOrbit(0, 0, event.deltaY)
        }}
      />
      {contextMissing && <div className="viewport-error">WebGL 2 is not available in this browser.</div>}
    </div>
  )
}

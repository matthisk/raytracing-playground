# Raytracing Playground

An educational web playground for learning how a ray tracer works by building one incrementally.

The first vertical slice combines two views of one shared scene:

- a Three.js viewport where students can arrange objects and lights;
- a WebGL shader-based ray tracer that students implement and compare against that scene.

Students can add cubes and spheres, select and move them with a transform gizmo,
resize them, edit their position and material color, place colored point lights,
orbit a shared camera, and switch between the reference and ray-traced results.
Three classroom presets provide useful intersection, scale, and lighting test cases.
The shader drawer exposes the full GLSL ES fragment shader and reports compile
errors without replacing the last working shader.

Scene objects carry an explicit material kind shared by both render paths. Diffuse
materials use direct lighting, while glass and mirror materials introduce readable
single-bounce refraction and reflection in the student shader. The Three.js view
uses physical-material approximations as the editing reference.

## Getting started

```sh
npm install
npm run dev
```

Use `npm run build` for a production build and `npm run lint` to check the source.

## Source areas

- `src/components/viewport/` — reusable Three.js viewport components
- `src/features/scene-editor/` — object and light placement workflows
- `src/features/raytracer/` — ray-tracer learning steps and integration
- `src/shaders/` — student-facing WebGL shader sources
- `src/types/` — shared domain types

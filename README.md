# Raytracing Playground

An educational web playground for learning how a ray tracer works by building one incrementally.

The project is currently an empty React, TypeScript, and Vite scaffold. The
planned application will combine two views of the same scene:

- a Three.js viewport where students can arrange objects and lights;
- a WebGL shader-based ray tracer that students implement and compare against that scene.

## Getting started

```sh
npm install
npm run dev
```

Use `npm run build` for a production build and `npm run lint` to check the source.

## Planned source areas

- `src/components/viewport/` — reusable Three.js viewport components
- `src/features/scene-editor/` — object and light placement workflows
- `src/features/raytracer/` — ray-tracer learning steps and integration
- `src/shaders/` — student-facing WebGL shader sources
- `src/types/` — shared domain types

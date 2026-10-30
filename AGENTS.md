# Raytracing Playground

## Mission

Build an educational playground where students learn ray tracing through small, observable steps. The application will pair a Three.js reference viewport for arranging objects and lights with a WebGL shader implementation that renders the same scene.

## Product boundaries

- Treat the project as a learning environment: favor explicit math, readable shader code, and concepts that can be inspected independently.
- Keep the Three.js viewport and the student ray tracer as distinct render paths sharing a scene description. Three.js is the reference and editing view; custom WebGL shaders are the learning surface.
- Add one ray-tracing concept at a time and keep intermediate states runnable.
- Preserve room for students to write or modify shader logic. Avoid hiding core ray-tracing work behind a rendering abstraction.

## Technical direction

- Use React and TypeScript for the application shell and editor UI.
- Use Three.js directly for the reference viewport unless a later decision explicitly introduces another integration layer.
- Keep TypeScript strict and model scene data with domain types rather than passing Three.js objects through the whole application.
- Put reusable viewport code in `src/components/viewport/`, scene-editing workflows in `src/features/scene-editor/`, ray-tracer integration in `src/features/raytracer/`, shader sources in `src/shaders/`, and shared domain types in `src/types/`.

## Change discipline

- Before implementing a feature, identify the single learning objective it demonstrates and keep the change scoped to it.
- Prefer a minimal, working vertical slice over speculative frameworks or broad abstractions.
- Add dependencies only when they directly support an agreed feature or development workflow.
- Record meaningful architectural or curriculum decisions in `README.md` when they become stable.

## Completion checks

Run `npm run lint` and `npm run build` after source or configuration changes. Add focused tests when behavior beyond the initial scaffold is introduced.


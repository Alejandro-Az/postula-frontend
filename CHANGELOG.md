# Historial de Cambios (Changelog)

## v0-alpha-core-stable - 2026-03-10

### Añadido

- Módulo MVP del Centro de Políticas integrado con contratos del backend.
- Manejo de conflictos en la actualización de políticas con UX compatible con `If-Match`/ETag.
- Documentación de preparación para QA:
  - `docs/frontend-regression-checklist.md`
  - `docs/frontend-permission-matrix.md`
  - `docs/alpha-signoff.md`
- Documentación de reutilización:
  - `docs/core-adaptation-guide.md`
  - `docs/core-baseline-release.md`
- Plantilla de Pull Request para estandarizar los criterios de calidad en la implementación.

### Cambiado

- Documentación core normalizada y aclarada para operaciones de lanzamiento alpha.
- README convertido en un punto de entrada de inicio rápido utilizable para su reutilización.

### Notas

- Problema conocido en entornos locales: `npm run build` puede fallar con `spawn EPERM` en algunas configuraciones de Windows (Vite/esbuild).

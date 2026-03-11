## v0.1.0-alpha.1 - 2026-03-10

### Añadido (PR11 - i18n Foundation)

- Implementación completa de `i18next` y `react-i18next`.
- Cobertura de 12 dominios en español e inglés (~360 claves con paridad total).
- Ayuda contextual (Tooltips) para términos técnicos (RBAC) integrada en el sistema i18n.
- Guía de internacionalización para desarrollos futuros (`docs/i18n-guidelines.md`).

### Añadido (PR10 - Premium Shell & UX)

- Sistema de variables CSS para branding dinámico y consistente.
- Estados de carga avanzados (Skeletons) en tablas administrativas para evitar Layout Shift.
- Gestión de errores robusta con `ModuleErrorBoundary` y lógica de reseteo por ruta.
- Mejoras de accesibilidad (ARIA) en componentes core.

### Añadido (Módulos Base)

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

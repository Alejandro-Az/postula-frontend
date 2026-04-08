# CLAUDE.md - Postula Frontend

> Punto de entrada corto para agentes que trabajan en este repositorio.
> Lee este archivo primero y luego solo los markdowns que apliquen a la tarea.

## Resumen rápido

- Frontend de Postula construido sobre Kaan Core.
- Stack principal: React 19, TypeScript estricto, Vite 7, React Router 7, Zustand, React Hook Form, Zod, Tailwind CSS 4, i18next, Vitest.
- Backend local esperado: Laravel en `http://localhost:8000`.
- API base habitual: `VITE_API_URL=http://localhost:8000/api/v1`.
- Alias de imports: `@/* -> src/*`.

## Reglas globales

- El shell admin de Kaan Core se considera congelado salvo petición explícita del usuario.
- Las rutas admin viven bajo `/dashboard/*`.
- No crear un segundo auth store.
- Los componentes no hacen `fetch` directo ni usan `axios` o `apiClient` por su cuenta.
- Toda comunicación con backend debe vivir en `src/lib/api/*`.
- Nunca asumir `data` si `result.ok !== true`.

## Lee solo lo necesario

- Límites heredados de Kaan Core:
  `docs/agents/kaan-core-boundaries.md`
- Mapa actual de shells y rutas de Postula:
  `docs/agents/postula-shells.md`
- Arquitectura y fronteras de módulos:
  `docs/agents/architecture.md`
- API, stores, auth, guards y contratos:
  `docs/agents/api-and-state.md`
- UI pública, feedback, i18n y responsive:
  `docs/agents/ui-and-i18n.md`
- Testing, verificación y done criteria:
  `docs/agents/testing-and-verification.md`
- TypeScript, imports, naming y formato:
  `docs/agents/code-style.md`
- Contexto histórico o notas de migración:
  `docs/agents/legacy-and-migration.md`
- Qué manda cuando dos documentos se contradicen:
  `docs/agents/source-of-truth.md`
- Cómo mantener estos docs sin inflarlos:
  `docs/agents/doc-governance.md`

## Documentos fuente

- Router general de documentación:
  `docs/README.md`
- Contratos de backend e integración:
  `docs/active/FRONTEND_INTEGRATION.md`
  `docs/reference-core/CONTRACTS.md`
- Contexto general de arquitectura:
  `docs/reference-core/ARQUITECTURA.md`
- Onboarding del proyecto:
  `docs/active/POSTULA-ONBOARDING.md`

## Comandos base

```bash
npm run dev
npm run build
npm run lint
npm run test
npx vitest run
npx tsc -b
```

## Regla práctica

- Usa este archivo como índice, no como dump completo.
- Si una instrucción vieja contradice el código actual, manda el código actual.
- Si dos docs se contradicen, revisa `docs/agents/source-of-truth.md`.
- Si un markdown mezcla Kaan Core, Postula y notas históricas, sepáralo antes de reutilizarlo como fuente de verdad.


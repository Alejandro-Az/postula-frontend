# Kaan Core Boundaries

Status: active

## Usalo Cuando
- La tarea toque shell admin, guards, auth compartida, stores o infraestructura heredada de Kaan Core.
- Tengas duda sobre si un cambio debe hacerse en base compartida o en código propio de Postula.

## No Lo Uses Para
- Decidir copy, estilos finos, i18n o pruebas.
- Entender el mapa actual de rutas públicas o de empresa.

## Fuente De Verdad
- `src/app/router.tsx`
- `src/app/routes/*`
- `src/lib/store/*`
- `src/pages/DashboardLayout.tsx`

## Que Se Considera Estable
- El shell admin de Kaan Core se trata como congelado salvo que el usuario pida cambios explícitos.
- Las rutas admin viven bajo `/dashboard/*`.
- El layout admin existente debe preservarse.
- La infraestructura de autenticación compartida ya existe y debe extenderse con cuidado.

## Que No Se Debe Reescribir
- JWT auth, refresh transparente y manejo de sesión
- Guards existentes: `ProtectedRoute`, `PermissionRoute`, `CapabilityRoute`, `GuestRoute`
- `apiClient.ts` y su normalización del envelope `{ ok, data, error }`
- Stores compartidos: `authStore`, `capabilitiesStore`, `uiStore`
- Componentes UI base reutilizados por el proyecto
- Feedback base: `InlineAlert`, `ModuleErrorBoundary`, loaders y skeletons existentes
- Layout admin: `DashboardLayout`, `Sidebar`, `Topbar`

## Reglas Operativas
- No crear un segundo auth store.
- No romper flujos actuales de `/dashboard/*` mientras trabajas en shell público o empresa.
- Si necesitas tocar router, guards o stores, haz cambios pequeños y revisables.
- Si un cambio funcional nuevo puede vivir en páginas, hooks o módulos API de Postula, no lo metas en la base de Kaan Core.

## Donde Extender Postula
- `src/layouts/PublicLayout.tsx`
- `src/pages/public/*`
- `src/pages/empresa/*`
- `src/components/jobs/*`
- `src/lib/api/*`

## Docs Relacionados
- `docs/agents/architecture.md`
- `docs/agents/postula-shells.md`

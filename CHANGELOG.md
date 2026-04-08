## v0.2.0-alpha - 2026-03-19

### Añadido

- **Módulo Cuentas de Servicio y API Keys** — gestión completa de service accounts con creación, edición (nombre + estado) y CRUD de API keys (crear, rotar, revocar). Reveal modal con copia al portapapeles y gate de acknowledgment para la clave en texto plano.
- **Token refresh transparente** — `apiClient` intercepta `AUTH_TOKEN_EXPIRED` (401), intenta `POST /auth/refresh` antes de redirigir a login. Serializado: múltiples requests concurrentes comparten una sola promesa de refresh, evitando llamadas duplicadas.
- **Capability flag `serviceAccountsEnabled`** — el endpoint `/health` del backend ahora expone `service_accounts_enabled` (leído de `KAAN_FEATURE_API_KEYS`). El frontend lo consume en `capabilitiesStore`, oculta la entrada del sidebar y bloquea la ruta si el flag está en `false`.
- **Manuales de usuario** — `docs/product/manual-administrador.md` (operador/proveedor) y `docs/product/manual-cliente.md` (admin del sistema contratado).

### Corregido

- **`auditLogsApi`** — parámetro renombrado de `user` a `user_id` para coincidir con el contrato del backend (`?user_id=`).
- **`useAuthBootstrap`** — `hasRunRef.current = true` se marca antes del `await` para evitar ejecuciones duplicadas en caso de error de red.
- **`RegisterPage` / `ForgotPasswordPage` / `ResetPasswordPage` / `UsersPage`** — strings hardcodeados en inglés reemplazados por claves `t()`; schemas Zod migrados a helpers `makeXxxSchema(t)` con `z.infer<ReturnType<...>>` para evitar drift entre tipo y validación.
- **`VerifyEmailPage`** — completamente migrada a i18n (ES/EN); era la única página de auth sin traducción.
- **`LoginPage`** — `AUTH_EMAIL_NOT_VERIFIED` ahora redirige a `/verify-email?reason=auth_required` en lugar de mostrar un error inline.
- **`ServiceAccountsPage`** — el botón "Manage API Keys" verifica `admin.api_keys.manage` además de `admin.service_accounts.manage`; se deshabilita con tooltip explicativo si falta el permiso.

### Cambiado

- `CapabilityRoute` — prop `capability` amplía el tipo a `'policyCenterEnabled' | 'serviceAccountsEnabled'`.
- `Sidebar` — filtro de `visibleItems` refactorizado a `capabilityMap` genérico en lugar de condición hardcodeada por capability.
- `apiClient` — arquitectura interna refactorizada: `executeRequest` anónima se convierte en `executeApiRequest(endpoint, options, isRetry)` a nivel de módulo para soportar el retry post-refresh sin duplicar lógica.

---

## v0.1.0-alpha.1 - 2026-03-10

### Añadido (PR11 - i18n Foundation)

- Implementación completa de `i18next` y `react-i18next`.
- Cobertura de 12 dominios en español e inglés (~360 claves con paridad total).
- Ayuda contextual (Tooltips) para términos técnicos (RBAC) integrada en el sistema i18n.
- Guía de internacionalización para desarrollos futuros (`docs/active/i18n-guidelines.md`).

### Añadido (PR10 - Premium Shell & UX)

- Sistema de variables CSS para branding dinámico y consistente.
- Estados de carga avanzados (Skeletons) en tablas administrativas para evitar Layout Shift.
- Gestión de errores robusta con `ModuleErrorBoundary` y lógica de reseteo por ruta.
- Mejoras de accesibilidad (ARIA) en componentes core.

### Añadido (Módulos Base)

- Módulo MVP del Centro de Políticas integrado con contratos del backend.
- Manejo de conflictos en la actualización de políticas con UX compatible con `If-Match`/ETag.
- Documentación de preparación para QA:
  - `docs/active/frontend-regression-checklist.md`
  - `docs/active/frontend-permission-matrix.md`
  - `docs/historical/alpha-signoff.md`
- Documentación de reutilización:
  - `docs/reference-core/core-adaptation-guide.md`
  - `docs/historical/core-baseline-release.md`
- Plantilla de Pull Request para estandarizar los criterios de calidad en la implementación.

### Cambiado

- Documentación core normalizada y aclarada para operaciones de lanzamiento alpha.
- README convertido en un punto de entrada de inicio rápido utilizable para su reutilización.

### Notas

- Problema conocido en entornos locales: `npm run build` puede fallar con `spawn EPERM` en algunas configuraciones de Windows (Vite/esbuild).

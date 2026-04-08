# Matriz de Permisos y Capacidades del Frontend - Kaan Core

Status: reference-core

Usa este documento cuando toques guards, permisos, capacidades o rutas protegidas.
No lo uses para features sin impacto de acceso o autorización.

Matriz de control de acceso a nivel de ruta que documenta qué guardas protegen cada ruta.

---

## Matriz de Rutas

| Ruta | Permiso Requerido | Capacidad Requerida | ¿Visible en el Sidebar? | Redirección (Sin Permiso) | Redirección (Sin Capacidad) |
|---|---|---|---|---|---|
| `/dashboard` | ninguno | ninguna | Sí | N/A | N/A |
| `/dashboard/profile` | ninguno | ninguna | Sí | N/A | N/A |
| `/dashboard/users` | `admin.users.manage` | ninguna | Solo si tiene permiso | `/dashboard/forbidden` | N/A |
| `/dashboard/roles` | `admin.roles.manage` | ninguna | Solo si tiene permiso | `/dashboard/forbidden` | N/A |
| `/dashboard/audit-logs` | `admin.audit.view` | ninguna | Solo si tiene permiso | `/dashboard/forbidden` | N/A |
| `/dashboard/security` | `admin.security.view` | ninguna | Solo si tiene permiso | `/dashboard/forbidden` | N/A |
| `/dashboard/service-accounts` | `admin.service_accounts.manage` | `serviceAccountsEnabled` | Solo si tiene permiso y capacidad activa | `/dashboard/forbidden` | `/dashboard` |
| `/dashboard/policies` | `admin.policies.view` | `policyCenterEnabled` | Solo si tiene permiso y capacidad activa | `/dashboard/forbidden` | `/dashboard` |
| `/dashboard/forbidden` | ninguno | ninguna | No | N/A | N/A |

---

## Rutas de Autenticación (Solo Invitados)

| Ruta | Guarda | Comportamiento si está Autenticado |
|---|---|---|
| `/login` | `GuestRoute` | Redirige a `/dashboard` |
| `/register` | `GuestRoute` | Redirige a `/dashboard` |
| `/forgot-password` | `GuestRoute` | Redirige a `/dashboard` |
| `/reset-password` | `GuestRoute` | Redirige a `/dashboard` |
| `/verify-email` | `GuestRoute` | Redirige a `/dashboard` |

---

## Componentes de Guardas

| Guarda | Archivo | Propósito |
|---|---|---|
| `ProtectedRoute` | `src/app/routes/ProtectedRoute.tsx` | Requiere token de autenticación válido; redirige a `/login` si falta. |
| `GuestRoute` | `src/app/routes/GuestRoute.tsx` | Requiere que NO haya token; redirige a `/dashboard` si ya está autenticado. |
| `PermissionRoute` | `src/app/routes/PermissionRoute.tsx` | Verifica `authStore.permissions` vía `hasPermission()`; redirige a `redirectTo`. |
| `CapabilityRoute` | `src/app/routes/CapabilityRoute.tsx` | Verifica `capabilitiesStore[capability]`; muestra carga/error/reintentar o redirige. |

---

## Lógica de Visibilidad del Sidebar

```ts
NAV_ITEMS.filter(item => {
    if (item.permission && !hasPermission(permissions, item.permission)) return false;
    if (item.requiresCapability === 'policyCenterEnabled' && !policyCenterEnabled) return false;
    return true;
});
```

Fuente: `src/components/layout/Sidebar.tsx`

---

## Capacidades (Runtime desde `/health`)

| Clave de Capacidad | Campo de Origen | Controla |
|---|---|---|
| `policyCenterEnabled` | `health.policy_center_enabled` | Ruta de Políticas y enlace en el sidebar. |
| `policyCenterDegraded` | `health.policy_center_degraded` | Avisos de degradación en dashboard y políticas. |

---

## Reinicio de Estado al Cerrar Sesión

Al cerrar sesión, se limpian los siguientes stores:

| Store | Acción | Por qué |
|---|---|---|
| `authStore` | `clearAuth()` | Elimina token, usuario, roles y permisos. |
| `capabilitiesStore` | `resetCapabilities()` | Previene el estado de capacidad obsoleto entre sesiones. |

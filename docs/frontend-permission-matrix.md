# Frontend Permission and Capability Matrix - Kaan Core

Route-level access control matrix documenting what guards each route.

---

## Route Matrix

| Route | Permission Required | Capability Required | Visible in Sidebar? | Redirect (Missing Permission) | Redirect (Missing Capability) |
|---|---|---|---|---|---|
| `/dashboard` | none | none | Yes | N/A | N/A |
| `/dashboard/profile` | none | none | Yes | N/A | N/A |
| `/dashboard/users` | `admin.users.manage` | none | Only if permitted | `/dashboard/forbidden` | N/A |
| `/dashboard/roles` | `admin.roles.manage` | none | Only if permitted | `/dashboard/forbidden` | N/A |
| `/dashboard/audit-logs` | `admin.audit.view` | none | Only if permitted | `/dashboard/forbidden` | N/A |
| `/dashboard/security` | `admin.security.view` | none | Only if permitted | `/dashboard/forbidden` | N/A |
| `/dashboard/policies` | `admin.policies.view` | `policyCenterEnabled` | Only if permitted and capability enabled | `/dashboard/forbidden` | `/dashboard` |
| `/dashboard/forbidden` | none | none | No | N/A | N/A |

---

## Auth Routes (Guest Only)

| Route | Guard | Behavior if Authenticated |
|---|---|---|
| `/login` | `GuestRoute` | Redirects to `/dashboard` |
| `/register` | `GuestRoute` | Redirects to `/dashboard` |
| `/forgot-password` | `GuestRoute` | Redirects to `/dashboard` |
| `/reset-password` | `GuestRoute` | Redirects to `/dashboard` |
| `/verify-email` | `GuestRoute` | Redirects to `/dashboard` |

---

## Guard Components

| Guard | File | Purpose |
|---|---|---|
| `ProtectedRoute` | `src/app/routes/ProtectedRoute.tsx` | Requires valid auth token; redirects to `/login` if missing |
| `GuestRoute` | `src/app/routes/GuestRoute.tsx` | Requires no auth token; redirects to `/dashboard` if authenticated |
| `PermissionRoute` | `src/app/routes/PermissionRoute.tsx` | Checks `authStore.permissions` via `hasPermission()`; redirects to `redirectTo` |
| `CapabilityRoute` | `src/app/routes/CapabilityRoute.tsx` | Checks `capabilitiesStore[capability]`; shows loading/error/retry or redirects |

---

## Sidebar Visibility Logic

```ts
NAV_ITEMS.filter(item => {
    if (item.permission && !hasPermission(permissions, item.permission)) return false;
    if (item.requiresCapability === 'policyCenterEnabled' && !policyCenterEnabled) return false;
    return true;
});
```

Source: `src/components/layout/Sidebar.tsx`

---

## Capabilities (Runtime from `/health`)

| Capability Key | Source Field | Controls |
|---|---|---|
| `policyCenterEnabled` | `health.policy_center_enabled` | Policies route and sidebar link |
| `policyCenterDegraded` | `health.policy_center_degraded` | Dashboard and policy degraded warnings |

---

## State Reset on Logout

On logout, the following stores are cleared:

| Store | Action | Why |
|---|---|---|
| `authStore` | `clearAuth()` | Removes token, user, roles, permissions |
| `capabilitiesStore` | `resetCapabilities()` | Prevents stale capability state between sessions |

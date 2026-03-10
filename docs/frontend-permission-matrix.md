# Frontend Permission & Capability Matrix — Kaan Core

Route-level access control matrix documenting what guards each route.

---

## Route Matrix

| Route | Permission Required | Capability Required | Visible in Sidebar? | Redirect (Missing Permission) | Redirect (Missing Capability) |
|-------|-------------------|-------------------|--------------------|-----------------------------|------------------------------|
| `/dashboard` | _none_ | _none_ | ✅ Always | — | — |
| `/dashboard/profile` | _none_ | _none_ | ✅ Always | — | — |
| `/dashboard/users` | `admin.users.manage` | _none_ | Only if permitted | `/dashboard/forbidden` | — |
| `/dashboard/roles` | `admin.roles.manage` | _none_ | Only if permitted | `/dashboard/forbidden` | — |
| `/dashboard/audit-logs` | `admin.audit.view` | _none_ | Only if permitted | `/dashboard/forbidden` | — |
| `/dashboard/security` | `admin.security.view` | _none_ | Only if permitted | `/dashboard/forbidden` | — |
| `/dashboard/policies` | `admin.policies.view` | `policyCenterEnabled` | Only if permitted **AND** capability enabled | `/dashboard/forbidden` | `/dashboard` |
| `/dashboard/forbidden` | _none_ | _none_ | ❌ Never | — | — |

---

## Auth Routes (Guest-Only)

| Route | Guard | Behavior if Authenticated |
|-------|-------|--------------------------|
| `/login` | `GuestRoute` | Redirects to `/dashboard` |
| `/register` | `GuestRoute` | Redirects to `/dashboard` |
| `/forgot-password` | `GuestRoute` | Redirects to `/dashboard` |
| `/reset-password` | `GuestRoute` | Redirects to `/dashboard` |
| `/verify-email` | `GuestRoute` | Redirects to `/dashboard` |

---

## Guard Components

| Guard | File | Purpose |
|-------|------|---------|
| `ProtectedRoute` | `src/app/routes/ProtectedRoute.tsx` | Requires valid auth token; redirects to `/login` if missing |
| `GuestRoute` | `src/app/routes/GuestRoute.tsx` | Requires **no** auth token; redirects to `/dashboard` if authenticated |
| `PermissionRoute` | `src/app/routes/PermissionRoute.tsx` | Checks `authStore.permissions` via `hasPermission()`; redirects to `forbidden` |
| `CapabilityRoute` | `src/app/routes/CapabilityRoute.tsx` | Checks `capabilitiesStore[capability]`; shows loading/error/retry or redirects |

---

## Sidebar Visibility Logic

```
NAV_ITEMS.filter(item => {
    if (item.permission && !hasPermission(permissions, item.permission)) return false;
    if (item.requiresCapability === 'policyCenterEnabled' && !policyCenterEnabled) return false;
    return true;
});
```

**Source:** `src/components/layout/Sidebar.tsx`

---

## Capabilities (Runtime from `/health`)

| Capability Key | Source Field | Controls |
|---------------|-------------|----------|
| `policyCenterEnabled` | `health.policy_center_enabled` | Policies route + sidebar link |
| `policyCenterDegraded` | `health.policy_center_degraded` | Dashboard degraded warnings |

---

## State Reset on Logout

On logout, the following stores are cleared:

| Store | Action | Why |
|-------|--------|-----|
| `authStore` | `clearAuth()` | Removes token, user, roles, permissions |
| `capabilitiesStore` | `resetCapabilities()` | Prevents stale capability state leaking between user sessions |

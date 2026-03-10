# Frontend Regression Checklist - Kaan Core

Manual QA pass to validate before tagging a release or merging to main.

---

## Auth

- [ ] **Login** - valid credentials -> redirects to `/dashboard`
- [ ] **Login** - invalid credentials -> inline error, no redirect
- [ ] **Login** - 429 rate limit -> countdown timer visible on the button
- [ ] **Register** - enabled flow -> creates user, redirects to `/login`
- [ ] **Register** - disabled by backend -> page shows disabled message
- [ ] **Forgot Password** - valid email -> success toast, no crash
- [ ] **Forgot Password** - invalid email -> field-level validation error
- [ ] **Reset Password** - valid token -> password changed, redirects to `/login`
- [ ] **Reset Password** - expired/invalid token -> error message rendered
- [ ] **Verify Email** - authenticated + `verified=1` -> success state
- [ ] **Verify Email** - authenticated + `verified=0` -> pending state + resend button
- [ ] **Verify Email** - unauthenticated -> redirect to `/login`

---

## Self-Service

- [ ] **Profile** - displays user name, email, username, roles (read-only)
- [ ] **Sessions** - lists active sessions with IP, user agent, created date
- [ ] **Revoke Session** - single session revoked, removed from list
- [ ] **Revoke Others** - all sessions except current revoked
- [ ] **Revoke All** - all sessions revoked, user logged out

---

## Admin - Users

- [ ] **List** - paginated, server-side
- [ ] **Search** - debounced `q` filter, resets to page 1
- [ ] **Status Filter** - `active` / `pending` / `suspended` filter works
- [ ] **Create** - name, email, password, role assignment -> user appears in list
- [ ] **Create** - validation errors rendered (including `roles` / `roles.0` fallback)
- [ ] **Update** - edit name, email, status, optional password change
- [ ] **Delete** - confirmation dialog -> user removed -> pagination adjusted if last on page

---

## Admin - Roles

- [ ] **List** - paginated, server-side
- [ ] **Search** - debounced `q` filter
- [ ] **Create** - role name validated (min 2 chars)
- [ ] **Update** - role name updated
- [ ] **Delete** - confirmation dialog -> role removed
- [ ] **Sync Permissions** - modal opens, permissions toggled, synced -> toast success
- [ ] **Permissions Catalog Unavailable** - warning banner shown, sync button disabled

---

## Observability - Audit Logs

- [ ] **List** - paginated, server-side
- [ ] **Search** - debounced `q` filter
- [ ] **Action filter** - exact match, case-sensitive
- [ ] **Date range** - `from` / `to` filters work
- [ ] **Detail modal** - action, user, model, IP, user agent, details JSON rendered

---

## Observability - Security (Login Attempts)

- [ ] **List** - paginated, server-side
- [ ] **Search** - debounced `q` filter by login identifier
- [ ] **IP filter** - exact IP match
- [ ] **Status filter** - `success` / `failed` / `blocked`
- [ ] **Date range** - `from` / `to` filters work
- [ ] **Detail modal** - login masked, status, IP, user agent, blocked until

---

## Kernel - Dashboard

- [ ] `/health` succeeds -> DB UP, Policy Center status, version shown
- [ ] `/health` fails -> cards show UNKNOWN, warning banners visible
- [ ] Metric cards show real counts from API (`per_page=1` -> `meta.total`)
- [ ] Policy Center enabled -> ENABLED badge, sidebar link visible
- [ ] Policy Center disabled -> DISABLED badge, sidebar link hidden
- [ ] Policy Center degraded -> DEGRADED badge, warning banner

---

## Kernel - Policies

- [ ] Route guarded by `policyCenterEnabled` capability
- [ ] Route guarded by `admin.policies.view` permission
- [ ] Capability unavailable -> error state with Retry button (`CapabilityRoute`)
- [ ] Group rendering works from backend policy metadata
- [ ] Boolean/integer/string/array inputs render based on policy type
- [ ] Redacted/sensitive values are never leaked in plain text
- [ ] Read-only and manage permissions behave correctly
- [ ] Save with `If-Match` works and handles conflict UX correctly

---

## Cross-Cutting

- [ ] **Sidebar** - shows only permitted + capability-gated links
- [ ] **Logout** - clears auth + capabilities state, redirects to `/login`
- [ ] **401 interceptor** - expired token -> automatic redirect to `/login`
- [ ] **403 / Forbidden** - renders ForbiddenPage
- [ ] **404** - renders NotFoundPage
- [ ] **`npm run build`** - exit 0
- [ ] **`npm run lint`** - exit 0

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start Vite dev server
npm run build        # tsc -b && vite build
npm run lint         # ESLint check
npm run test         # Vitest (watch mode)
npx vitest run       # Run tests once (CI mode)
npx vitest run src/path/to/file.test.ts  # Run a single test file
npx tsc -b           # Type-check without emitting
```

Environment: copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:8000/api/v1`.

Demo credentials: `admin@demo.kaanforge.test / Secret123456`

## Architecture

**Stack:** React 19, TypeScript (strict), Vite 7, Zustand, React Router 7, React Hook Form + Zod, TanStack Table, Tailwind CSS 4, Radix UI, Framer Motion, Sonner, i18next.

### API Layer (`src/lib/`)

`apiClient.ts` is a fetch-based client — not axios. It:
- Reads `VITE_API_BASE_URL` or `VITE_API_URL` for the base URL
- Auto-attaches `Authorization: Bearer <token>` from `authStore`
- Normalizes all responses to `ApiResult<T>`: `{ ok: true, data }` or `{ ok: false, error: { code, message, details } }`
- On **401 `AUTH_TOKEN_EXPIRED`**: attempts `POST /auth/refresh` (serialized — concurrent 401s share one promise), retries the original request with the new token. On refresh failure → `clearAllAuthState()` + redirect. On any other 401 code → `clearAllAuthState()` + redirect immediately
- Deduplicates concurrent GET requests via a `pendingRequests` Map
- Handles 429 with `Retry-After` header

All API service modules live in `src/lib/api/` and call `apiClient` directly.

### Auth & Session Bootstrap

On app load, `ProtectedRoute` triggers `useAuthBootstrap`, which calls `GET /auth/me` to validate the stored token and sync the user's `roles[]` and `permissions[]` into `authStore`. If the token is expired or the response is 401/403, `clearAllAuthState()` is called and the user is redirected to `/login`.

`capabilitiesStore` similarly bootstraps by calling the health endpoint to get system feature flags (e.g., `policyCenterEnabled`).

`clearAllAuthState()` (`src/lib/auth/clearAllAuthState.ts`) is the single point of truth for wiping all auth — always use it instead of calling store methods directly.

### Access Control

- **`PermissionRoute`** — wraps dashboard routes; checks `permissions[]` from `authStore`. Supports single permission string or `anyOf: string[]`.
- **`CapabilityRoute`** — wraps feature routes; checks `capabilitiesStore` flags (e.g., `/policies` requires `policyCenterEnabled`).
- **Never gate UI on role names** — always use `permissions[]`. Helper functions in `src/lib/permissions.ts`: `hasPermission`, `hasAnyPermission`, `hasAllPermissions`.

### Routing (`src/app/router.tsx`)

All page components are **lazy-loaded**. Route tree:
- `/` → redirect to `/dashboard`
- Guest routes (`/login`, `/register`, etc.) wrapped in `<GuestRoute>` — redirects authenticated users away
- `/dashboard/*` wrapped in `<ProtectedRoute>` → `DashboardLayout` (Sidebar + Topbar + Outlet)
  - Sub-routes wrapped in `<PermissionRoute>` or `<CapabilityRoute>` as needed

### State Management

Three Zustand stores:
1. **`authStore`** — persisted to `localStorage` under key `kaan-core-auth`. Stores `user`, `token`, `expiresAt`, `permissions[]`, `roles[]`. Clears itself on hydration if token is expired.
2. **`capabilitiesStore`** — not persisted. Holds health/feature-flag state with deduplication via stored promise.
3. **`uiStore`** — ephemeral UI state.

### UI / Styling

Tailwind CSS 4 (configured via `@tailwindcss/vite` plugin — no `tailwind.config.js`). Design system is dark/gold:
- Background: `#05080B` / `#080C10`
- Accent: `#C9A84C` (gold)
- Text: `#F0EDE6` / `#7A8394`

UI primitives in `src/components/ui/` are shadcn-style wrappers over Radix UI. Compose with `clsx` + `tailwind-merge` (via `src/lib/utils.ts`). Use CVA (`class-variance-authority`) for multi-variant components.

Toaster (`Sonner`) is rendered in `App.tsx` with dark theme.

### i18n

`src/lib/i18n.ts` initializes i18next with browser language detection (fallback: English). Translation files:
- `src/locales/es/common.json`
- `src/locales/en/common.json`

Use `const { t } = useTranslation('common')` in components.

### Testing

Vitest with jsdom. Setup file: `src/setupTests.ts`. Tests co-locate with source (e.g., `src/pages/RolesPage.test.tsx`). CI runs `npm run lint`, `npm run build`, then `npm run test` — all must pass.

## Backend Contract

Backend is Laravel 12 API-only at `C:/xampp/htdocs/kaan-core-backend` — **do not modify it**.

Every endpoint returns `{ ok: boolean, data?: T, error?: { code, message, details } }`. The `apiClient` unwraps this envelope — callers receive `ApiResult<T>`.

Integration docs: `C:/xampp/htdocs/kaan-core-backend/docs/frontend-integration.md` and `CONTRACTS.md`. Swagger at `http://localhost:8000/api/documentation`.

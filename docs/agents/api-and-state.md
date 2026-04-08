# API And State Guide

Status: active

## Use This When
- The task touches network calls, API modules, backend contracts, auth flow, stores, or route access logic.
- You need to know where data fetching is allowed.

## Skip This When
- The task is only visual styling or documentation cleanup.
- The task only needs route structure or shell ownership.

## Source Of Truth
- `src/lib/api/*`
- `src/lib/apiClient.ts`
- `src/lib/store/*`
- `docs/active/FRONTEND_INTEGRATION.md`
- `docs/reference-core/CONTRACTS.md`

## API Rules
- Components must not call `fetch`, `axios`, or `apiClient` directly.
- Put all backend communication in `src/lib/api/*`.
- Reuse `apiRequest` from `src/lib/apiClient.ts`.
- Build query strings with `buildQueryString` when appropriate.
- Return typed `Promise<ApiResult<T>>` values from API helpers.
- Check `result.ok` before reading `result.data`.
- Keep backend contract field names intact unless there is a clear need to adapt them.
- Surface backend failures with UI-friendly Spanish messages.

## Contract Assumptions
- Backend responses are normalized to `{ ok, data, error }` by `apiClient`.
- Never assume `data` exists unless `result.ok === true`.
- Prefer shared domain types from `src/lib/api/types.ts` when they already exist.
- Feature-specific API types may live next to the API module when they are not shared.

## Stores And Auth
- There is one auth source of truth: `authStore`.
- Reuse `useAuthStore`, `useUiStore`, and `useCapabilitiesStore` instead of creating parallel state.
- Auth redirects and token refresh behavior already live in the core auth flow. Extend carefully.
- Reuse existing route guards before creating new access-control mechanisms.

## High-Risk Areas
- Be extra conservative in `apiClient.ts`, auth store code, router code, and route guards.
- Prefer small, typed changes with explicit failure handling.
- Avoid silent best-effort behavior unless the feature is intentionally non-critical.

## Related Docs
- `docs/agents/kaan-core-boundaries.md`
- `docs/agents/source-of-truth.md`

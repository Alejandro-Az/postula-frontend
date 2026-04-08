# AGENTS.md - Postula Frontend

This is the entrypoint for coding agents in this repository.
Read this file first, then read only the linked module docs that apply to the task.
Do not load every agent doc by default.

## Repo Snapshot
- Frontend for Postula, built on top of Kaan Core.
- Stack: React 19, TypeScript, Vite 7, Vitest, Testing Library, Zustand, React Router 7, Tailwind CSS 4, Zod, React Hook Form, i18next.
- Backend base URL comes from `VITE_API_BASE_URL` or `VITE_API_URL`.
- Path alias `@/*` maps to `src/*`.

## Always Enforce
- Kaan Core admin shell is effectively frozen. Do not change existing admin shell behavior unless the user explicitly asks.
- Admin routes live under `/dashboard/*`, not `/admin/*`.
- Public shell work belongs around `src/layouts/PublicLayout.tsx`, `src/pages/public/*`, related hooks, and API modules.
- There is one auth source of truth: `authStore`. Do not create a second auth store.
- Components must not call `fetch`, `axios`, or `apiClient` directly.
- All backend communication goes through `src/lib/api/*`.
- Backend responses are normalized to `{ ok, data, error }`. Never assume `data` exists unless `result.ok === true`.

## Read Only What Applies
- Architecture, routing, shell boundaries, shared infrastructure:
  `docs/agents/architecture.md`
- Current Postula shell map and route layout:
  `docs/agents/postula-shells.md`
- Kaan Core boundaries that should remain stable:
  `docs/agents/kaan-core-boundaries.md`
- API helpers, backend contracts, auth, stores, route guards:
  `docs/agents/api-and-state.md`
- Public UI, feedback states, i18n, responsive behavior:
  `docs/agents/ui-and-i18n.md`
- Tests, lint, typecheck, build, done criteria:
  `docs/agents/testing-and-verification.md`
- TypeScript, imports, naming, formatting, edit discipline:
  `docs/agents/code-style.md`
- Historical context and migration notes:
  `docs/agents/legacy-and-migration.md`
- Which source wins when docs disagree:
  `docs/agents/source-of-truth.md`
- How to maintain these agent docs without bloating them:
  `docs/agents/doc-governance.md`

## Project Docs
- General docs router: `docs/README.md`
- API and integration details: `docs/reference-core/CONTRACTS.md`, `docs/active/FRONTEND_INTEGRATION.md`
- Architecture context: `docs/reference-core/ARQUITECTURA.md`
- `CLAUDE.md` contains extra project context, but it is no longer the fastest default read for every task.

## Rule Of Thumb
- Start with this file.
- Read one or two task-specific docs, not the whole documentation set.
- If docs conflict, check `docs/agents/source-of-truth.md` and then verify in code.
- Keep diffs small and preserve existing patterns unless the user asked for a broader refactor.

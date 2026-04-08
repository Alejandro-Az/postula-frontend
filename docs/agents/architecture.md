# Architecture Guide

Status: active

## Use This When
- The task touches routing, layouts, shell boundaries, or shared infrastructure.
- You need to decide whether a change belongs in Postula code or frozen Kaan Core code.

## Skip This When
- The task is only about copy, translations, tests, or formatting.
- You only need API contract details or component-level UI rules.

## Source Of Truth
- `src/app/router.tsx`
- `src/layouts/PublicLayout.tsx`
- `src/pages/public/*`
- `src/lib/store/*`

## Core Rules
- Postula extends Kaan Core. The admin shell is effectively frozen unless the user explicitly asks for admin changes.
- Admin routes live under `/dashboard/*`.
- Public-shell work belongs around `src/layouts/PublicLayout.tsx`, `src/pages/public/*`, related hooks, and API modules.
- Do not break current `/dashboard/*` admin flows while working on public routes.

## High-Risk Areas
- `apiClient.ts`, auth store code, route guards, and router code are shared infrastructure.
- First classify the file you are editing: frozen admin code, public-shell code, shared infrastructure, or tests.
- Preserve surrounding conventions and make only the local improvement needed.

## Routing Expectations
- New pages should be lazy-loaded in the router with `React.lazy()`.
- Reuse existing route guards rather than inventing parallel access logic.
- Protect public candidate and company routes with the existing route-guard setup.

## Related Docs
- `docs/agents/postula-shells.md`
- `docs/agents/kaan-core-boundaries.md`
- `docs/reference-core/ARQUITECTURA.md`

# Source Of Truth

Status: active

## Use This When
- Two docs disagree.
- A doc and the code disagree.
- You need to know what should win before spending tokens reading more context.

## Skip This When
- The task is straightforward and already grounded in the relevant code.

## Resolution Order
1. Current code for the affected area.
2. Active contract docs for that area.
3. Active agent docs in `docs/agents/*`.
4. General project docs.
5. Historical or migration notes.

## Area Mapping
- Routes, guards, layouts:
  `src/app/router.tsx`, `src/app/routes/*`, `src/layouts/*`
- API contracts and payloads:
  `docs/active/FRONTEND_INTEGRATION.md`, `docs/reference-core/CONTRACTS.md`, then `src/lib/api/*`
- Auth and stores:
  `src/lib/store/*`, `src/lib/auth/*`, `src/app/routes/*`
- UI behavior and screens:
  `src/pages/public/*`, `src/pages/empresa/*`, `src/components/*`, `src/index.css`
- Testing and verification:
  `package.json`, `vite.config.ts`, `src/setupTests.ts`, affected tests
- Code style and type constraints:
  `tsconfig*.json`, `eslint.config.js`, local file conventions

## Practical Rules
- If a historical doc disagrees with the code, the code wins.
- If a broad doc disagrees with a focused active doc, verify in code and follow the focused doc if the code matches it.
- If docs are stale and the code is clear, update the docs instead of copying stale guidance forward.

## Related Docs
- `docs/agents/doc-governance.md`
- `docs/agents/legacy-and-migration.md`

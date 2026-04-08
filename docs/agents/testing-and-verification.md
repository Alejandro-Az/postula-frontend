# Testing And Verification Guide

Status: active

## Use This When
- You changed behavior, shared code, routes, or stateful UI.
- You need to know what verification is expected before calling work done.

## Skip This When
- The task is purely exploratory and no code or behavior changed.
- The task only needs API contracts or shell ownership.

## Source Of Truth
- `package.json`
- `vite.config.ts`
- `src/setupTests.ts`
- Colocated `*.test.ts` and `*.test.tsx`

## Standard Commands
Run these from the repo root:

```bash
npm install
npm run dev
npm run build
npm run lint
npm run test
npx tsc -b
```

Current behavior:
- `npm run dev`: starts the Vite dev server.
- `npm run build`: runs `tsc -b` and then Vite build.
- `npm run lint`: runs ESLint for the repo.
- `npm run test`: runs Vitest once with `vitest run`.
- `npx tsc -b`: strict type-check only.

## Focused Commands
Use targeted checks whenever possible:

```bash
npx vitest run src/pages/public/SearchPage.test.tsx
npx vitest run src/pages/public/SearchPage.test.tsx -t "renders job cards when results are present"
npx vitest src/pages/public/SearchPage.test.tsx
npx eslint src/pages/public/SearchPage.tsx
```

## Verification Sequence
1. Run targeted tests for changed files.
2. Run `npm run lint` if changes are broad or touch shared code.
3. Run `npx tsc -b` for type safety.
4. Run `npm run build` for user-facing, routing, or integration-heavy changes.

## Testing Conventions
- Test runner: Vitest
- DOM environment: `jsdom` via `vite.config.ts`
- Global setup: `src/setupTests.ts`
- Testing Library stack: `@testing-library/react` and `@testing-library/jest-dom`
- Tests are usually colocated as `*.test.ts` or `*.test.tsx`
- Common patterns include `vi.mock`, `MemoryRouter`, `waitFor`, and fixture factories

## Minimum Coverage Expectations
For a new page or stateful component, cover render, loading state, error state, and the main user interaction.

## Done Criteria
- Lint passes for affected code.
- Types pass.
- Relevant tests pass.
- Loading, error, and empty states are covered when applicable.
- No dead code or debug logging remains.

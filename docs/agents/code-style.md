# Code Style Guide

Status: active

## Use This When
- You are editing TypeScript, imports, names, formatting, or mixed-style files.
- You want the smallest compliant diff instead of a stylistic rewrite.

## Skip This When
- The task is only about API contracts, routing design, or historical documentation.
- The task needs product behavior rules rather than code-shape rules.

## Source Of Truth
- `tsconfig.json`
- `tsconfig.app.json`
- `eslint.config.js`
- Surrounding file conventions

## TypeScript Rules
- TypeScript is strict. `strict`, `noUnusedLocals`, and `noUnusedParameters` are enabled.
- Avoid `any`. If it is truly unavoidable, keep it local and justify it with a short comment.
- Prefer explicit domain types from `src/lib/api/types.ts` when available.
- Use `import type` when it improves clarity and fits the surrounding code.
- Do not leave unused params, locals, or dead branches behind.

## Imports
- Prefer `@/` imports over deep relative imports.
- Keep the local import grouping style stable: external packages first, blank line, then internal `@/` imports.
- Do not reorder entire import blocks unless the file already needs editing there.
- There is no import-sorting tool configured, so preserve nearby style.

## Formatting And Editing Discipline
- No Prettier config is present.
- ESLint is intentionally light.
- Match the surrounding style of the file you edit.
- Avoid drive-by formatting or mass style rewrites.
- Favor small diffs.
- Keep comments rare and only when they reduce real cognitive load.

## Naming Conventions
- Components, pages, layouts, and stores: `PascalCase`
- Hooks: `useFeatureName`
- Utility functions and variables: `camelCase`
- True module-level constants: `UPPER_SNAKE_CASE`
- API modules: feature-oriented names such as `jobsApi.ts`
- Tests: `ComponentName.test.tsx` or `moduleName.test.ts`

## Existing File Edits
- First identify whether the file is admin shell code, public-shell code, shared infrastructure, or tests.
- Be extra conservative in shared infrastructure files.
- Preserve surrounding conventions.
- If a file is inconsistent, make the smallest local improvement needed.

## Related Docs
- `docs/agents/testing-and-verification.md`
- `docs/agents/source-of-truth.md`

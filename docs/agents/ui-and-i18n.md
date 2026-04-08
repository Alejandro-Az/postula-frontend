# UI And I18n Guide

Status: active

## Use This When
- The task touches public pages, components, translations, feedback states, styling, or responsive behavior.
- You need to know language and UX rules for visible product behavior.

## Skip This When
- The task is only about API contracts, auth internals, or documentation maintenance.
- The task only needs route ownership or shared infra boundaries.

## Source Of Truth
- `src/pages/public/*`
- `src/pages/empresa/*`
- `src/index.css`
- `src/locales/es/common.json`
- `src/locales/en/common.json`

## UI Rules
- Source code stays in English.
- User-facing UI copy and translations stay in Spanish.
- Build mobile-first responsive layouts.
- Public shell extensions should use the existing Postula CSS-variable theme instead of hardcoded colors whenever possible.
- Dark mode should continue to work through the existing variable-based approach.

## React UI Expectations
- Keep components focused.
- Move reusable stateful logic into custom hooks.
- Prefer existing Kaan Core UI components before introducing new primitives.
- Do not add memoization helpers by default unless a real need exists or nearby code already uses them.
- Follow the local React style already used in the file or feature.

## Feedback States
- Loading states should use skeletons, not ad hoc generic spinners.
- Expected API failures should be handled explicitly.
- Use existing feedback components such as `InlineAlert` or `ModuleErrorBoundary` when appropriate.
- Empty states should explain the situation and include a CTA when useful.
- Do not leave debug logging in shipped code.

## Translation Scope
- Keep source code identifiers in English.
- Keep copy, labels, errors, and translation strings in Spanish unless the feature explicitly supports multiple locales.
- Preserve the existing i18n structure when adding keys.

## Related Docs
- `docs/active/i18n-guidelines.md`
- `docs/agents/postula-shells.md`

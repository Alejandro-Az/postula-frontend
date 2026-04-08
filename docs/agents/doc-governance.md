# Doc Governance

Status: active

## Use This When
- You are creating, splitting, or editing agent-facing docs.
- You want to keep docs useful without forcing every agent to read everything.

## Skip This When
- You only need product behavior, routes, or API rules.

## Required Shape For Agent Docs
- `Status`: `active` or `historical`
- `Use This When`
- `Skip This When`
- `Source Of Truth`
- The smallest set of rules needed for that topic
- `Related Docs`

## Writing Rules
- Optimize for fast routing, not completeness.
- Keep docs scoped by task, not by audience alone.
- Avoid mixing agent instructions, product specs, and migration notes in one file.
- Prefer linking to the real source of truth instead of repeating long excerpts.
- If a doc starts turning into a dump, split it.

## When To Create A New Doc
- A topic is consulted often enough to deserve its own route.
- The topic has a different source of truth than the current doc.
- Keeping it in the current file would force unrelated tasks to read extra context.

## When Not To Create A New Doc
- The new file would only hold a handful of bullets that fit naturally in an existing doc.
- The split would create routing confusion.
- The topic is historical and can live in the historical notes doc.

## Maintenance Rules
- Mark stale docs as historical instead of pretending they are active.
- Remove dead links and renamed-doc references quickly.
- If a doc conflicts with code, either fix the doc or explicitly mark it historical.
- Prefer a short index plus focused docs over a single giant instruction file.

## Related Docs
- `docs/agents/source-of-truth.md`
- `AGENTS.md`
- `CLAUDE.md`

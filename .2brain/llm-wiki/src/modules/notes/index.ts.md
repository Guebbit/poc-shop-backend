---
source: src/modules/notes/index.ts
source_sha256: 4820cbc82b39458c5510268ca3623c03985d6bd47b175150701f5db91e5ff692
context_sha256: f412f9af9855222db503e2710bf390af459d3f99d574a79bb4d4992012f967df
generated_at: 2026-12-14T12:59:53.557646+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/index.ts

## Purpose
Public barrel of the `notes` module. It is the only surface sibling modules may import from. It re-exports the note service, its domain rules, the publish event and the model's types.

## Key elements
- `export * from './services'`: the note service.
- `export * from './domain'`: the domain rules.
- `export * from './events'`: events, including the publish event.
- `export type * from './model'`: the model's **types only**, with no runtime value.

The file contains no logic of its own.

## Relationships
- `./services` (`src/modules/notes/services/index.ts`), `./domain` (`src/modules/notes/domain/index.ts`) and `./events` (`src/modules/notes/events.ts`) are re-exported in full.
- `./model` (`src/modules/notes/model.ts`) is re-exported as types only.
- `tests/cross-cutting/webhook-event-producers-core.test.ts` is a graph neighbor. The file content doesn't show how the test uses this barrel.

## Notes
- The module doc comment sets the barrel rule. Never export a repository, the model's runtime value, a wiring file or `factories.ts`.
- Siblings must import from this barrel and not from internal files.
- The doc comment points to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel`.

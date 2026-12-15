---
source: src/modules/tasks/index.ts
source_sha256: 416d6bd487e1a644b14a57878164d58c343da74ec108a3f2aa4886fbfb0241a5
context_sha256: 440fa890fcfe8d9fc28d9d518a895572a0368a7ed533fe815a5433d1423d3851
generated_at: 2026-12-14T14:23:14.434411+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/index.ts

## Purpose
Public barrel for the Tasks module. Its header comment states it is the only surface a sibling module may import, so other modules depend on `tasks` through this file rather than reaching into its internals.

## Key elements
- `export * from './services'`: re-exports the module's services.
- `export * from './domain'`: re-exports the domain layer.
- `export * from './emails'`: re-exports the email-related exports.
- `export type * from './model'`: re-exports the model as types only, so no runtime values from the model pass through the barrel.
- `export * from './events'`: re-exports the module's events.

The file declares no logic of its own.

## Relationships
- Re-exports from `src/modules/tasks/services/index.ts`, `src/modules/tasks/domain/index.ts`, `src/modules/tasks/emails.ts`, `src/modules/tasks/model.ts` and `src/modules/tasks/events.ts`.
- The neighbor files in `notifications`, `shop-tasks` and `zammad` are linked to this barrel in the dependency graph. Given the barrel's stated role, they are presumably consumers of it, but the file itself shows no details of how they use it.

## Notes
- The header links to `docs/understand/strategic-ddd.md` (the "published language — the barrel" section) and `docs/modules/tasks.md` (the "its neighbourhood" section) for the design rationale.
- Anything not re-exported here is not part of the module's public surface. Adding or removing an export here changes what sibling modules can use.
- The model is exported with `export type *`, so sibling modules can use its types but not its runtime values.

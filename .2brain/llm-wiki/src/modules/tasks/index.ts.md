---
source: src/modules/tasks/index.ts
source_sha256: 416d6bd487e1a644b14a57878164d58c343da74ec108a3f2aa4886fbfb0241a5
context_sha256: d89ad00b50690bf81ee554ebafc1a308ead34f37d33d1f4e589b4321afffbeed
generated_at: 2026-12-19T12:14:54.816588+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/index.ts

## Purpose
Public barrel for the Tasks module. Its header comment states it is the only surface a sibling module may import. It contains no logic and only re-exports the module's internals.

## Key elements
- `export * from './services'`: re-exports the module's services.
- `export * from './domain'`: re-exports the domain layer.
- `export * from './emails'`: re-exports the email-related exports.
- `export type * from './model'`: re-exports the model as types only, so no runtime values come from it.
- `export * from './events'`: re-exports the module's events.

## Relationships
- **Re-exported from:** `src/modules/tasks/services/index.ts`, `src/modules/tasks/domain/index.ts`, `src/modules/tasks/emails.ts`, `src/modules/tasks/model.ts` and `src/modules/tasks/events.ts`.
- **Likely consumers:** `src/modules/account-tasks/services/tasks.ts`, `src/modules/shop-tasks/services/tasks.ts`, `src/modules/notifications/module.ts` and `src/modules/notifications/services/subscribers.ts` are in the graph as neighbors. The task-alert, due-soon, overdue, erasure and openings tests are also neighbors. I can't confirm from this file what each one imports, but sibling modules are meant to reach Tasks through this barrel.

## Notes
- Because `model` is exported with `export type *`, consumers can import its types but not any runtime values.
- The header comment points to `docs/understand/strategic-ddd.md` (the "published language — the barrel" section) and `docs/modules/tasks.md` for the design rationale.

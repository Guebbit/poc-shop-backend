---
source: src/modules/stock-alerts/index.ts
source_sha256: 10f4b9a8e1baea7cd81414127143e58af2173d3bd3d601239f935e79de0a3e3b
context_sha256: 1b8063bdedc6a44438af6d715d7f0d5e5a09b19aeff10d8928ba76458803a2d8
generated_at: 2026-12-14T14:19:20.361572+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/index.ts

## Purpose
Public barrel for the stock-alerts module. Its doc comment states it is "the only surface a sibling may import", so other modules should depend on this file and not reach into the module's internal files.

## Key elements
- `export * from './service'`: re-exports everything from the service file.
- `export * from './events'`: re-exports everything from the events file.
- `export * from './emails'`: re-exports everything from the emails file.
- `export type * from './model'`: re-exports the model file as types only, so no runtime values from it are exposed.

## Relationships
- Re-exports `service.ts`, `events.ts`, `emails.ts` and the model file from the same directory. It contains no logic of its own.
- Listed as graph neighbors, so they relate to this barrel through the dependency graph:
  - `src/modules/shop-tasks/module.ts`
  - `src/modules/shop-tasks/tests/integration/notices.test.ts`
  - `tests/integration/draft-language-never-leaks.test.ts`
  - `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts`
- The file content does not show what each of these uses from the barrel.

## Notes
- Model exports are type-only. Runtime access to model values has to go through the other re-exported files, if they provide it.
- The header links to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` and `docs/modules/stock-alerts.md#its-neighbourhood` for the design rationale.
- Anything exported from `service`, `events` or `emails` becomes part of the module's public surface, because of the `export *` re-exports.

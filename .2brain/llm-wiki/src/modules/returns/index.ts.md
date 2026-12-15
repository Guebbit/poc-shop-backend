---
source: src/modules/returns/index.ts
source_sha256: 6af531a72a1d99f749a7ca5e654a1d1b8794d76e435052746dcba93f2eee818d
context_sha256: 9af5e470c0094fc7cbc076e07cb0750f26cda77db9df42e5515414a9ebce3573
generated_at: 2026-12-14T14:01:17.657559+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/index.ts

## Purpose
Public barrel for the Returns module. Per its header comment, it is the only surface a sibling module may import. It re-exports the service layer, domain, events and emails, and exposes the model as types only. `returnRepository` and the model's runtime stay internal. The comment gives the reason: returns should only be opened, decided or received through the service rules that make each of those steps exactly-once.

## Key elements
- `export * from './services'`: the service layer, which the header calls "the door" into the module.
- `export * from './domain'`: domain exports.
- `export * from './events'`: return-related events.
- `export * from './emails'`: return-related emails.
- `export type * from './model'`: model types only, with no runtime values.

The file has no logic of its own.

## Relationships
- Re-exports the five sibling entry points: `src/modules/returns/domain/index.ts`, `src/modules/returns/emails.ts`, `src/modules/returns/events.ts`, `src/modules/returns/model.ts` (types only) and `src/modules/returns/services/index.ts`.
- Other modules reach Returns through this barrel. Those in the neighbor list are `shop-tasks` (`src/modules/shop-tasks/module.ts`, `src/modules/shop-tasks/services/digest.ts`, `src/modules/shop-tasks/services/work-summary.ts`) and `stats` (`src/modules/stats/services/breakdowns.ts`, `src/modules/stats/services/sales.ts`).
- Tests that touch it are `src/modules/shop-tasks/tests/integration/staff-notices.test.ts`, `tests/cross-cutting/webhook-event-producers.test.ts` and `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts`.

## Notes
- Adding a runtime export to `model` or exposing the repository through this barrel would break the encapsulation the header describes. Keep such exports internal.
- The header links to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` for the "published language" rationale.

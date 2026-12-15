---
source: src/modules/inventory/index.ts
source_sha256: 444cc45b8cbcf1455e15d349e4485559cc5343aad2237b6e9e1c5d6adaec4520
context_sha256: 9bbf4a6e84408ff0695e7a4bba51303e2b734641794e39662360e6402272d78f
generated_at: 2026-12-14T12:38:30.249882+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/index.ts

## Purpose
Public barrel for the inventory module. It is the only surface sibling modules may import. It deliberately leaves out the repositories, both models and all counter primitives, so callers can't manipulate stock counters directly. A sibling asks for a transition by name and gets a boolean back. How that transition affects counters stays internal to the module.

## Key elements
- `export * from './services'`: re-exports the module's service functions, which are the named transitions callers use.
- `export * from './domain'`: re-exports domain exports.
- `export * from './events'`: re-exports the module's events.
- `export type * from './model'`: re-exports the model **types only**. No runtime model values are exposed.

## Relationships
- The cart services (`src/modules/cart/services/checkout.ts`, `items.ts`, `shelf.ts`, `view.ts`) and `src/modules/delivery/module.ts` are listed as graph neighbors. Their relationship to this barrel is not visible in the file, but the barrel's doc comment says siblings may import only from here.
- The cart integration tests (backorder, checkout-expected-total, merge, preorder, stock-flag, stock) and the delivery tests (`factories.ts`, backorder, lost-parcel, override-sync) are also neighbors. They sit on the consuming side of the dependency graph.

## Notes
- Don't add exports for repositories, models or counter primitives. The file's doc comment says publishing any of them would give back the ability this module exists to take away.
- The model re-export uses `export type *`, so it stays type-only by design.
- This file holds no logic of its own. To find what is actually exported, read `./services`, `./domain` and `./events`.
- The doc comment's `@see` references point to documentation on the module's neighbourhood and on the "published language" barrel pattern.

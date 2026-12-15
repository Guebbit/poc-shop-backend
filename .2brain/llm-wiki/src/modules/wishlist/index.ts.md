---
source: src/modules/wishlist/index.ts
source_sha256: 90f1e9ddb017eb239aaac0899248baff306ab49ed2b8af6a15ed56e79a37ebd0
context_sha256: 63b11b5faef442840c9e5d989fb4cf28ad3c6ed9e7825605934647255eef3c58
generated_at: 2026-12-14T15:03:56.456076+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/index.ts

## Purpose
Public barrel for the wishlist module. Its doc comment states it is the only surface a sibling module may import, so other modules depend on wishlist through this file rather than its internals.

## Key elements
- `export * from './service'` — re-exports the service's runtime exports.
- `export * from './events'` — re-exports the module's events.
- `export type * from './model'` — re-exports model types only (type-level, no runtime values).
- `export type * from './presenter'` — re-exports presenter types only.

The file defines no logic of its own.

## Relationships
- `src/modules/wishlist/service.ts` and `src/modules/wishlist/events.ts` are re-exported in full, so their values and types are part of the public API.
- `src/modules/wishlist/model.ts` and `src/modules/wishlist/presenter.ts` are exposed as types only. Consumers cannot import runtime values from them via this barrel.
- `src/modules/shop-tasks/module.ts` and the integration tests (`src/modules/cart/tests/integration/product-restored-meanwhile.test.ts`, `src/modules/shop-tasks/tests/integration/notices.test.ts`) are listed as graph neighbors. Their dependency on this file is inferred from the graph, not visible in the file itself.

## Notes
- The `export type *` form guarantees that model and presenter exports stay type-only at the barrel boundary.
- The doc comment points to `docs/understand/strategic-ddd.md` (the "published language — the barrel" section) and `docs/modules/wishlist.md` for the rationale and the module's neighbourhood.

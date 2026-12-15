---
source: src/modules/products/tests/spec-world.ts
source_sha256: a5cd3a78b925bab72f5e3af963f9a7dbcad9cf0990b876788760a4657063e2e0
context_sha256: fa9af0cff349820398d1edfc28b483b1c5ce41fbb254b0f93253a12c3c0deb16
generated_at: 2026-12-14T13:58:03.653515+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/spec-world.ts

## Purpose
Declares what the `products` module contributes to the shared "sweeps" test world: a seeded, stocked product whose id fills the `{productId}` path parameter. It covers the catalogue, wishlist and cart routes.

## Key elements
- `specWorld` (exported `SpecWorldContribution`):
  - `key: 'productId'`: the name under which the seeded value is registered.
  - `seed`: calls `createProduct({ onHand: 50 })` and resolves to `String(product._id)`. The stock level of 50 is meant to be high enough that no sweep exhausts it.
  - `parameters: ['productId']`: the path parameter this contribution supplies.
  - `pathPrefixes: [/^\/(?:products|wishlist|cart)\//]`: the route paths this contribution applies to, which are those starting with `/products/`, `/wishlist/` or `/cart/`.

## Relationships
- Imports the `SpecWorldContribution` type from `@tests/spec-world`, which corresponds to `tests/support/spec-world.ts`. That file defines the contract this module fulfils.
- Imports `createProduct` from `./factories` (`src/modules/products/tests/factories.ts`) to create the stored product.

## Notes
- The header's `@see` points to `docs/understand/modules-template.md#what-to-clean-up-by-hand`. This suggests the file is one of the things to clean up by hand when the `products` module is removed.

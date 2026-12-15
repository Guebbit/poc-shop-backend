---
source: src/modules/wishlist/tests/spec-world.ts
source_sha256: c170b687cbe859616689fa99a8f2bdcc5efbea3c02ca51c755b1995fd144ebf0
context_sha256: 46ff1f3f394de696940aa828c9e588e76c9f5dba03d3ecbd3a45588899ba4b7c
generated_at: 2026-12-14T15:06:22.765084+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/spec-world.ts

## Purpose
Declares what the `wishlist` module contributes to the shared "world" used by the sweeps (the test harness in `tests/support/spec-world.ts`). It saves the world's product to the sweep account's wishlist so that wishlist paths have a line to act on.

## Key elements
- `specWorld` (exported, typed `SpecWorldContribution`):
  - `key: 'wishlistProductId'`: the name under which the seeded value is stored in the world.
  - `needs: ['productId']`: depends on the world's `productId` being available first.
  - `seed(owner, world)`: calls `wishlistService.add` for the owner with `world.productId`, using a `customer` caller context for that owner. If the result is not `success`, it throws `spec-world: the wishlist line was refused`. Otherwise it resolves to `world.productId`, because the product id is what identifies a wishlist line.
  - `pathPrefixes: [/^\/wishlist\//]`: the routes this contribution applies to.
  - `personalData: 'wishlist'`: tags the module's personal data as `wishlist`.

## Relationships
- `src/modules/wishlist/service.ts`: provides `wishlistService`, whose `add` is used to seed the line.
- `tests/support/callers.ts`: provides `callerContextAs`, used to build the `customer` caller context for the owner.
- `tests/support/spec-world.ts`: defines the `SpecWorldContribution` type this file implements (imported as `@tests/spec-world`).

## Notes
- The module header's `@see` reference points to the "what to clean up by hand" section of a module-removal doc, which is relevant when removing the module.
- The seed fails loudly if the add is refused, so a failure here surfaces at world setup rather than inside a wishlist path.

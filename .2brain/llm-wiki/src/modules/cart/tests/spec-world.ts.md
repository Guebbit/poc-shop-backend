---
source: src/modules/cart/tests/spec-world.ts
generated_at: 2026-12-14T12:26:57.719334+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/spec-world.ts

## Purpose
Declares what the `cart` module contributes to the shared "world" used by the sweeps (generic test sweeps that run as a seeded account). It seeds one unit of the world's product into the cart of the account the sweep runs as. It is deliberately not named by any path, because a cart with a physical line makes `POST /cart/checkout` require a shipping method, and the request sweeps' generated body cannot supply one.

## Key elements
- `specWorld` (export, typed `SpecWorldContribution`):
  - `key: 'cartProductId'`: the name under which the seeded value is stored in the world.
  - `needs: ['productId']`: depends on the world's product being seeded first.
  - `seed(owner, world)`: calls `cartService.addItemById(String(owner._id), world.productId, 1)`. If the result's `success` is falsy, it throws `Error('spec-world: the cart line was refused')`. Otherwise it resolves to `world.productId`, because a cart line is identified by the product's id.
  - `personalData: 'cart'`: tags the contribution as holding personal data under `'cart'`.

## Relationships
- `src/modules/cart/services/index.ts`: supplies `cartService`, whose `addItemById` does the seeding.
- `tests/support/spec-world.ts`: the `@tests/spec-world` import resolves here for the `SpecWorldContribution` type, which defines the contribution shape. This file only imports the type.

## Notes
- The `productId` it depends on comes from another contribution to the world. This file doesn't define it.
- Seeding fails loudly. A refused cart add throws rather than continuing with a missing line.
- The header's `@see` points to `docs/build/module-removal.md#what-to-clean-up-by-hand`, which covers cleanup when a module is removed.

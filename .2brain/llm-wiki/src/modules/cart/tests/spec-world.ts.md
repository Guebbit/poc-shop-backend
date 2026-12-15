---
source: src/modules/cart/tests/spec-world.ts
source_sha256: 7a54d2367ccd72602f8ae3c28ace52a6df7603b7a020c619732d7be2b048ef32
context_sha256: 30a0c1246b10f7952cde0e1e56e8dd7223f0db0dca21e6ef9b71df8375835d85
generated_at: 2026-12-15T06:12:26.969012+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/spec-world.ts

## Purpose
Declares what the `cart` module contributes to the shared "world" used by the sweep tests. It seeds one unit of the world's product into the cart of the account the sweep runs as. No path names it. A cart with a physical line makes `POST /cart/checkout` ask for a shipping method, and the request sweeps' generated body can't supply one.

## Key elements
- `specWorld: SpecWorldContribution` is the file's only export, a contribution object with these fields:
  - `key: 'cartProductId'` is the name the seeded value is stored under in the world.
  - `needs: ['productId']` means the world's product must be seeded first.
  - `seed(owner, world)` calls `cartService.addItemById(String(owner._id), world.productId, 1)`. If the result is not `success`, it throws `Error('spec-world: the cart line was refused')`. Otherwise it resolves to `world.productId`, because a cart line is identified by the product's id.
  - `personalData: 'cart'` tags the contribution as holding the owner's personal data under `'cart'`.

## Relationships
- `src/modules/cart/services/index.ts`: provides `cartService`, whose `addItemById` does the actual seeding.
- `tests/support/spec-world.ts`: the `@tests/spec-world` import, which supplies the `SpecWorldContribution` type this file conforms to. The file only imports the type from there.
- It depends on another module's contribution that provides `productId`.

## Notes
- The seed returns the product id, not a separate cart-line id.
- The header's `@see` points to a "what to clean up by hand" section about module removal, in a doc that is not present in this repository. The nearest existing doc is `docs/understand/modules-template.md`.

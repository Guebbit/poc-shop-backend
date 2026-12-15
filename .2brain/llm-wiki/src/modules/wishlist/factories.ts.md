---
source: src/modules/wishlist/factories.ts
source_sha256: e4c657f9b17dae6bf1dde372f9b48f3c96000303def1e2710123d73178ecb392
context_sha256: e8485f0e0ba65e17dc5171495df3b7190b18b414d0a710606d7a0ff1786377ae
generated_at: 2026-12-14T15:03:49.094076+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/factories.ts

## Purpose
Test-fixture builder for wishlist rows. A wishlist is addressed by owner (`userId` is unique and no wishlist id reaches the wire), so, like the cart factory, it takes no `_id` override. Lines are bare product ids rather than full `WishlistItem` objects, because a wishlist only records whether a product is wanted, not a quantity.

## Key elements
- `WishlistOverrides`: input shape. `userId` (24-char hex `Id`) is required. `productIds?: Id[]` is optional; when absent, the schema's `default: []` applies.
- `WishlistFixture`: `Partial<WishlistDocument>` with `userId` required. It is ready to pass to `wishlistRepository.create`.
- `makeWishlist({ userId, productIds })`: returns a fixture with `userId` converted to a `Types.ObjectId`. If `productIds` is provided, it sets `items` to `productIds.map(id => ({ productId: new Types.ObjectId(id) }))`. Otherwise it omits `items` entirely.

## Relationships
- `./model`: supplies the `WishlistDocument` type that `WishlistFixture` is derived from. Only the type is imported.
- `@types` (`src/types/index.ts`): supplies the `Id` type used for `userId` and `productIds`.
- `../cart/factories`: the sibling factory whose owner-addressed, no-`_id` convention this file follows. It is referenced in comments, not imported.
- `src/modules/wishlist/tests/unit/factories.test.ts`, `src/modules/delivery/tests/unit/fulfillment.test.ts` and `scenarios/wishlist.ts` are graph neighbors of this file. The file's content does not show how they use it.

## Notes
- An empty `productIds: []` is not the same as omitting it. The empty array produces `items: []` explicitly, while omission leaves `items` to the schema default.
- Ids are passed as strings and converted to `ObjectId` inside the factory, so callers should not pass `ObjectId` instances.

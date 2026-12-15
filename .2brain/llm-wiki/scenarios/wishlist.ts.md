---
source: scenarios/wishlist.ts
source_sha256: a92152aab334f4ba847594a07a345744e2ec8594321a46af7f02a97321afbd91
context_sha256: 705ba1a550869430f16d76fa5ea7327b4da961a7ebf0f63ab167ef5a52713fac
generated_at: 2026-12-15T05:55:14.549146+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/wishlist.ts

## Purpose
Defines the wishlist slice of the demo seed dataset: one wishlist per demo account, containing only publicly visible products. Restricting to visible products matters because a line pointing at a soft-deleted or inactive product (e.g. `heaterSoftDeleted`, `bundleInactive`) would show up as a hole on the storefront wishlist page, since the scoping rules refuse to return those products.

## Key elements
- `wishlistFixtures` (module-private): two wishlists built with `makeWishlist`.
  - Admin (`SEED_ADMIN_ID`): one product, `scratchPostOutOfStock`.
  - Customer (`SEED_USER_ID`): two products, `dogFoodStandard` and `dogBedPremium`.
  - No `_id` is pinned.
- `seedWishlistsCollection()` (module-private): runs `insertIfAbsentForOwner(wishlistRepository, wishlist)` for every fixture in parallel. It returns `Promise<SeedOutcome[]>`.
- `moduleFixture` (exported): `{ seed: seedWishlistsCollection }`, the module's entry in the `shop` fixture table.

## Relationships
- `scenarios/accounts.ts`: supplies `SEED_ADMIN_ID` and `SEED_USER_ID`, the owners of the wishlists.
- `scenarios/product-ids.ts`: supplies `SEED_PRODUCT_IDS`, the named product ids the wishlists reference.
- `scenarios/seed.ts`: supplies `insertIfAbsentForOwner` and the `SeedOutcome` type.
- `src/modules/wishlist/factories.ts`: supplies `makeWishlist`, which builds the fixture documents.
- `src/modules/wishlist/repository.ts`: supplies `wishlistRepository`, the target of the inserts.

## Notes
- Idempotency comes from `insertIfAbsentForOwner` keying on `userId`, so pinning an `_id` would add nothing.
- The file's comments say `moduleFixture` is collected by `./module-fixtures` and picked up by `npm run regenerate`, which writes `scenarios/module-fixtures.ts`. Deleting this file therefore removes its entry. The same comments say the furnished seed, also behind `shop`, runs the seeding.
- The comments say `dogFoodStandard` is in none of the customer's carts, so moving it to the cart is a visible state change in a demo.

---
source: scenarios/wishlist.ts
generated_at: 2026-12-14T10:11:40.941978+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/wishlist.ts

## Purpose
Defines the wishlist slice of the demo dataset. It builds one wishlist per demo account and seeds them idempotently. Only publicly visible products are saved. A line pointing at a soft-deleted or inactive product (e.g. `heaterSoftDeleted`, `bundleInactive`) would render as a hole on the storefront wishlist page, because the scoping rules refuse to return those products.

## Key elements
- `wishlistFixtures` (module-private): two wishlists built with `makeWishlist`.
  - Admin (`SEED_ADMIN_ID`) has one product: `scratchPostOutOfStock`.
  - Customer (`SEED_USER_ID`) has two products: `dogFoodStandard` and `dogBedPremium`.
- `seedWishlistsCollection` (module-private): runs `insertIfAbsentForOwner(wishlistRepository, wishlist)` for every fixture via `Promise.all`. It returns `Promise<SeedOutcome[]>`.
- `moduleFixture` (export): `{ seed: seedWishlistsCollection }`. This is the module's entry in the `shop` fixture table.

## Relationships
- `scenarios/accounts.ts`: supplies `SEED_ADMIN_ID` and `SEED_USER_ID`, which are used as wishlist owners.
- `scenarios/product-ids.ts`: supplies `SEED_PRODUCT_IDS`, the named product ids referenced by the fixtures.
- `scenarios/seed.ts`: supplies `insertIfAbsentForOwner` and the `SeedOutcome` type.
- `src/modules/wishlist/factories.ts`: supplies `makeWishlist`, which builds each fixture.
- `src/modules/wishlist/repository.ts`: supplies `wishlistRepository`, the target of the inserts.

## Notes
- Fixtures have no pinned `_id`. `insertIfAbsentForOwner` keys on `userId`, so an id would add no idempotency.
- When adding saved products, use only publicly visible ids from `SEED_PRODUCT_IDS`.
- `moduleFixture` is picked up by `npm run regenerate` (into `scenarios/module-fixtures.generated.ts`), so deleting this file deletes the entry. The seed is run by the furnished seed, which is also behind `shop`.
- A comment says `dogFoodStandard` is in none of the customer's carts. This lets a demo show moving it to the cart as a visible state change.

---
source: src/modules/wishlist/tests/unit/schema-contract.test.ts
source_sha256: 135a01860b8ff11e1da632ab0e38504cfe35b71e25dc7190ab9017275762ebdd
context_sha256: afef88fd672c56259246b0ffb1e075495e39ff1a8e4b76852e411e7a9f1e536b
generated_at: 2026-12-14T15:06:47.607954+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/unit/schema-contract.test.ts

## Purpose
Unit tests that pin the contract of `wishlistSchema`. They assert that the schema declares the things the rest of the wishlist module relies on: one wishlist per user enforced by the database, an always-present `items` array, lines with no `_id` and no quantity, and the indexes that product deletion needs.

## Key elements
- `describe('wishlistSchema')` has seven tests, all inspecting the schema without a database:
  - **Required paths:** only `userId` is required. `items` is not, because the upsert that creates a wishlist has no items to supply.
  - **Unique owner:** `indexOptionSpecs` contains `userId_1: unique=true`, so "one wishlist per user" is a database fact. This is what lets mutations be a single unguarded `findOneAndUpdate(..., { upsert: true })`.
  - **Default items:** `items` defaults to `[]`, so readers never see `undefined`.
  - **References:** `userId` is an `ObjectId` ref to `User`. `items[].productId` is a ref to `Product`.
  - **Line shape:** the `items` sub-schema has `_id: false`, because `WishlistItem` in `openapi.yaml` is `additionalProperties: false`. Its only path, and its only required path, is `productId`, so there is no quantity.
  - **Indexes:** `indexSpecs` equals exactly `['items.productId_1: items.productId+1', 'userId_1: userId+1']`. The `items.productId` index serves the lookup of wishlists that contain a product when that product is deleted. It is left unnamed on purpose.
  - **Timestamps:** `timestamps` is `true`.

## Relationships
- Imports `wishlistSchema` from `src/modules/wishlist/model.ts`, the only code under test.
- Imports the helpers `defaultOf`, `indexOptionSpecs`, `indexSpecs`, `optionsOf`, `pathNames`, `refOf`, `requiredPaths`, `subSchema` and `typeOf` from `@tests/schema`, which maps to `tests/support/schema.ts`. They turn Mongoose schema internals into plain values that can be compared.

## Notes
- The index assertions use exact equality, so adding a field or index to the schema fails these tests until they are updated.
- The comments in the file record the design reasons: no quantity, so `$addToSet` alone makes adds idempotent; an empty default array instead of an absent one; and the unnamed product index, which Mongoose names itself because nothing else creates it.

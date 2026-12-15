---
source: src/modules/wishlist/tests/unit/factories.test.ts
source_sha256: e6fcc1f4d513c0bab4a4c2d0fc4742913371c495520d0075c285efce94baa176
context_sha256: 2ad2074aa7d7f5d7e58f96561358a9ee4d39572541b09d3018686d837675c769
generated_at: 2026-12-14T15:06:36.620993+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/unit/factories.test.ts

## Purpose
Unit tests for `makeWishlist`, the wishlist fixture builder in `src/modules/wishlist/factories.ts`. They pin down how the factory turns bare product ids into wishlist lines and how it handles owner ids, so seed files don't repeat that mapping.

## Key elements
- `USER`, `DOG_FOOD`, `DOG_BED`: constant hex ObjectId strings used as the owner id and as two product ids.
- `describe('makeWishlist')` contains five tests:
  - **Owner id:** `userId` is stored as a real `Types.ObjectId` that stringifies back to the input.
  - **No items given:** with no `productIds`, the result has no `items` key (`Object.hasOwn` is false), so the schema default applies.
  - **Wrapping:** each bare product id becomes a line whose `productId` is a `Types.ObjectId`, in the same order.
  - **Line shape:** a line's keys are exactly `['productId']`. It has no quantity, which is what separates it from a cart line.
  - **Empty vs. absent:** `productIds: []` yields `items` equal to `[]`, which differs from omitting `productIds`.

## Relationships
- Imports `makeWishlist` from `@modules/wishlist/factories` (`src/modules/wishlist/factories.ts`), the only unit under test.
- Imports `Types` from `mongoose` to check the `ObjectId` instances.

## Notes
- The factory's input takes `productIds` (bare ids), while its output `items` holds `{ productId }` objects.
- Adding extra fields such as quantity to a line would break the "nothing but a product id" test. The in-file comment says the schema strips such fields and the contract forbids them.

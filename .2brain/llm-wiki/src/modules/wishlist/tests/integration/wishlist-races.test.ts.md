---
source: src/modules/wishlist/tests/integration/wishlist-races.test.ts
source_sha256: 83ec932252e56ec48de7b7c8dfa434b7b686a1a64380c433aa630341bf00333b
context_sha256: 810229ade3550338ee74e80ee1bccd64625389b9c2e1ba512361f27f6a506ac7
generated_at: 2026-12-14T15:06:13.865657+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/integration/wishlist-races.test.ts

## Purpose
Integration tests for concurrency behavior of the wishlist endpoints (`POST /wishlist/items` and `POST /wishlist/items/:productId/move-to-cart`). They hold `src/modules/wishlist/repository.ts`'s lack of a retry budget (unlike `src/modules/cart/repository.ts`) to its justification, which rests on the shape of its writes. The companion `cart-races.test.ts` covers the other half of the same reasoning.

## Key elements
- **RW1, same product**: `RACE_SIZE` concurrent saves of one product. Every request must return 200, and the user ends up with one wishlist holding one line. This guards the `$addToSet` line-level guarantee and would fail if it were replaced with `$push`.
- **RW1, different products**: `RACE_SIZE` concurrent saves of distinct products. All lines must be kept on a single wishlist. A single-product race cannot tell a working set-append from a broken one, so this case is needed too.
- **RW2, first save raced**: starts from an account with no wishlist and asserts that all requests return 200, none return 409, and exactly one wishlist document exists. The 409 count is asserted by value because a losing upsert surfaces as E11000, which `databaseErrorInterpreter` maps to 409. That is below 500, so `expectNoServerErrors` alone would miss it.
- **Save vs. move-to-cart**: alternates saves and move-to-cart calls on the same already-saved line. It asserts no 5xx, that 200 plus 404 accounts for every request, that exactly one wishlist exists, and that it holds at most one line. It does not assert whether the line ends up saved or moved.

## Relationships
- `@tests/http`: supplies `api()` for requests and `authenticateAs()`, which creates a fresh user and a bearer token.
- `@tests/race`: supplies `RACE_SIZE`, `raceN`, `countStatus` and `expectNoServerErrors`.
- `@tests/setup-test-db`: `setupTestDb()` is called at module level to set up the test database.
- `@modules/products/tests/factories`: `createProduct` creates the products that get saved.
- `@modules/wishlist/model`: `wishlistModel` is queried directly to check document and line counts.
- The file imports `@tests/http` and `@tests/race` by alias, which presumably map to `tests/support/http.ts` and `tests/support/race.ts`. `tests/support/api.ts` is a graph neighbor, but the file does not import it directly.

## Notes
- RW2 works because the upsert filter is an exact equality on `userId`, the unique index's own key. The file's comments say this is not a general property of upserts: the cart's second step filters on `{ userId, 'items.productId': { $ne } }`, is not an exact match, and does lose. If the wishlist filter gains another condition, losers would start returning 409, which this contract does not declare.
- RW2 starts from an empty wishlist because once the document exists, `upsert` is never consulted and there is no document race left to run.
- The save vs. move-to-cart test deliberately does not assert the cart's quantity. `wishlistService.moveToCart` checks that the line is saved and writes the cart before removing the line, so N concurrent moves would increment the cart N times. Closing that gap would contradict the move-to-cart description in `openapi.yaml`. That description is shared across three repos, so changing it is a cross-repo contract change.

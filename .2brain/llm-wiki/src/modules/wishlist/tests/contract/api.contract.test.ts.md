---
source: src/modules/wishlist/tests/contract/api.contract.test.ts
source_sha256: 4806dd572e09dae0aa708e2deb7d4dcd91243408b9c290245336bc9633055383
context_sha256: a7bf147cd5cd1ae79b0deb17125376e0a9d2f80a0176af48bad2214d8601ea5f
generated_at: 2026-12-14T15:05:38.495475+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/wishlist` routes. Every route requires authentication and returns the same `WishlistResponseEnvelope`, so these tests make sure each contract branch (success, validation error, not found, method not allowed) is actually reached over HTTP. Behavioural rules are covered by the unit suite, not here.

## Key elements
- `setupTestDb()` – called at module level to prepare the test database.
- `authenticateWithWishlist()` – local helper. It logs in as `user`, creates a product, and saves it via `POST /wishlist/items`. It throws a descriptive error if setup doesn't return 200, and returns `{ bearer, product }`.
- `GET /wishlist` – covers an empty wishlist and one holding items (`items` is `[{ productId }]`).
- `POST /wishlist/items`:
  - Saving a product returns 200 with the item list.
  - It returns 200 with no `Location` header; the saved product is a line of the wishlist, so there is no 201.
  - It is idempotent: saving an already-saved product returns the same 200 and the same list.
  - A missing `productId` returns 422.
  - A nonexistent product returns 404.
- `DELETE /wishlist/items/{productId}` – removing a saved product returns 200 with an empty list. A product that was never saved returns 404. It also has an `it.each` over `manager`, `moderator` and `admin` that checks move-to-cart works for staff roles (see Notes).
- `POST /wishlist/items/{productId}/move-to-cart` – returns 200, empties the wishlist, and `GET /cart` then shows the line. The line is `quantity: 1`, `availability: 'in_stock'`, `quantityAvailable: 10`, `canIncrease: true`. A product that was never saved returns 404.
- `GET /wishlist/items` – returns 405 with `Allow: OPTIONS, POST`.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`) – imported for its side effects, which set up the contract-test environment.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) – provides `setupTestDb`.
- `@tests/http` (`tests/support/http.ts`) – provides `api()` (the request client), `authenticateAs('user')` and `authenticateAsRole(role)`, which return a `bearer` token.
- `@tests/ids` (`tests/support/ids.ts`) – provides `MISSING_ID`, used for 404 cases.
- `@modules/products/tests/factories` (`src/modules/products/tests/factories.ts`) – `createProduct()` makes the products that get saved or moved.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.
- Exercises the `/cart` route in the move-to-cart test.

## Notes
- The staff-role `it.each` sits inside the `DELETE` describe block but actually calls `move-to-cart`. Its comment says every signed-in account holds a basket, so staff can use it like any customer.
- Assertions are deliberately shallow (status, `items`, key headers). The tests check that each branch is reachable, not business logic.

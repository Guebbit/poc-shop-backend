---
source: src/modules/cart/tests/integration/idempotent-add.test.ts
source_sha256: 53b85815298493c0a8f73d2207027fa09dcf7d6b1564c6b0826708d200bf998b
context_sha256: 7b95fc9d356aaaf2cfa384b052694788dd430defa5716febec03b58c120a701d
generated_at: 2026-12-14T12:23:53.366068+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/idempotent-add.test.ts

## Purpose
Integration tests for idempotent behavior of `POST /cart/items` and `POST /cart/reorder` when an `Idempotency-Key` header is sent. They check two promises: a retry with the same key replays the first response and changes the cart only once, and a new key (a deliberate second click) adds again ("two clicks make two").

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `add(bearer, productId, key)`: local helper. It posts to `/cart/items` with `Authorization` and `Idempotency-Key` headers and a body of `{ productId, quantity: 1 }`.
- `reorder(bearer, orderId, key)`: local helper. It posts `{ orderId }` to `/cart/reorder` with the same headers.
- `heldOf(bearer, productId)`: reads `GET /cart` and returns the quantity held for that product, or `0` if it is absent. It casts the untyped supertest body to `{ productId, quantity }[]`.
- Tests for `POST /cart/items`:
  - The same key sent twice returns 200 both times. The retry has the `idempotent-replayed: true` header and the same body as the first response, and the cart holds 1.
  - A second, different key brings the cart to 2.
- Tests for `POST /cart/reorder`:
  - An order with a quantity of 2, reordered twice under the same key, returns 200 both times. The retry has `idempotent-replayed: true`, and the cart holds 2.
  - A second, different key brings the cart to 4.

## Relationships
- `tests/support/setup-test-db.ts` supplies `setupTestDb`.
- `tests/support/http.ts` supplies `api` (the request client) and `authenticateAs('user')`, which returns `bearer` and `user`. The file imports these through the `@tests/http` alias. The neighbor `tests/support/api.ts` is not imported directly in this file.
- `tests/support/replay.ts` supplies `sendTwice`, which returns `{ first, retry }` for the same request.
- `src/modules/products/tests/factories.ts` supplies `createProduct`.
- `src/modules/orders/tests/factories.ts` supplies `createOrder` and `toOrderItem`, which build the order to be reordered.

## Notes
- The assertion on replay is the `idempotent-replayed` response header, plus body equality in the add test. The reorder tests do not compare bodies.
- Tests reuse the same literal keys (`add-key-1`, `reorder-key-1`). Each test authenticates a fresh user, and the file gives no indication that keys are scoped per user.

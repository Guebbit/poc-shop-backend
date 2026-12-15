---
source: src/modules/cart/tests/integration/line-cap.test.ts
source_sha256: 0a2641c9825eed735fb77fadd9744d9c7e6ac686d95bc7e2244fd3f7ed83dec8
context_sha256: b5f5803022b3aa4f330e1bd1e286ba0dfa5e090c8c670abb9c01ef941e218a38
generated_at: 2026-12-14T12:24:41.882736+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/line-cap.test.ts

## Purpose
Integration tests for the cart's line cap, configured by `NODE_CART_MAX_LINES`. `GET /cart` is never paginated, so the line count is bounded at write time. The tests check that a new product is refused once the cart is full and that a line already held is never refused. They also check that merge and reorder report `cart_full` per line instead of failing, and that the cap holds under concurrent adds. The module doc links to `docs/modules/cart.md#configuration`.

## Key elements
- `CAP` (3): the cap used in every case, kept small so cases write few lines.
- `withCap(body)`: runs `body` with `NODE_CART_MAX_LINES` overridden to `CAP`, via `withEnvironmentOverrides`.
- `products(count)`: creates `count` products with `createProduct`.
- `add(bearer, productId)`: `POST /cart/items` with quantity 1.
- `heldIds(bearer)`: reads the product ids from `GET /cart`.
- `reorder(bearer, orderId)`: `POST /cart/reorder`.
- Test groups:
  - **`POST /cart/items at the cap`**
    - A new product gets 409 `CART_LINE_LIMIT_REACHED`, and nothing is written.
    - A line already held can still grow (200).
    - A new product is accepted again after a line is deleted.
    - A burst of 8 concurrent adds leaves exactly `CAP` lines.
  - **`setting a quantity through the service at the cap`**: `cartService.setItemById` for a product not in the full cart is rejected with 409 `CART_LINE_LIMIT_REACHED`.
  - **`merge into a full cart`**
    - A new product gets `reason: 'cart_full'` with `resulting: 0`. It is not added, and `CART_MERGE_REFUSED` is emitted with `userId` and the refused lines.
    - A product already held is summed (`reason: 'summed'`), with no event.
    - When only some lines fit, the rest report `cart_full`, in request order.
  - **`POST /cart/reorder into a full cart`**
    - It returns 409 `CART_LINE_LIMIT_REACHED` when no order line fits.
    - It returns 200 with per-line `cart_full` when some lines fit.

## Relationships
- `tests/support/setup-test-db.ts` (`setupTestDb`) sets up the test database.
- `tests/support/http.ts` provides `api` and `authenticateAs`.
- `tests/support/environment.ts` provides `withEnvironmentOverrides`.
- `tests/support/callers.ts` provides `testCallerContext`, passed as the caller context in the merge cases.
- `tests/support/response.ts` provides `asReject`, used to inspect rejected service results.
- `src/modules/products/tests/factories.ts` provides `createProduct`.
- `src/modules/orders/tests/factories.ts` provides `createOrder` and `toOrderItem`, used to build orders for the reorder cases.
- `src/modules/cart/services/index.ts` provides `cartService`, which is called directly (`addItemById`, `setItemById`, `merge`, `get`).
- `src/modules/cart/events.ts` provides `CART_MERGE_REFUSED`.
- `src/kernel/events.ts` provides `onDomainEvent` and `resetDomainEvents`, used to observe and reset the merge-refusal event.

## Notes
- The `merge` describe block resets domain events and the `announced` mock in `beforeEach`, then subscribes to `CART_MERGE_REFUSED`.
- Each case wraps its body in `withCap` and returns the promise.
- Responses are read untyped, with `items` and `lines` cast inline.

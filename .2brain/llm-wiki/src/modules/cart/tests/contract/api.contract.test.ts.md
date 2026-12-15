---
source: src/modules/cart/tests/contract/api.contract.test.ts
source_sha256: cba070cc120142e23a46a9407792079ba070debb91269e82b421f39f4df5b9bd
context_sha256: f484dd816876e08f434621aaa0d82e689e7f6f9e190bb543b6d060b7158743dd
generated_at: 2026-12-14T12:22:40.496891+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/cart` API. Every route requires authentication and answers the same `CartResponseEnvelope`, so this suite checks that each contract branch (status codes, headers, response shape, error codes) is reached and that the shape doesn't drift across the six endpoints. Behavioural rules belong to the service suites. The cart is built through the API instead of a fixture builder, because `CartResponse` is a computed view and a hand-written fixture would assert a shape the app never produces.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `authenticateWithCart(quantity = 2)`: helper that logs in a user, gives them an address, creates a product, and adds it to the cart via `POST /cart/items`. It throws with the status and body if setup fails, and returns `{ bearer, product }`.
- `mergeOnce(bearer, key, quantity, id)`: helper that sends `POST /cart/merge` with one guest line and sets `Idempotency-Key` when a key is given.
- `heldOf(bearer, id)`: helper that reads the quantity the cart holds of a product through `GET /cart` (0 if absent).
- `describe('GET /cart')`: covers these cases:
  - an empty cart and a cart with items;
  - a line over available stock, where `quantityAvailable`, `canIncrease: false` and `checkoutable: false` are checked;
  - a line at the per-line ceiling, which cannot grow;
  - the total printed as decimal text with its currency (e.g. `'51.00'`, `'EUR'`), with no `expectedTotal` in the summary.
- The same `GET /cart` block also covers the clamping of `POST`/`PATCH /cart/items` to available stock. These return 200 with a `MERCHANDISE_NOT_ENOUGH_STOCK` warning. Lowering a quantity is always allowed, and a write that lands as asked carries no `warnings`.
- `describe('POST /cart/items')`:
  - adding an item returns 200 with the whole cart and no `Location` header;
  - adding again grows an existing line;
  - an add past the per-line ceiling returns 422 `CART_QUANTITY_LIMIT`, tested via `NODE_CART_LINE_MAX_QUANTITY` overrides;
  - a nonexistent product and an inactive (non-public) product both return 404.
- `describe('POST /cart/items — who may shop')`: `it.each` over roles (customer, unverified, manager, warehouse, support, editor, moderator, admin), asserting every signed-in role can add to the basket (200).
- `describe('POST /cart/merge')`: the suite begins at the end of the visible content. The helpers above are for it.

## Relationships
- `tests/support/api.ts` (imported as `@tests/http`): provides `api`, `authenticateAs`, `authenticateAsRole` and `staleBearerFor`.
- `tests/support/contract.ts` (`@tests/contract`): imported for its side effects.
- `tests/support/checkout-as.ts`: provides `checkoutAs` and `shownTotal`.
- `tests/support/callers.ts`: provides `testCallerContext`.
- Fixtures from the `tests/factories` files:
  - `addresses`: `giveAddress`;
  - `products`: `createProduct`;
  - `inventory`: `forceStockLevel`, used to simulate a sale after an add;
  - `orders`: `createOrder` and `toOrderItem`;
  - `users`: `createUser`.
- `src/modules/products/index.ts`: provides `productService`.
- `src/infrastructure/i18n/index.ts`: provides `t`.
- `src/infrastructure/adapters/logger.ts`: provides `auditLogger`.
- `src/kernel/outbox.ts`: provides `settleOutboxNudges`.
- Several of these imports (`checkoutAs`, `shownTotal`, `staleBearerFor`, `testCallerContext`, `createOrder`, `toOrderItem`, `createUser`, `productService`, `t`, `auditLogger`, `settleOutboxNudges`) aren't used in the visible portion. They are presumably used in the rest of the file.

## Notes
- A `GET /cart` test comment says a cart reserves nothing: stock can fall after an add, so a line can exceed what can be bought.
- Writes to a line answer `200` plus the whole cart, never `201` or a `Location` header.
- The default per-line ceiling is 10.
- The "add to cart" semantics are to grow an existing line, not replace it.

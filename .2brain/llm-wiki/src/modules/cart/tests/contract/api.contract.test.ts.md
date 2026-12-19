---
source: src/modules/cart/tests/contract/api.contract.test.ts
source_sha256: fde961ce17d341379adf0aaacd660c6e7d377c8fca0bc50901a57f13838b5216
context_sha256: 3df4a3f682fd7f7c1f8f6bb177eb435f5a32a6d4b271e9fc951ff57f9a85dbd1
generated_at: 2026-12-19T11:24:17.717480+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/cart` HTTP routes. Every route requires authentication and answers the same `CartResponseEnvelope`, so this suite checks that the shape is consistent across endpoints. Carts are built through the API rather than a fixture builder, because `CartResponse` is a computed view and not a serialization of the stored document. Behavioural rules belong to the service suites. These tests only make sure each contract branch is reached.

## Key elements
- **`setupTestDb()` / `beforeEach(seedStartingRates)`**: set up the test database and seed tax rates before each test.
- **`authenticateWithCart(quantity = 2)`**: helper that logs in a `user`, gives them an address, creates a product, and adds it to the cart through `POST /cart/items`. It returns `{ bearer, product }` and throws if setup doesn't return 200.
- **`describe('GET /cart')`**: covers these cases:
  - an empty cart and a cart holding items;
  - a line over what can be bought (`quantityAvailable`, `canIncrease: false`, `checkoutable: false`);
  - the clamping of POST and PATCH to available stock, answered with 200 and a `MERCHANDISE_NOT_ENOUGH_STOCK` warning;
  - the per-line ceiling (default 10) and `canIncrease`;
  - the total printed as decimal text with its currency (`'51.00'`, `'EUR'`), with no `expectedTotal` in the summary.
- **`describe('POST /cart/items')`**: covers these cases:
  - adding an item returns 200 with the whole cart and no `Location` header;
  - adding to an existing line grows it;
  - a `422` with `CART_QUANTITY_LIMIT` when the per-line ceiling (`NODE_CART_LINE_MAX_QUANTITY`) is exceeded, both for an existing line and for a new one;
  - a `404` for a missing product and for an inactive product.
- **`describe('POST /cart/items — who may shop')`**: `it.each` over eight roles (`customer`, `unverified`, `manager`, `warehouse`, `support`, `editor`, `moderator`, `admin`), expecting 200 for each.
- **`mergeOnce(bearer, key, quantity, id)`**: helper that sends `POST /cart/merge` with one guest line, and adds an `Idempotency-Key` header when a key is given.
- **`heldOf(bearer, id)`**: helper that reads the quantity held for a product through `GET /cart`.
- **`describe('POST /cart/merge')`**: starts at the end of the visible portion of the file.

## Relationships
- **`tests/support/api.ts`**, imported as `@tests/http`: supplies `api`, `authenticateAs`, `authenticateAsRole` and `staleBearerFor`.
- **`tests/support/checkout-as.ts`**: supplies `checkoutAs` and `shownTotal`.
- **`tests/support/callers.ts`**: supplies `testCallerContext`.
- **Module factories**:
  - `src/modules/addresses/tests/factories.ts`: `giveAddress`
  - `src/modules/products/tests/factories.ts`: `createProduct`
  - `src/modules/inventory/tests/factories.ts`: `forceStockLevel`
  - `src/modules/orders/tests/factories.ts`: `createOrder` and `toOrderItem`
  - `src/modules/users/tests/factories.ts`: `createUser`
  - `src/modules/tax-rules/tests/factories.ts`: `seedStartingRates`
- **`src/modules/products/index.ts`**: supplies `productService`.
- **`src/infrastructure/i18n`**: supplies `t`.
- **`src/infrastructure/adapters/logger.ts`**: supplies `auditLogger`.
- **`src/kernel/outbox.ts`**: supplies `settleOutboxNudges`.

## Notes
- Several imports are not used in the visible portion (`checkoutAs`, `shownTotal`, `staleBearerFor`, `productService`, `testCallerContext`, `createOrder`, `toOrderItem`, `createUser`, `t`, `auditLogger`, `settleOutboxNudges`). They are presumably for the later describe blocks.
- Writes to a line answer 200 with the whole cart, never 201.
- Per-line limits are overridden in tests with `withEnvironmentOverrides`.
- A cart reserves no stock. The test forces stock down after the add with `forceStockLevel` to simulate a sale.
- A write that lands exactly as requested carries no `warnings` field.

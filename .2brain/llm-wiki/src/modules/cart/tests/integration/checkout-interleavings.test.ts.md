---
source: src/modules/cart/tests/integration/checkout-interleavings.test.ts
source_sha256: ca262cbf2609d179db29737a17320f0b91ba885018c0e9d7d2b173e767591eba
context_sha256: cc3220d9e9d121e279aea00d1e7ba692ce7377d52ea669dfb92be742eb761e1c
generated_at: 2026-12-19T11:25:05.956680+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/checkout-interleavings.test.ts

## Purpose
Integration tests that run checkout (`cartService.orderConfirm`) against a cart that changes mid-checkout. A write is injected at a fixed point, inside the product join and after the cart version was read. The interleaving is therefore the same on every run. This differs from `cart-races.test.ts`, which fires parallel checkouts and relies on the scheduler. It also differs from `stock.test.ts`, which stubs `clearLinesIfUnchanged` to `null`.

## Key elements
- `shopperWithCart()` creates a user with an address, two products (10 on hand each), 3 units of one product in the cart, and the `pickup` shipping method. It returns `{ user, product, other }`.
- `writeDuringJoin(write)` spies once on `productService.findManyByIds`. The real join runs, then `write()` runs, then the products are returned.
- `levelOf(productId)` reads `onHand` and `reserved` directly from the stock-level repository.
- `cartSnapshot(userId)` returns items, `shippingMethodId` and `__v` as plain data.
- `CART_WRITES` is a table of five racing writes: add another product, raise quantity, remove the line, clear the cart, and change the shipping method.
- Test group "a cart write between the version read and the clear":
  - A parameterized test (`it.each` over `CART_WRITES`) expects `success: false`, status 409 and error code `CART_CHANGED`. It also expects no order, no hold, unchanged counters, and a cart equal to its state right after the write.
  - A retry test checks that a second checkout succeeds after the first one lost. It expects one order with 2 items, the right `reserved` counts, and an empty cart afterwards.
  - A no-op test sets the quantity the line already has. That causes no `__v` bump, so checkout still succeeds.
- Test group "a reprice between the catalogue read and the order write": a price drops from 40.00 to 10.00 mid-join. The order keeps the 40.00 price and 0.00 shipping (free above 100 for `standard`), and the payment intent amount is 120.00. The lines, shipping decision and intent all come from the one catalogue reading.

## Relationships
- Uses `cartService` (`cart/services`) for `addItemById`, `setItemById`, `removeItemById`, `remove` and `orderConfirm`. It uses `cartRepository` (`cart/repository`) for `setShippingMethod` and `findByUserId`.
- `productService` (`products`) is spied on at `findManyByIds`. Product factories supply `createProduct`, `readProduct`, `saveProduct` and `countersOf`.
- `paymentService` (from `payments`) is used in the reprice test to call `createIntent` on the placed order.
- The inventory repository and factories supply `stockLevelRepository`. The orders factories supply `countOrders`.
- The users, addresses and tax-rules factories supply `createUser`, `giveAddress` and `seedStartingRates`.
- `@kernel/events` supplies `resetDomainEvents`, called before each test, followed by `registerCheckoutModules`.
- `tests/support/callers` supplies `asCustomer` and `testCallerContext`. `setupTestDb` and `registerCheckoutModules` come from other `@tests/*` modules.

## Notes
- The write is injected via `findManyByIds` because that is the only call between the version read and the clear. The source says that spying an own method of a plain object is safe under the swc mutation harness.
- `jest.restoreAllMocks()` runs in `afterEach`, so the one-shot spy cannot leak between tests.
- The reprice test's comment explains the arithmetic. A mix of new price and old shipping decision would total 30 or 125.

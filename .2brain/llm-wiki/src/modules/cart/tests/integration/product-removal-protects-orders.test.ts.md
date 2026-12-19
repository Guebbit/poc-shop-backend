---
source: src/modules/cart/tests/integration/product-removal-protects-orders.test.ts
generated_at: 2026-12-19T11:26:35.467602+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/product-removal-protects-orders.test.ts

## Purpose
Integration test suite asserting that removing or deactivating a product *after* an order was placed does not disturb that order. A pending order stays `pending`, no email is sent, and card and offline payments still succeed. It also checks that a failed product write does not announce the deletion. It lives under `cart` because checkout is where the protected order is placed, and every module involved is one `cart` depends on, so their real `subscribe()` hooks run.

## Key elements
- **`mockEnqueueEmail`**: the mocked `enqueueEmail` from the mailer adapter (`jest.mock`). Tests assert on which mail was enqueued.
- **`placedMailSent()`**: waits via `eventually` and `settleOutboxNudges` until the placed-order mail (carried by `order.created` through the outbox relay) reaches the mock.
- **`placePendingOrder(product)`**: creates a user and address, adds one unit to the cart, sets the `pickup` shipping method, and runs `cartService.orderConfirm`. It then waits for the placement email and clears the mock. It returns `{ user, orderId }` and throws if checkout is refused.
- **Setup/teardown**: `setupTestDb()`, `seedStartingRates`, and `registerCheckoutModules([paymentsModule])` before each test. `resetDomainEvents()` and `jest.restoreAllMocks()` after each.
- **Test groups**:
  - Hard delete (`removeById(id, true)`): the stock level row is dropped, the order stays pending with no email, and card (`createIntent`) and offline (`recordOfflinePayment`, which moves the order to `paid`) payments still work.
  - Soft delete (`removeById(id, false)`): the order stays pending and payable by card, with no email.
  - Deactivate (`updateById({ active: false })`): the order stays pending and keeps its stock hold, and card and offline payments still work.
  - Soft delete and restore: the level row is untouched; only a hard delete removes it.
  - Failed writes: `productRepository.deleteOne` or `save` is mocked to reject once. The error propagates, the cart line survives, and the product row is unchanged (the soft-delete case checks `deletedAt` is still unset). This shows the event is only emitted after the write succeeds.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: `enqueueEmail` is mocked to observe emails.
- `src/kernel/events.ts`: `resetDomainEvents` clears subscriptions between tests.
- `src/kernel/outbox.ts`: `settleOutboxNudges` flushes outbox-relayed events before assertions.
- `src/modules/cart/services/index.ts`: `cartService` (`setItemById`, `orderConfirm`) drives checkout.
- `src/modules/cart/repository.ts`: `cartRepository` (`setShippingMethod`, `findByUserId`) sets shipping and inspects cart lines.
- `src/modules/products/services/index.ts` and `src/modules/products/index.ts`: `productService` (`removeById`, `updateById`, `restoreById`) performs the removals under test.
- `src/modules/products/repository.ts`: `productRepository` is spied on to inject write failures.
- `src/modules/payments/index.ts`, `src/modules/payments/module.ts` and `src/modules/payments/services/index.ts`: `paymentService` is exercised, and `paymentsModule` is registered for checkout.
- `src/modules/inventory/repository.ts` and `src/modules/inventory/tests/factories.ts`: the stock level repository, read via `stockLevelRepository.findByProductId` to check level-row presence.
- `src/modules/addresses/tests/factories.ts`: `giveAddress`.
- `src/modules/orders/tests/factories.ts`: `readOrder`.

## Notes
- Mocks are cleared after `placePendingOrder` so "no email" assertions only cover post-removal behavior.
- Imports are interleaved with the mock and helper definitions, so the order in the file is meaningful.

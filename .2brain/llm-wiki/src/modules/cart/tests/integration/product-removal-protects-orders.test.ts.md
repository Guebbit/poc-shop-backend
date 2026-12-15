---
source: src/modules/cart/tests/integration/product-removal-protects-orders.test.ts
source_sha256: 726ed16911a6bf927dee19d9de2bc2cad2c97c84a79b6f3249c8095bdead6912
context_sha256: 8d93fb2bff2807082cb6f7234ca97af852801c31ea5bebedf2948d2732f01c0f
generated_at: 2026-12-14T12:25:35.229960+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/product-removal-protects-orders.test.ts

## Purpose
Integration test suite asserting that removing or deactivating a product *after* an order was placed does not disturb that order. A pending order stays `pending`, no email is enqueued, and card and offline payments still succeed. It also checks that `inventory` drops the stock-level row only on a hard delete, and that a failed write never announces the deletion. It runs the real checkout flow and the real module `subscribe()` hooks, since the modules involved are ones `cart` depends on.

## Key elements
- **`mockEnqueueEmail`**: `jest.mock` of `@infrastructure/adapters/mailer`. Tests assert which mail was or wasn't enqueued.
- **`placedMailSent()`**: uses `eventually` plus `settleOutboxNudges()` to wait for the placed-order mail, which rides `order.created` through the outbox relay.
- **`placePendingOrder(product)`**: creates a user and address, adds one unit to the cart, sets `pickup` shipping, and runs `cartService.orderConfirm`. It then waits for the placement email and clears the mock, so later assertions only see post-removal effects. It returns `{ user, orderId }` and throws if checkout is refused.
- **`beforeEach` / `afterEach`**: register checkout modules with `paymentsModule` and clear the mock. They call `resetDomainEvents()` and `jest.restoreAllMocks()` afterwards. `setupTestDb()` provides the database.
- **Describe blocks**:
  - *Hard delete* (`removeById(id, true)`): the order stays pending, no email is sent, and the stock-level row is deleted. `createIntent` and `recordOfflinePayment` (bank transfer, as admin) both succeed, and the offline payment moves the order to `paid`.
  - *Soft delete* (`removeById(id, false)`): the order stays pending and is payable by card, with no email.
  - *Deactivate* (`updateById` with `{ active: false }`): the order stays pending and its stock hold remains. Card and offline payments still work.
  - *Soft delete or restore*: the stock-level row survives both.
  - *Failed writes*: `productRepository.deleteOne` or `save` is mocked to reject once. `removeById` throws, the cart line remains, and the product is unchanged. This shows the event is emitted only after the write succeeds.

## Relationships
- `products` (`productService`, `productRepository`, product factories): the actions under test (`removeById`, `updateById`, `restoreById`), plus the repository methods spied on to simulate failures.
- `cart` (`cartService`, `cartRepository`): used to build the order through checkout. The cart is also inspected in the failed-write cases.
- `inventory` (`stockLevelRepository`, factories): checks whether the level row exists after each operation.
- `payments` (`paymentService`, `paymentsModule`): the module is registered for checkout, and the service is called for card and offline payment attempts.
- `orders` (`readOrder` factory): reads order status.
- `@kernel/outbox` and `@kernel/events`: `settleOutboxNudges` flushes outbox-driven events, and `resetDomainEvents` clears listeners between tests.
- `@infrastructure/adapters/mailer`: mocked to observe email enqueueing.
- `addresses` factories supply the shipping address.

## Notes
- The `jest.mock` of the mailer is declared between import statements, so it sits mid-import block.
- Most cases call `settleOutboxNudges()` after removal so that asynchronous event handlers run before the assertions. The deactivation tests do not.
- The hard-delete tests read the product before deleting it. The failed-write tests rely on the event being emitted only after `deleteOne` or `save` succeeds.

---
source: tests/integration/refund-retry-webhooks.test.ts
generated_at: 2026-12-19T12:37:38.080753+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/refund-retry-webhooks.test.ts

## Purpose
Cross-module integration test for the refund path triggered by an order cancel. It checks that the cancel writes an `order.canceled` outbox row, that `payments` opens a refund record when the relay delivers that row, and that a redelivery neither refunds twice nor re-sends a webhook (`webhooks` dedupes on the event id). It also checks that a provider failure leaves the refund open for the refund sweep. It sits here because orders, payments and webhooks' real `subscribe()` hooks are all involved, so it fits no single module's own `tests/`.

## Key elements
- `paidOrder()`: fixture that creates a user and a $20.00 product, then creates an order as admin and pays it by card with `payByCard`. It calls `settleOutboxNudges()` so earlier outbox rows are published before the test cancels.
- `canceledRows(orderId)`: queries `outboxEventModel` for `order.canceled` rows for that aggregate.
- `canceledDeliveries()`: lists `webhookDeliveryRepository` entries for `order.canceled` in the test tenant.
- `subscribeToEverything()`: creates a webhook subscription with `eventTypes: ['*']`, so a duplicate delivery would show up.
- Setup: `setupTestDb()`, `seedStartingRates` before each test, and `registerCheckoutModules([paymentsModule, webhooksModule])`. `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- Tests:
  1. A cancel writes exactly one outbox row. After the relay settles, the payment has one `succeeded` refund of `20.00` and the row is `published`.
  2. After the row is reset to `pending` and `relayOutbox()` runs again, `fakePaymentProvider.refund` has been called once, there is one refund, and there is one webhook delivery.
  3. With `NODE_PAYMENT_REFUND_RETRY_MINUTES=0`, a rejected provider refund leaves the refund `failed`. The row is still `published` with `attempts: 0`. `paymentService.retryOpenRefunds()` returns 1 and the refund becomes `succeeded`. There is still one webhook delivery.

## Relationships
- `src/modules/orders/index.ts` (`orderService`): `create` and `cancelOnRequestById` produce the cancel and its outbox row.
- `src/kernel/outbox.ts`: provides `outboxEventModel`, `relayOutbox` and `settleOutboxNudges`. The tests read and mutate rows directly and drive the relay.
- `src/kernel/events.ts`: `resetDomainEvents` clears event state between tests.
- `src/modules/payments/module.ts`: registered with the checkout modules so payments consumes the event.
- `src/modules/payments/services/index.ts`: `paymentService.retryOpenRefunds` runs the refund sweep in the third test.
- `src/modules/payments/repository.ts`: `paymentRepository.findByOrderId` is used to inspect the payment's refunds.
- `src/modules/payments/tests/factories.ts`: supplies `payByCard`.
- `scenarios/support/doubles/payments/fake.ts`: `fakePaymentProvider.refund` is spied on, and made to reject once in the third test.
- `src/modules/webhooks/module.ts`: registered with the checkout modules so webhooks subscribes to events.
- `src/modules/webhooks/services/subscriptions.ts`: `create` is used to subscribe to everything.
- `src/modules/webhooks/repository.ts`: `webhookDeliveryRepository` is used to count deliveries.
- `src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts` and `src/modules/tax-rules/tests/factories.ts`: seed the user, the product and the tax rates.

## Notes
- The redelivery test simulates a crash after the consumers ran but before the row was marked published. It does this by resetting the row to `pending` with `nextAttemptAt` set to epoch.
- A provider refusal does not make the event retry. The refund record counts as the promise, so the row is published with `attempts: 0` and the sweep (`retryOpenRefunds`) finishes the refund.
- The suite relies on `settleOutboxNudges()` to flush outbox delivery, which happens after the response.

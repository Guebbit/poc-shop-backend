---
source: tests/integration/refund-retry-webhooks.test.ts
source_sha256: 05489e058070971fb791c6283f9e3b32a18789421138319e523a108daed07ac0
context_sha256: 4be52f13159bb1a78c24ba72925f8729fc5a9a41f3a652b520ac1a1d9b6e4624
generated_at: 2026-12-14T15:47:29.445889+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/refund-retry-webhooks.test.ts

## Purpose
Cross-module integration test for the cancel-to-refund flow. It checks that a cancel's refund is driven only by the `order.canceled` outbox row. That row is written with the cancel, `payments` opens its refund record when the relay delivers it, and a redelivery neither refunds twice nor re-sends a webhook. It also checks that a refused refund stays open for the refund sweep. It lives here rather than in a module's `tests/` because it exercises orders, payments and webhooks' real `subscribe()` hooks together.

## Key elements
- `paidOrder()`: fixture that creates a user and a `20.00` product, creates an order via `orderService.create`, pays it with `payByCard`, then calls `settleOutboxNudges()` so the settlement's outbox rows are published before the cancel.
- `canceledRows(orderId)`: queries `outboxEventModel` for `order.canceled` rows for that aggregate.
- `canceledDeliveries()`: lists webhook deliveries of type `order.canceled` for `TEST_TENANT_ID` via `webhookDeliveryRepository.findAll`.
- `subscribeToEverything()`: creates a webhook subscription (`eventTypes: ['*']`) as admin, so any duplicate delivery would be visible.
- `beforeEach`: registers `paymentsModule` and `webhooksModule` through `registerCheckoutModules`.
- `afterEach`: calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- Test 1: a cancel writes exactly one outbox row. After the relay settles, the payment has one refund (`amount: '20.00'`, `status: 'succeeded'`) and the row is `published`.
- Test 2: the row is reset to `pending` to simulate a crash before it was marked published, then `relayOutbox()` runs again. The provider's `refund` is called once, there is still one refund, and there is still one webhook delivery.
- Test 3: with `NODE_PAYMENT_REFUND_RETRY_MINUTES: '0'`, the first provider refund is rejected once. The refund is `failed`, but the outbox row is `published` with `attempts: 0`. The refund sweep (`retryOpenRefunds()`) returns `1`, the refund becomes `succeeded`, and there is still one webhook delivery.

## Relationships
- `tests/support/callers.ts`: supplies `callerAs`, `asCustomer`, `callerContextAs` and `TEST_TENANT_ID`.
- `src/kernel/outbox.ts`: provides `outboxEventModel`, `relayOutbox` and `settleOutboxNudges`. The tests inspect and manipulate rows and drive delivery with them.
- `src/kernel/events.ts`: `resetDomainEvents` clears subscriptions between tests.
- `src/modules/orders/index.ts`: exports `orderService`, used to create the order and to cancel it (`create`, `cancelOnRequestById`).
- `src/modules/orders/services/index.ts`: the orders services layer behind `orderService`.
- `src/modules/payments/module.ts`: `paymentsModule` is registered for the test.
- `src/modules/payments/repository.ts`: `paymentRepository` reads the payment and its refunds by order id.
- `src/modules/payments/services/index.ts`: `paymentService` runs the refund sweep (`retryOpenRefunds`).
- `src/modules/payments/tests/factories.ts`: supplies `payByCard`.
- `scenarios/support/doubles/payments/fake.ts`: `fakePaymentProvider` is spied on for `refund`, or made to reject once.
- `src/modules/webhooks/module.ts`: `webhooksModule` is registered for the test.
- `src/modules/webhooks/services/subscriptions.ts`: its `create` makes the wildcard subscription.
- `src/modules/webhooks/repository.ts`: `webhookDeliveryRepository` is used to count deliveries.
- `src/modules/users/tests/factories.ts` and `src/modules/products/tests/factories.ts`: supply `createUser` and `createProduct`.

## Notes
- Delivery happens after the response, so tests call `settleOutboxNudges()` to let the relay run before asserting.
- A refused provider refund does not retry the outbox event. The failed refund record is the pending work, and `retryOpenRefunds` picks it up.
- Webhook de-duplication relies on the event id, as the module header states.

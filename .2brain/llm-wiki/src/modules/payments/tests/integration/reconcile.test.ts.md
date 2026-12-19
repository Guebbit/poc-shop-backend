---
source: src/modules/payments/tests/integration/reconcile.test.ts
source_sha256: 866f573156a324c479c2b7883e54902f6bdb017d9b77d0064d7902a4dc50a024
context_sha256: 3c1a49d0afe27f2de73b0a847231b2fd83b106bf097c709e59e4bf868fe62b4d
generated_at: 2026-12-19T12:01:00.383700+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/reconcile.test.ts

## Purpose
Integration tests for the payment reconciliation path. They check that money isn't stranded when the provider never delivers a webhook. This covers the `reconcileStalePayments` sweep, the order-cancel path when the provider's intent already succeeded, and the `payments_stuck_in_flight` metrics gauge. A "lost webhook" is simulated by confirming at the fake provider without notifying the application.

## Key elements
- `chargedAtProvider()`: creates a user, product (25.00, onHand 10) and order, then creates a payment intent. It confirms the intent at the fake provider with `pm_card_visa` and sends no webhook. Returns `{ user, orderId }`.
- `unconfirmedIntent()`: creates an order and an intent that was never attempted. Returns `{ user, orderId, paymentId }`.
- `paymentStatusOf` / `orderStatusOf`: helpers that return the payment or order status, or `undefined` if missing.
- `stuckInFlight()`: reads the `payments_stuck_in_flight` value from `metricsRegistry.getMetricsAsJSON()`. The gauge computes its value on `get`.
- `ageThePayment(orderId, provider?)`: backdates `updatedAt` by 2 hours with a raw `paymentModel.collection.updateOne`, which bypasses mongoose. It can also overwrite `provider`.
- Test groups:
  - `reconcileStalePayments`:
    - Settles a charged-but-unseen payment (payment `succeeded`, order `paid`).
    - Requests at most 200 payments per run, checked via a spy on `paymentRepository.findStaleInFlight`.
    - Ignores payments younger than the grace window.
    - Is idempotent once settled.
  - `reconcileStalePayments` on payments nobody attempted or that stopped:
    - An unconfirmed intent is left alone, and its reservation `expiresAt` is unchanged.
    - A `declined` payment stays declined even if the provider's `retrieve` is mocked to return `open`.
    - A `requires_action` payment settles once the provider has succeeded.
  - Cancelling an order whose intent already succeeded at the provider: the payment ends `succeeded` and the order `canceled`.
  - `payments_stuck_in_flight`: reads 1 for a payment unsettled for over an hour. It reads 0 for a fresh payment, for a `manual` provider, and for an uninstalled provider (`not-installed`).

## Relationships
- `@modules/payments/services` (`paymentService`): `createIntent`, `confirmPayment` and `reconcileStalePayments` are the code under test.
- `@modules/payments/repository` (`paymentRepository`): reads payment state and is spied on (`findStaleInFlight`).
- `@modules/payments/model` (`paymentModel`): used for the direct backdating write.
- `@modules/payments/module`: registered with `registerCheckoutModules([paymentsModule])` before each test.
- `@scenarios/support/doubles/payments/fake` (`fakePaymentProvider`): `confirm` simulates the charge, and `retrieve` is mocked in one test.
- `@modules/orders` (`orderService`): `getById` and `cancelOnRequestById`. The order factories (`createOrder`, `toOrderItem`) come from the orders test factories.
- User and product test factories: `createUser` and `createProduct`.
- Inventory: the `reservationRepository` import comes from `@modules/inventory/tests/factories`. It is used to check reservation expiry.
- `@kernel/events` (`resetDomainEvents`): called after each test.
- `@kernel/outbox` (`settleOutboxNudges`): awaited in the cancel test before asserting, so the outbox is flushed first.
- `@infrastructure/observability/metrics-registry`: source of the `payments_stuck_in_flight` gauge.

## Notes
- Tests that need a stale payment use `withEnvironmentOverrides({ NODE_PAYMENT_RECONCILE_MINUTES: '0' }, ...)` to remove the grace window. The "younger than grace window" test runs without the override.
- In the cancel test, the file's comment says `order.canceled` reaches its listener through the outbox, so `settleOutboxNudges()` must be awaited before asserting.
- `setupTestDb()` handles database setup. The `jest.spyOn` mocks are restored manually with `mockRestore()`.

---
source: src/modules/payments/tests/integration/refund-reversal.test.ts
source_sha256: 5603ef111a68e79df9467ed9a7b4dd71a7a1c37d438cd319a0d7b89b26dee7b8
context_sha256: df882b42d71c9bda6878082c2b38858d28328963cb4387df27a340284b67d13c
generated_at: 2026-12-19T12:01:44.979153+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/refund-reversal.test.ts

## Purpose
Integration test (real Mongo, fake payment provider) for refunds the provider reports as failed. It covers two cases. A refund that settled and later bounced re-opens as owed, once. A refund still open when the failure arrives is failed for good. In both cases the refund is never sent again. Redeliveries, and a success report arriving after the failure, change nothing.

## Key elements
- `settledRefund(amount = '30.00')`: helper. It creates a user, a 50.00 product, and an order of 2 items. It pays by card, refunds `amount` as admin, and settles the outbox nudges. It returns `orderId`, `payment`, `refundId`, `refundRef` and `providerRef`.
- `deliverRefund(providerRef, refundRef)`: delivers the provider webhook for one refund via `deliver`.
- `stampOf(orderId)`: reads the order's `paymentStatus` through `orderService`.
- `events(name)`: counts outbox rows for an event name.
- `describe('a settled refund the provider takes back')`:
  - A late failure (`setFakeLateRefundFailure`) sets the refund to `failed` with its `failureReason`. It sets `reversedAt` and `reversedAfterSettling: true` and clears `settledAt`. The order stamp is cleared, so the order reads paid again. It emits exactly one `PAYMENT_REFUND_REVERSED`. The payment view shows `refund_pending`, and `allAttention()` lists a `reversed_refund` item.
  - The stamp stays `partially_refunded` while another refund still stands.
  - A redelivery, or a success report after the failure, leaves the status `failed`. `PAYMENT_REFUND_REVERSED` and `PAYMENT_REFUNDED` each stay at 1.
  - With `NODE_PAYMENT_REFUND_RETRY_MINUTES=0`, `paymentService.retryOpenRefunds()` calls neither `refund` nor `retrieveRefund` on the provider.
  - `settleRefundByHand` is offered in the actions, and `cancelRefund` is empty. A hand settle gives `succeeded` with `settledByHand: true`, keeps `reversedAt`, and announces `PAYMENT_REFUNDED` a second time (total 2). A later redelivery is a no-op.
- `describe('a webhook that beats refund()')`: `fakePaymentProvider.refund` is wrapped so the failure webhook is delivered before refund() returns. The open record becomes `failed` with reason `declined`. There is no `PAYMENT_REFUNDED` and no `PAYMENT_REFUND_REVERSED`. There is one `PAYMENT_REFUND_FAILED`. `reversedAfterSettling` is undefined and the attention item is `refused_refund`. A redelivered failure adds no new event or attention item.

## Relationships
- Fake provider (`scenarios/support/doubles/payments/fake`): supplies `fakePaymentProvider`, `refundRefOfRecord`, `setFakeLateRefundFailure` and `setFakeRefundOutcome`. The test spies on its `refund` and `retrieveRefund` methods.
- `payments/services` (`paymentService`): `getForOrder`, `settleRefundByHand` and `retryOpenRefunds`.
- `payments/repository`: `findByOrderId` reads the persisted refund state.
- `payments/events`: the `PAYMENT_REFUNDED`, `PAYMENT_REFUND_FAILED` and `PAYMENT_REFUND_REVERSED` names that are counted.
- `payments/module`: registered through `registerCheckoutModules([paymentsModule])`.
- `payments/tests/deliver` and `payments/tests/factories`: webhook delivery, and `payByCard`, `refundOrderPayment` and `allAttention`.
- `kernel/outbox`: `outboxEventModel` and `settleOutboxNudges`. `kernel/events`: `resetDomainEvents`.
- Orders, users and products: their test factories build the fixtures. `orderService` (from `@modules/orders`) reads the stamp.
- `tests/support/callers` supplies `asAdmin` and `callerContextAs`.

## Notes
- `setupTestDb()` is called at top level. `afterEach` resets domain events and restores jest mocks.
- Event assertions are made only after `settleOutboxNudges()`.
- A reversal (settled, then bounced) is distinguished from a refusal (never settled) by `reversedAfterSettling` and the event emitted. Both set `reversedAt`.

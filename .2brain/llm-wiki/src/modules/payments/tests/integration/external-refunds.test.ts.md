---
source: src/modules/payments/tests/integration/external-refunds.test.ts
source_sha256: e5d63afd1400f1dea54298dabf8eed5d6731221eb7fc27f296a6a27686c4c6dd
context_sha256: 808c77a82272b1ee7aeacaec7ba0bfd01e2ccfb34367665cf5c8d3c8e97e773b
generated_at: 2026-12-19T12:00:43.121523+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/external-refunds.test.ts

## Purpose
Integration test suite (real Mongo, fake payment provider) for refunds made in the provider's own dashboard. It checks that such refunds are found via a refund event, imported once as settled `external` refunds with the usual follow-ups (order stamp, event, buyer mail), and matched rather than imported when they are ours. It also checks that when a dashboard refund leaves one of our open refunds no room, the dashboard refund is still recorded while ours is held unsent.

## Key elements
- `mockEnqueueEmail`: a jest mock of `enqueueEmail` from the mailer adapter, used to assert which mail was enqueued (e.g. `payments.refund-issued`).
- `setupTestDb()` plus `beforeEach`/`afterEach`: reset the mail mock, register checkout modules with `paymentsModule`, then call `resetDomainEvents` and `jest.restoreAllMocks`.
- `paidOrder()`: builds a user, a product (50.00 × 2), an order, an inventory reservation and a card payment. Returns `{ orderId, providerRef }` for a 100.00 payment.
- Read helpers: `paymentOf`, `refundsOf`, `refundedOf`, `stampOf` (order's `paymentStatus`), `refundedEvents` (count of `payment.refunded` outbox rows) and `unrecordedEvents` (payloads of `payment.refund_unrecorded` rows).
- `deliverRefund(providerRef, refundRef)`: delivers a provider refund event through `deliver`.
- `overtaken()`: a scenario helper. Our 50.00 refund is refused with a transient `provider_unavailable`, then an 80.00 dashboard refund is added and delivered.
- Main `describe('a refund made in the dashboard')` cases visible here:
  - Imports once and idempotently. The record has `reason: 'external'`, `idempotencyKey: import:<refundRef>` and the provider's `createdAt` as `settledAt`. The order is stamped `partially_refunded`, one `payment.refunded` event is written, and the buyer mail is sent.
  - Imports two partial refunds when only one is delivered, and the payment view shows a `partially_refunded` display status.
  - Skips `pending` refunds until they succeed, and skips `failed` ones silently.
  - Does not convert a foreign currency. It records nothing and emits `payment.refund_unrecorded` with reason `other_currency`.
  - Retries `importRefund` when it loses a race: four calls in total, then `lost_race` is announced to staff. No announcement if a later attempt wins.
  - `syncRefunds` imports a recordable refund once, but re-announces an unrecordable one on every run.
  - Records a refund larger than the amount paid (130.00), and the order is stamped `refunded`.
  - The last visible case, about staff being told when the total goes past what was paid, is cut off.

## Relationships
- `scenarios/support/doubles/payments/fake.ts`: supplies the fake provider's dashboard levers (`addFakeExternalRefund`, `setFakeRefundFailure`, `setFakeRefundTimeout`, `setFakeRefundOutcome`, `refundRefOfRecord`, `fakePaymentProvider`).
- `src/infrastructure/adapters/mailer.ts`: its `enqueueEmail` is replaced by a mock.
- `src/kernel/events.ts`: `resetDomainEvents` is called between tests.
- `src/kernel/outbox.ts`: `outboxEventModel` is queried for events, and `settleOutboxNudges` flushes pending follow-ups.
- `src/modules/inventory/index.ts` and `src/modules/inventory/services/index.ts`: the inventory service is used to reserve stock when setting up the paid order.
- `src/modules/orders/index.ts` and `src/modules/orders/services/index.ts`: the order service is used to read the order's stamped payment status.
- `src/modules/orders/tests/factories.ts`: provides `createOrder` and `toOrderItem`.
- `src/modules/payments/events.ts`: provides the `PAYMENT_REFUNDED` and `PAYMENT_REFUND_UNRECORDED` names.
- `src/modules/payments/module.ts`: registered through `registerCheckoutModules`.
- `src/modules/payments/repository.ts`: `paymentRepository` is used for reads, and `importRefund` is spied on to simulate lost races.
- `src/modules/payments/services/index.ts`: the payment service's `getForOrder` and `syncRefunds` are exercised.
- `src/modules/payments/tests/deliver.ts`: delivers the refund event.
- `src/modules/payments/tests/factories.ts`: `payByCard`, `refundOrderPayment` and `allAttention`.

## Notes
- Follow-ups are asynchronous, so the tests call `settleOutboxNudges()` and poll with `eventually` before asserting on events and mail.
- Some imports are not used in the visible part of the file (`fakePaymentProvider`, `refundRefOfRecord`, `setFakeRefundTimeout`, `withEnvironmentOverrides`, `allAttention`, `refundedOf`). They are presumably used in the cut-off remainder.
- `setFakeRefundOutcome` is imported dynamically inside the pending-refund test rather than at the top.

---
source: src/modules/payments/tests/integration/disputes.test.ts
source_sha256: 330eef0e4a909e3810f1494ae4d4b22e0e04bfe09131e137dad5418f9cafcdea
context_sha256: 26387b67f4fb3ac45f7eacfb9fb344da05abe1a813d761d75bca2289cbbabc4f
generated_at: 2026-12-19T12:00:21.960277+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/disputes.test.ts

## Purpose
Integration test suite for how the payments module handles card-payment disputes (chargebacks and inquiries) reported by the provider. It runs against real Mongo and the fake provider's dispute lever, and goes through the services' public API. It checks that a dispute is stored, announced, put on the order's staff timeline and shown to staff. It also checks that an open chargeback closes the refund door, that a lost one reduces the refundable amount, and that none of this counts as a refund (no `payment.refunded`, no credit note, no order status change).

## Key elements
- `paidOrder()`: creates a user with a unique email, a product at 50.00, a 2-unit order (100.00) and a card payment. It settles outbox nudges and returns `{ orderId, providerRef }`.
- `report(over)`: builds a `ProviderDisputeState` for `dp_1` (chargeback, `needs_response`, 100.00 EUR, funds withdrawn, evidence due in 7 days, `observedAt` at the start). Fields can be overridden per test.
- `deliverReport(providerRef, over)`: wraps `setFakeDispute` and `deliver`, the same path the webhook route uses to hand a delivery to the service.
- `when(minutes)` / `at(minutes)`: offsets from the fixed `START` (2026-10-01T10:00Z) as a `Date` or an ISO string. They give the provider's own clock for a report.
- `staffView(orderId)`: reads the payment for an order as an admin, through the payment service.
- `events(name)`: counts outbox rows for an event name.
- `refund(orderId, amount?)`: runs `refundOrderPayment` as an admin operator.
- `describe('a dispute is reported')` covers these cases:
  - Storing the dispute, announcing it once, adding the timeline row, and leaving the order untouched.
  - Disputes are visible to staff but not to the payer.
  - A report older than the stored one is ignored, and repeats announce nothing.
  - A newer report emits `PAYMENT_DISPUTE_UPDATED` and closes the timeline once.
  - A closed dispute can flip: a late win gives the refund room back, and a reopened dispute clears `closedAt`.
  - Reports for an unknown intent or a different provider are dropped.
  - A dispute in a different currency is stored and announced, and a lost chargeback in another currency does not reduce the refundable amount.
- `describe('the refund door while a dispute stands')` covers these cases:
  - An open chargeback gives 409 `PAYMENT_DISPUTED` and sets `actions.refund` to false.
  - An inquiry still allows refunds.
  - A lost chargeback reduces what is left to refund, so asking for more than the rest is rejected with a 422. The visible part of the file ends partway into this case.

## Relationships
- `scenarios/support/doubles/payments/fake.ts`: supplies `fakePaymentProvider` and `setFakeDispute`, which creates the provider-side dispute delivery.
- `src/modules/payments/tests/deliver.ts`: `deliver` pushes a delivery through the webhook path. An optional second argument names the provider endpoint.
- `src/modules/payments/providers/registry.ts`: `registerPaymentProvider` registers a second, differently named provider for the wrong-provider test.
- `src/modules/payments/providers/index.ts`: supplies the `ProviderDisputeState` type.
- `src/modules/payments/services/index.ts`: the payment service exported here is the main entry point under test, used to read the payment for staff and for the payer.
- `src/modules/payments/services/refunds.ts`: not imported by name. Refunds go through `refundOrderPayment` from `payments/tests/factories`, which presumably calls into it.
- `src/modules/payments/repository.ts`: the payment repository is used to look up the payment's `providerRef`, `userId` and `refunds`.
- `src/modules/payments/events.ts`: supplies `PAYMENT_DISPUTE_OPENED`, `PAYMENT_DISPUTE_UPDATED`, `PAYMENT_REFUNDED` and `PAYMENT_REFUND_OWED_AFTER_DISPUTE`.
- `src/modules/payments/model.ts`: `paymentModel` is imported.
- `src/modules/payments/module.ts`: `paymentsModule` is registered through `registerCheckoutModules` in `beforeEach`.
- `src/kernel/outbox.ts`: `outboxEventModel` is used for event counts, and `settleOutboxNudges` flushes pending events.
- `src/kernel/events.ts`: `resetDomainEvents` runs in `afterEach`.
- `src/modules/orders/index.ts` and `src/modules/orders/services/index.ts`: the order service is used to check that the order's `status` and `paymentStatus` are unchanged.
- `src/modules/orders/tests/factories.ts`: `createOrder`, `toOrderItem` and `timelineOf` build orders and read the `dispute_` timeline rows.

## Notes
- Report ordering uses the provider's `observedAt`, not delivery order. Stale reports are ignored.
- `displayStatus` stays `'succeeded'` during a dispute. The test comment says this is kept separate from the display label, as Shopify keeps `displayFinancialStatus` separate.
- Dispute data (`disputes`) is exposed to staff only. The payer's view has `disputes` undefined and `refunds` as `[]`.
- Each test makes a buyer with a unique email through the module-level `buyers` counter.
- `PAYMENT_REFUND_OWED_AFTER_DISPUTE`, `paymentModel` and `withEnvironmentOverrides` are imported but not used in the visible part of the file.

---
source: src/modules/payments/tests/integration/disputes.test.ts
source_sha256: 83350b9e41838a7a65f9aa8e4828456b96c32e746ba5f17d8310b6cc42890388
context_sha256: 26387b67f4fb3ac45f7eacfb9fb344da05abe1a813d761d75bca2289cbbabc4f
generated_at: 2026-12-15T06:28:20.707392+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/disputes.test.ts

## Purpose
Integration test suite for card-payment disputes (chargebacks and inquiries). It runs against real Mongo and the fake provider's dispute lever, going through the payment services' public door. It checks that a provider's dispute report is stored on the payment, ordered by its own `observedAt`, announced, put on the order's staff timeline and surfaced to staff. It also checks that an open chargeback blocks refunds, a lost one reduces what can be refunded, and that a dispute is never treated as a refund (no `payment.refunded`, no credit note, no order change).

## Key elements
- `setupTestDb()` and the `beforeEach`/`afterEach` hooks: register the checkout modules plus `paymentsModule`, then reset domain events and restore mocks after each test.
- `START`, `when(minutes)`, `at(minutes)`: a fixed base instant (2026-10-01T10:00Z) and helpers that produce the provider's clock as a `Date` or ISO string.
- `paidOrder()`: creates a unique-address buyer, a 50.00 product (qty 2, so 100.00 total) and an order paid by card. It settles the outbox nudges and returns `{ orderId, providerRef }`.
- `report(over)`: builds a `ProviderDisputeState` for `dp_1`, defaulting to a chargeback in `needs_response` for 100.00 EUR with funds withdrawn. Fields can be overridden per report.
- `deliverReport(providerRef, over)`: calls `deliver(setFakeDispute(...))`, which mimics the webhook route handing a report to the service.
- `staffView(orderId)`: reads the payment for an order as an admin.
- `events(name)`: counts outbox rows for an event name.
- `refund(orderId, amount?)`: calls `refundOrderPayment` as an admin operator.
- `describe('a dispute is reported')` covers:
  - A report is stored, announced once (`PAYMENT_DISPUTE_OPENED`), added to the timeline as `dispute_opened`, and leaves order status and `paymentStatus` unchanged. `displayStatus` stays `succeeded` and `PAYMENT_REFUNDED` is never emitted.
  - Disputes are visible to staff only. The payer sees `disputes` undefined and `refunds` empty.
  - A report older than the stored one is ignored, and a repeat announces nothing.
  - A newer report is applied as `PAYMENT_DISPUTE_UPDATED`, and the timeline gets `dispute_closed` only once.
  - A closed dispute can flip. A late `won` re-enables the refund action, and a reopened one clears `closedAt` and disables refunds again.
  - A report for an unknown intent, or one arriving at another provider's endpoint, is dropped.
  - A report in a different currency than the payment is stored and announced. A lost chargeback in another currency does not reduce the refundable amount.
- `describe('the refund door while a dispute stands')` covers:
  - An open chargeback gives a 409 `PAYMENT_DISPUTED` and sets `actions.refund` to false.
  - Refunds stay allowed during an `inquiry`.
  - A lost chargeback reduces what is left to refund, so asking for more than the rest is a 422. The visible portion ends at that test, and the file continues beyond it.

## Relationships
- `@scenarios/support/doubles/payments/fake` supplies `fakePaymentProvider` and `setFakeDispute`, which stage the provider-side dispute state. The "another provider" test re-registers `fakePaymentProvider` under another name.
- `@modules/payments/tests/deliver` provides `deliver`, which feeds a report in as the webhook route would.
- `@modules/payments/providers` and `providers/registry` provide the `ProviderDisputeState` type and `registerPaymentProvider`.
- `@modules/payments/services` is the public door the tests read payments through (for both the staff and payer views). `services/refunds` is reached through `refundOrderPayment` from `@modules/payments/tests/factories`.
- `@modules/payments/repository` is used to read stored payments, `providerRef`, `userId` and `refunds`.
- `@modules/payments/events` provides the event-name constants asserted against the outbox. `@kernel/outbox` provides `outboxEventModel` and `settleOutboxNudges`, and `@kernel/events` provides `resetDomainEvents`.
- `@modules/orders` and `@modules/orders/tests/factories` (`createOrder`, `toOrderItem`, `timelineOf`) set up orders, read the order's status and `paymentStatus`, and read the staff timeline.
- `@modules/payments/module` is registered via `registerCheckoutModules`. `@modules/payments/model` (`paymentModel`) is imported but not used in the visible portion.

## Notes
- Each test builds its own buyer with a unique email, using the module-level `buyers` counter.
- Event counts are only asserted after `settleOutboxNudges()`.
- Report ordering uses the provider's `observedAt`, not arrival order.
- `closedAt` follows the `observedAt` of the latest report that closes the dispute, not the first one. A second `lost` report at minute 61 sets `closedAt` to minute 61 and produces a second `PAYMENT_DISPUTE_UPDATED`. The timeline still gets only one `dispute_closed` row.

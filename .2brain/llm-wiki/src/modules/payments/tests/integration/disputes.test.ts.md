---
source: src/modules/payments/tests/integration/disputes.test.ts
generated_at: 2026-12-14T13:45:02.032616+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/disputes.test.ts

## Purpose
Integration tests (real Mongo, the fake provider's dispute lever, driven through the payment services' public API) for how a card-payment dispute from the buyer's bank is handled. A dispute report is stored on the payment, ordered by the provider's own `observedAt`, announced as an event, put on the order's staff timeline and shown to staff. An open chargeback blocks refunds, and a lost one reduces the refundable amount. None of this counts as a refund: there is no `payment.refunded` event, no credit note and no order change.

## Key elements
- `setupTestDb()` and a `beforeEach` that calls `registerCheckoutModules([paymentsModule])`. `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- `START`, `when(minutes)`, `at(minutes)`: a fixed base instant (2026-10-01T10:00Z) and helpers that return a `Date` or an ISO string offset in minutes. They stand in for the provider's clock.
- `paidOrder()`: creates a user with a unique email (via the `buyers` counter), a product at 50.00 and an order of 2 units (100.00). It pays by card, settles the outbox nudges, and returns `{ orderId, providerRef }`.
- `report(over)`: builds a `ProviderDisputeState` for `dp_1`. The defaults are a chargeback, `needs_response`, `fraudulent`, 100.00 EUR, funds withdrawn, evidence due in 7 days and `observedAt` at 0. Any field can be overridden.
- `deliverReport(providerRef, over)`: calls `deliver(setFakeDispute(providerRef, report(over)))`, which mimics the webhook route handing a report to the service.
- `staffView(orderId)`: `paymentService.getForOrder` as admin.
- `events(name)`: counts outbox rows for an event name.
- `refund(orderId, amount?)`: `refundOrderPayment` as admin.
- `describe('a dispute is reported')` covers these cases:
  - A report is stored, announced once (`PAYMENT_DISPUTE_OPENED`), added to the timeline as `dispute_opened`, and leaves the order's status and `paymentStatus` unchanged. The `displayStatus` stays `succeeded`.
  - Disputes are visible to staff but not to the payer (`disputes` is `undefined` for the customer).
  - A report older than the stored one is ignored, and a repeat announces nothing.
  - A newer report is applied as `PAYMENT_DISPUTE_UPDATED`. Timeline `dispute_closed` is written once, and `closedAt` is set.
  - A closed dispute can flip. A late `won` gives refunds back (`actions.refund` becomes true), and a reopened dispute clears `closedAt`.
  - Reports for an unknown intent or for another provider's endpoint are dropped.
  - A report in a different currency than the payment is stored and announced, and a lost chargeback in another currency doesn't reduce the refundable amount.
- `describe('the refund door while a dispute stands')` covers these cases:
  - An open chargeback gives 409 `PAYMENT_DISPUTED` and sets `actions.refund` to false.
  - An inquiry still allows refunds.
  - A lost chargeback reduces what can still be refunded, so asking for more than the remainder gives a 422. The visible part of the file ends partway through this case.

## Relationships
- `src/modules/payments/tests/deliver.ts` (`deliver`) feeds the fake provider's report through the webhook path. A second argument selects the provider name.
- `scenarios/support/doubles/payments/fake.ts` supplies `fakePaymentProvider` and `setFakeDispute`, the dispute lever. `src/modules/payments/providers/registry.ts` (`registerPaymentProvider`) registers a second provider named `some-other-provider`. The `ProviderDisputeState` type is imported from the payments providers module (`src/modules/payments/providers/index.ts`).
- `src/modules/payments/services/index.ts` (`paymentService.getForOrder`) provides the staff and payer views. `src/modules/payments/services/refunds.ts` is a neighbour but is not referenced directly in the visible part. `src/modules/orders/tests/factories.ts` provides `createOrder`, `toOrderItem` and `timelineOf`. `payByCard` and `refundOrderPayment` come from the payments tests factories, with `refundForOrder` imported alongside them.
- `src/modules/payments/repository.ts` (`paymentRepository.findByOrderId`) reads the stored payment, including `providerRef`, `userId` and `refunds`. `src/modules/payments/model.ts` (`paymentModel`) and `src/modules/payments/module.ts` (`paymentsModule`) are imported. The module is registered for tests.
- `src/modules/payments/events.ts` provides the event names `PAYMENT_DISPUTE_OPENED`, `PAYMENT_DISPUTE_UPDATED`, `PAYMENT_REFUNDED` and `PAYMENT_REFUND_OWED_AFTER_DISPUTE`. `src/kernel/outbox.ts` (`outboxEventModel`, `settleOutboxNudges`) is used to count the events. `src/kernel/events.ts` provides `resetDomainEvents`.
- `src/modules/orders/index.ts` (`orderService`) is used to read the order back before and after a dispute.

## Notes
- Several event assertions come after `settleOutboxNudges()`, because events are read from outbox rows.
- Report ordering is by the provider's `observedAt`, not by arrival order.
- `PAYMENT_REFUND_OWED_AFTER_DISPUTE`, `paymentModel`, `refundForOrder` and `withEnvironmentOverrides` are imported, but their use isn't visible in the shown portion.

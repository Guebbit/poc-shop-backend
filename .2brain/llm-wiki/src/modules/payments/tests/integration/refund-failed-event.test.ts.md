---
source: src/modules/payments/tests/integration/refund-failed-event.test.ts
generated_at: 2026-12-19T12:01:26.992406+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/refund-failed-event.test.ts

## Purpose
Integration test (real Mongo, with the fake payment provider's refusal lever) for the `payment.refund_failed` outbox event. The event is announced once per new refusal: the first one, or one whose reason changed. A transient refusal carries `final: false` and the sweep retries it. A definite refusal carries `final: true`. A retry that fails the same way emits nothing.

## Key elements
- `setupTestDb()` sets up the test database. A `beforeEach` calls `registerCheckoutModules([paymentsModule])`, and an `afterEach` calls `resetDomainEvents()`.
- `paidOrder()` is a helper. It creates a user, a product priced `50.00`, and an order of 2 items. It pays by card, settles the outbox nudges, and looks up the payment through `paymentRepository.findByOrderId`. It returns `{ orderId, failWith }`. `failWith(reason)` calls `setFakeRefundFailure` with the payment's `providerRef`. Passing `undefined` is allowed by the type.
- `failedEvents()` is a helper. It reads `outboxEventModel` rows named `PAYMENT_REFUND_FAILED`, sorted by `createdAt` ascending, and returns their payloads.
- Test 1, "is final for a definite refusal and carries the closed reason". It sets the failure to `declined` and refunds `30.00` as admin. It expects exactly one event with `orderId`, `amount: '30.00'`, `currency: 'EUR'`, `failureReason: 'declined'` and `final: true`.
- Test 2, "is not final for a transient refusal, silent on a repeat, and news again when it turns final". It runs with `NODE_PAYMENT_REFUND_RETRY_MINUTES: '0'` via `withEnvironmentOverrides`.
  - It sets `provider_unavailable` and requests a refund. Then `paymentService.retryOpenRefunds()` yields one event with `final: false`.
  - It switches the failure to `lost_or_stolen_card` and retries. A second event is added with that reason and `final: true`.

## Relationships
- Uses the factories from `users`, `products`, `orders` and `payments` (`payByCard`, `refundOrderPayment`) to build a paid order.
- Drives `paymentService`, including `retryOpenRefunds`. Reads state through `paymentRepository` in `src/modules/payments/repository.ts`. Registers `paymentsModule` (`src/modules/payments/module.ts`) through `tests/support/checkout-modules.ts`.
- Reads the `payment.refund_failed` rows from `outboxEventModel` in `src/kernel/outbox.ts`. It uses `settleOutboxNudges` to wait for outbox processing. It uses `resetDomainEvents` from `src/kernel/events.ts` for cleanup. The `PAYMENT_REFUND_FAILED` name comes from `src/modules/payments/events.ts`.
- `setFakeRefundFailure` in `scenarios/support/doubles/payments/fake.ts` makes the fake provider refuse refunds. `RefundFailureReason` comes from `src/types/index.ts`.
- `tests/support/callers.ts` supplies `asAdmin` and `callerContextAs`.

## Notes
- Refund requests are made as an admin, with amount `30.00` on a `50.00 x 2` order.
- The retry-interval override of `0` minutes lets `retryOpenRefunds` retry open refunds immediately in test 2.
- Outbox events are checked only after `settleOutboxNudges()`.

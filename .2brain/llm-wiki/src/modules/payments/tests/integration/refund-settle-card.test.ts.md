---
source: src/modules/payments/tests/integration/refund-settle-card.test.ts
source_sha256: b1830a09bce45040189943a1111df60b276b0a40e79735b6116b2fe58f4b1a97
context_sha256: 4622079d317328e503318ac5afe3ca58af0a5c4a2e50c25b94025914ebc74eeb
generated_at: 2026-12-19T12:02:01.560349+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/refund-settle-card.test.ts

## Purpose
Integration tests, run against a real Mongo database through the payment service's public interface. They cover the operator action of marking a *refused* card refund as "returned by hand". Only a refusal that proves the money did not move can be settled. An unclear refusal, or an attempt still in flight, is rejected with 409, and a settled refund is never sent to the provider again.

## Key elements
- `refusedRefund(reason)`: test helper that builds a user, a product (50.00) and an order of 2 items. It pays the order by card, then makes the fake provider refuse a 30.00 refund with the given `RefundFailureReason`. It returns `{ orderId, payment, refundId }`.
- `settle(paymentId, refundId)`: calls `paymentService.settleRefundByHand` as an admin.
- `describe.each` for final refusals (`declined`, `insufficient_funds`, `expired_or_canceled_card`, `lost_or_stolen_card`). A settle succeeds in these cases:
  - `getForOrder` offers the refund in `actions.settleRefundByHand`.
  - The refund ends as `succeeded` with `settledByHand: true`.
  - Exactly one `PAYMENT_REFUNDED` outbox event is written.
  - `retryOpenRefunds()` does not call the provider's `refund` again.
- `describe.each` for unclear refusals (`provider_unavailable`, `unknown`):
  - Nothing is offered in `settleRefundByHand`.
  - Settling answers 409 `PAYMENT_REFUND_IN_FLIGHT`.
  - The refund stays `failed`.
- In-flight tests: the refund is `pending` after `paymentRepository.claimRefund`, and settling answers 409 `PAYMENT_REFUND_IN_FLIGHT`. A race case wraps `settleRefund` so a claim lands between the settle's read and write. It also answers 409, and the refund stays `pending`.
- "What needs attention" tests, which use `allAttention()`:
  - A final refusal is listed at once as `refused_refund`.
  - A retryable refusal is listed only after about 3 hours, as `stale_refund`.
  - An old final refusal is listed once, as `refused_refund` only.
  - A refused refund that pays a return carries `refundDueBy` and `refundDueRule` (`withdrawal`).
  - A refused refund with no return has no deadline, only `since`.

## Relationships
- `@scenarios/support/doubles/payments/fake`: `fakePaymentProvider` is spied on, and `setFakeRefundFailure` makes the provider refuse a refund.
- `src/modules/payments/services` (`paymentService`) and `repository` (`paymentRepository`) are the code under test and the way the tests inspect and claim state. `model` (`paymentModel`) is used for direct edits that backdate `createdAt` and stamp return and deadline fields.
- `events.ts` provides `PAYMENT_REFUNDED`. `@kernel/outbox` provides `outboxEventModel` and `settleOutboxNudges`. `@kernel/events` provides `resetDomainEvents`.
- `module.ts` (`paymentsModule`) is registered through `registerCheckoutModules` from `tests/support/checkout-modules`. `tests/support/callers` provides `asAdmin` and `callerContextAs`.
- The users, products, orders and payments `tests/factories` build fixtures (`createUser`, `createProduct`, `createOrder`, `toOrderItem`, `payByCard`, `refundOrderPayment`, `allAttention`). `src/types` provides `RefundFailureReason`.

## Notes
- Tests that call `retryOpenRefunds` or `claimRefund` set `NODE_PAYMENT_REFUND_RETRY_MINUTES` to `'0'` through `withEnvironmentOverrides`.
- `afterEach` resets domain events and restores all mocks. `beforeEach` re-registers the checkout modules.
- The race test uses `jest.spyOn(...).mockImplementationOnce` to inject a claim just before the real `settleRefund` runs.

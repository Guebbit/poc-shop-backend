---
source: src/modules/payments/tests/integration/refund-settle-card.test.ts
source_sha256: 1a4d7d1e75b0bb41852fa9f66e5a6e318d9ac86ec85b61dca41610ac6a906796
context_sha256: 4622079d317328e503318ac5afe3ca58af0a5c4a2e50c25b94025914ebc74eeb
generated_at: 2026-12-14T13:45:43.824262+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/refund-settle-card.test.ts

## Purpose
Integration test (real Mongo, via the payment service's public API) for manually marking a refused card refund as returned ("settle by hand"). It checks that only a refusal proving the money did not move can be settled, that unclear outcomes and in-flight attempts get a 409, and that a settled refund is never sent to the provider again. It also covers how such refunds show up in the "attention" list.

## Key elements
- `refusedRefund(reason)`: helper. It creates a user, a product (50.00) and an order of 2 items, then pays by card. It settles the outbox nudges and configures the fake provider to refuse the next refund with `reason`. It then has an admin request a 30.00 refund and returns `{ orderId, payment, refundId }`.
- `settle(paymentId, refundId)`: calls `paymentService.settleRefundByHand` as admin.
- `describe.each` over final refusals (`declined`, `insufficient_funds`, `expired_or_canceled_card`, `lost_or_stolen_card`):
  - The refund is offered in `actions.settleRefundByHand`.
  - Settling succeeds and the refund becomes `succeeded` with `settledByHand: true`.
  - Exactly one `PAYMENT_REFUNDED` outbox event is written.
  - `retryOpenRefunds()` does not call `fakePaymentProvider.refund` afterwards.
- `describe.each` over unclear reasons (`provider_unavailable`, `unknown`): nothing is offered. Settling returns 409 `PAYMENT_REFUND_IN_FLIGHT` and the refund stays `failed`.
- In-flight tests:
  - A refund claimed via `paymentRepository.claimRefund` (status `pending`) returns 409.
  - A race test: a mocked `settleRefund` claims the refund just before the real write. The settle then also returns 409 and the refund stays `pending`.
- "what needs attention" tests on `paymentService.listAttention()`:
  - A final refusal is listed at once as `refused_refund`.
  - A retryable refusal is listed as `stale_refund` only after about 3 hours.
  - An old final refusal is listed once, as `refused_refund` only.
  - A refused refund tied to a return carries `refundDueBy` and `refundDueRule`.
  - One with no return has no deadline, only `since`.

## Relationships
- **Service and data:** it calls `paymentService` (`src/modules/payments/services/index.ts`) and `paymentRepository` (`src/modules/payments/repository.ts`). It writes directly to `paymentModel` (`src/modules/payments/model.ts`) to back-date `createdAt` and stamp `returnId`/`dueBy`/`dueRule`.
- **Events and outbox:** it uses `PAYMENT_REFUNDED` from `src/modules/payments/events.ts`. It also uses `outboxEventModel` and `settleOutboxNudges` from `src/kernel/outbox.ts`, and `resetDomainEvents` from `src/kernel/events.ts`.
- **Setup:** it registers `paymentsModule` (`src/modules/payments/module.ts`) through `registerCheckoutModules` (`tests/support/checkout-modules.ts`). Admin callers come from `tests/support/callers.ts`.
- **Fixtures:** it uses the user, product, order and payment factories (`payByCard`, `refundOrderPayment`). The fake provider and `setFakeRefundFailure` come from `scenarios/support/doubles/payments/fake.ts`.
- **Types:** `RefundFailureReason` comes from `src/types/index.ts`.

## Notes
- Tests that call `retryOpenRefunds` or claim a refund set `NODE_PAYMENT_REFUND_RETRY_MINUTES=0` through `withEnvironmentOverrides`.
- `afterEach` resets domain events and restores mocks. `setupTestDb()` handles the DB.
- The "stale" threshold in the attention tests is only implied: back-dating to 3 hours triggers `stale_refund`. The exact configured value isn't visible here.

---
source: src/modules/payments/tests/integration/settlement-reports.test.ts
source_sha256: 1fb394ac59e521bd07d9854fee791fa1bf0be5960600b5428f5ae4001fe32d2e
context_sha256: 7d791aa02a35b48dfb99eb79a4f9e22be2fbb1d90242aac7972762d5826020f9
generated_at: 2026-12-19T12:02:56.896845+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/settlement-reports.test.ts

## Purpose
Integration test (real Mongo) asserting that what a payment settlement *reports*, namely the `payment.failed` outbox event, the audit row and the analytics event, happens once per real state transition. A confirm followed by a webhook for the same decline, or repeated polls of an already-settled payment, must not announce the same fact twice. Two different declined attempts remain two announcements.

## Key elements
- **`openIntent()`**: creates a user and a product (`onHand: 10`), places an order of quantity 2 as admin, and creates a card payment intent as the customer. Returns `{ user, orderId, paymentId }`.
- **`confirmWith(paymentId, user, method)`**: calls `paymentService.confirmPayment` as the payment's owner.
- **`failedRows()`**: waits for `settleOutboxNudges()`, then counts `outboxEventModel` documents named `PAYMENT_FAILED`.
- **`describe('a declined payment')`**:
  - A confirm followed by `applyWebhookSettlement` and `syncPayment` yields 1 outbox row.
  - Two confirms with `pm_card_declined` yield 2 rows.
  - A confirm followed by two syncs yields one `PAYMENT_FAILED` audit call and one `PAYMENT_DECLINED` analytics call.
- **`describe('a payment that already succeeded')`**: after a `pm_card_visa` confirm and two syncs, there is one `PAYMENT_CONFIRMED` audit call and one `PAYMENT_SUCCEEDED` analytics call.
- **`describe('a confirm that loses the race')`**: patches `fakePaymentProvider.confirm` once so that `paymentRepository.updateStatusIfIn` moves the payment from `requires_confirmation` to `succeeded` while the provider is still answering. It then expects the confirm result to report `succeeded`, not the stale pre-read status.

## Relationships
- **Services under test**: `paymentService` (`src/modules/payments/services/index.ts`) and `orderService` (`src/modules/orders/index.ts`, with `src/modules/orders/services/index.ts` as a neighbor). `paymentRepository` (`src/modules/payments/repository.ts`) is used to read the payment (`findByOrderId`) and to force a status change (`updateStatusIfIn`).
- **Payments constants**: `PAYMENT_FAILED` (`src/modules/payments/events.ts`), `paymentsAuditActions` (`src/modules/payments/audit.ts`) and `paymentsAnalyticsEvents` (`src/modules/payments/analytics.ts`) supply the names being asserted. `paymentsModule` (`src/modules/payments/module.ts`) is registered through `registerCheckoutModules`.
- **Kernel**: `src/kernel/outbox.ts` provides `outboxEventModel` and `settleOutboxNudges`. `src/kernel/events.ts` provides `resetDomainEvents`, which runs after each test.
- **Observability ports**: `src/infrastructure/observability/audit.ts` and `src/infrastructure/observability/analytics/index.ts` are replaced by mocks in this file. `observePort` reads their calls.
- **Test support**: `fakePaymentProvider` (`scenarios/support/doubles/payments/fake.ts`) acts as the provider double. Fixtures come from the products and tax-rules factories (`createProduct`, `seedStartingRates`) and the users factory (`createUser`).

## Notes
- The audit port is replaced via `auditPortMock()` from `@tests/ports`. The analytics port keeps its real exports and replaces only `emitAnalyticsEvent` with `jest.fn()`. The file's comment says these are "replaced, not spied on".
- `beforeEach` seeds the tax rates and registers the payments module for checkout. `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`, which also undoes the `confirm` spy in the race test.
- Provider outcomes are driven by Stripe-style test method names: `pm_card_declined` for a decline and `pm_card_visa` for a success.
- The race test uses `mockImplementationOnce` on the real `confirm`, so only the first provider call is altered.

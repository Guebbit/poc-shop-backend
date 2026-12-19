---
source: src/modules/payments/tests/integration/refund-cancel.test.ts
source_sha256: 2f0ce76998cd5e8e9db414086be42363c3bd51593c82b6f91cace02707649d6d
context_sha256: 549208c7e10f3bbc1d3d41170e93f6c96b8c447feb29d56bf8ae3c8e8060fd61
generated_at: 2026-12-19T12:01:11.965342+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/refund-cancel.test.ts

## Purpose
Integration test suite (real Mongo, via the services' public API) for staff voiding a refund that must never be paid. Only refunds where money provably did not move may be voided: a hand-paid `pending` refund, or a card refusal that is clearly final. Settled refunds, unclear failures and attempts in flight are refused. A voided refund releases its share, mails no one, issues no credit note and is never sent.

## Key elements
- `setupTestDb()`: sets up the test database.
- `beforeEach`/`afterEach`: register the checkout modules with `paymentsModule` and install an audit sink that collects entries into `audited`. Afterwards they reset domain events and restore mocks.
- `freshOrder()`: creates a user, a 50.00 product and an order of 100.00 (two units).
- `paymentOf(orderId)`: loads the stored payment through `paymentRepository`. It throws if none exists.
- `cashRefund()`: records an offline cash payment, then requests a 30.00 refund that stays `pending`.
- `refusedRefund(reason)`: pays by card, then makes the fake provider refuse a 30.00 refund with the given `RefundFailureReason`.
- `stampOf(orderId)`: reads the order's serialized `paymentStatus`.
- `cancel(paymentId, refundId, note?)`: calls `paymentService.cancelRefund` as an admin.
- Test groups:
  - **Hand-paid pending refund**:
    - Cancelling closes the record as `failed` with reason `canceled` and returns `amountRefunded` to `0.00`.
    - It writes one `PAYMENT_REFUND_CANCELED` outbox event, one `admin.payment.refund_canceled` audit row and one `refund_canceled` timeline row. The note stays out of the timeline row.
    - It emits no `PAYMENT_REFUNDED` event.
    - The `cancelRefund` action is offered only while the refund is open.
    - The released share can be refunded again.
    - A second cancel returns 409 `PAYMENT_REFUND_NOT_OPEN` and writes no audit.
    - A canceled refund can't be settled by hand afterwards.
    - An unknown refund returns 404.
    - `displayStatus` reads `succeeded` with only a canceled refund, and `refunded` once the rest is refunded and settled.
  - **Card refusals `declined` / `insufficient_funds`**: the refund can be voided. `retryOpenRefunds()` (with `NODE_PAYMENT_REFUND_RETRY_MINUTES=0`) never calls the provider's `refund`, and no attention items remain.
  - **Unclear failures `provider_unavailable` / `unknown`**: cancelling returns 409 `PAYMENT_REFUND_IN_FLIGHT`. The refund is unchanged and the `cancelRefund` action is not offered.
  - **Already-succeeded card refund**: cancelling returns 409 `PAYMENT_REFUND_NOT_OPEN` and the refunded amount stays at `30.00`.
  - **Racing sweep**: a case where the record is claimed between the check and the cancel. It expects `PAYMENT_REFUND_IN_FLIGHT`. The rest of the file is not covered here.

## Relationships
- `@modules/payments/services` (`paymentService`): the system under test (`cancelRefund`, `settleRefundByHand`, `recordOfflinePayment`, `getForOrder`, `retryOpenRefunds`).
- `@modules/payments/repository`: reads stored payments and refunds to assert state.
- `@modules/payments/events`: supplies the `PAYMENT_REFUNDED` and `PAYMENT_REFUND_CANCELED` names.
- `@modules/payments/module`: registered through `registerCheckoutModules`.
- `@modules/payments/tests/factories` and `deliver.ts`: provide the `payByCard`, `refundOrderPayment` and `allAttention` helpers. `deliver` is imported too.
- `@modules/orders` (`orderService`) and `@modules/orders/tests/factories`: build orders and provide `timelineOf`, `markOrderPaidAt` and `toOrderItem`.
- Users and products test factories: create the fixtures.
- `@kernel/outbox`: `outboxEventModel` is used to count emitted events, and `settleOutboxNudges` flushes pending outbox work before assertions.
- `@kernel/events`: `resetDomainEvents` runs in teardown.
- `@infrastructure/observability/audit`: `registerAuditSink` captures audit entries.
- `scenarios/support/doubles/payments/fake.ts`: provides `fakePaymentProvider`, `setFakeRefundFailure` and `addFakeExternalRefund`. It is used to force refusals and to spy on `refund`.

## Notes
- Tests use `settleOutboxNudges()` before checking outbox counts or provider state, because outbox work is asynchronous.
- Canceling is modelled as a `failed` refund with `failureReason: 'canceled'`. It is not a separate status.
- Several imports (`deliver`, `markOrderPaidAt`, `addFakeExternalRefund`, `stampOf`) appear unused in the visible portion of the file. They may be used further down.

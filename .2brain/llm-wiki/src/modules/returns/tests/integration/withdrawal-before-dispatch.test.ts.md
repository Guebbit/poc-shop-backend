---
source: src/modules/returns/tests/integration/withdrawal-before-dispatch.test.ts
source_sha256: cabcd5cbd15d235d7332a05537486026be0a330c4a949963780cdf14579ccf88
context_sha256: 3a526da5725c7b4147019303b1bf72514d5cbc23d634e23e460b79facbaebfb2
generated_at: 2026-12-19T12:08:32.881192+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/withdrawal-before-dispatch.test.ts

## Purpose
Integration test for a customer withdrawing from a paid order before dispatch. The order is canceled, the payment is refunded in full through the order's own refund path, and the return is written already closed. The file pins what crosses module lines: one `payment.refunded` event, one credit note, and one mail from `returns`, so a refund and a return never announce the same money twice.

## Key elements
- `paidOrder()`: creates a user, a shirt (30.00) and a mug (10.00), then creates the order and reserves inventory. It pays by card and calls `settleOutboxNudges()` so the relay publishes the settlement rows.
- `describe('a withdrawal before dispatch on a paid order')`: the happy-path cases.
  - Refunds once, issues one credit note, and writes the return closed. Order status is `canceled`, `amountRefunded` is `40.00`, and the `payment.refunded` payload has no `returnId`.
  - Stamps the refund with `dueRule: 'withdrawal'` and `dueBy` equal to `withdrawalRefundDueBy(requestedAt, shopTimezone())`.
  - Checks that exactly one mail is enqueued from `returns`, the acknowledgement "We received your withdrawal". It has no postage or address.
  - Checks that one refund-issued mail is sent and no order-canceled mail.
- `withdrawalRows(orderId)`: counts outbox rows for the order named `order.canceled`, `return.requested` or `return.closed`.
- `describe('a withdrawal before dispatch that dies half way')`: failure atomicity. If `returnRepository.create` or `outboxEventModel.create` rejects, `createReturn` throws. The order stays `paid`, no return exists and no withdrawal outbox rows exist.
- `processingWithMadeToOrder()` and `processingWithPreorderAndMadeToOrder()`: fixtures for `processing` orders that mix withdrawable lines with a `noWithdrawal` made-to-order mug. The second also has preorder games with a backorder limit. They return the user, the order id and fulfillment group ids. The second helper's body is cut off in the visible content, so its full return value is not shown.
- Module-level `jest.mock` of the mailer, with `mockEnqueueEmail` for asserting which mail templates were enqueued.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: `enqueueEmail` is mocked. The tests assert on which mail templates were enqueued.
- `src/kernel/events.ts`: `onDomainEvent` listens for `PAYMENT_REFUNDED`, and `resetDomainEvents` runs in `afterEach`.
- `src/kernel/outbox.ts`: `settleOutboxNudges` drains the relay, and `outboxEventModel` is used to count and fail outbox rows.
- `src/modules/orders/index.ts`, `src/modules/orders/domain/withdrawal.ts` and `src/modules/orders/tests/factories.ts`: the factories supply `createOrder`, `forceOrderStatus`, `readOrder` and `toOrderItem`. `withdrawalRefundDueBy` is imported from `@modules/orders`, and the refund-due stamp is checked against it.
- `src/modules/payments/index.ts`: `paymentService` and `PAYMENT_REFUNDED`. The payments module is registered for the tests.
- `src/modules/invoicing/index.ts`, `src/modules/invoicing/module.ts` and `src/modules/invoicing/services/index.ts`: the invoicing service is used to check that there is one credit note. The invoicing module is registered for the tests.
- `src/modules/inventory/index.ts` and `src/modules/inventory/services/index.ts`: the inventory service is used to reserve stock and set the backorder limit.
- `src/modules/delivery/index.ts`, `src/modules/delivery/services/index.ts` and `src/modules/delivery/tests/factories.ts`: the test factories supply `fulfillmentOrdersOf` and `setFirstLineShipped`, and `deliveryService` is imported. These are used by the fixtures or by cases beyond the visible part.
- The `returns` module (`../../module`, `returnService`, `returnRepository`) is the system under test.

## Notes
- Mail is sent after the response, so the tests call `settleOutboxNudges()`. The refund mail starts with `void` inside `announceRefund`, so the test also polls with `eventually(...)`.
- The "dies half way" cases check that the cancel and the return record are written together or not at all.
- `registerCheckoutModules([paymentsModule, invoicingModule, returnsModule])` runs in `beforeEach`, and `setupTestDb()` provides the database.

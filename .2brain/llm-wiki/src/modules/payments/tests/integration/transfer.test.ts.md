---
source: src/modules/payments/tests/integration/transfer.test.ts
source_sha256: 0e8d1c547d2397cea05aa9a330f138aaca62e0cd3b9e3171614939311a7b3a25
context_sha256: 3852ef593fa15268a127af0ae45a71b7131c2fb40e0647690aa38d6611e1ace6
generated_at: 2026-12-14T13:46:48.983478+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/transfer.test.ts

## Purpose
Integration test suite for the bank-transfer payment lifecycle. It runs against a real Mongo database and replaces only the mailer. It covers how `order.created` opens a `requires_action` payment carrying an RF reference and a deadline, how the instructions are presented, how the money is recorded, and how expiry, cancellation and late-arriving transfers are handled.

## Key elements
- **Mailer mock**: `jest.mock` replaces `enqueueEmail` with `mockEnqueueEmail`. Tests assert on which mail templates were queued.
- **Setup/teardown**: `setupTestDb()` provides the database. `beforeEach` calls `registerCheckoutModules([paymentsModule])` and clears the mailer mock. `afterEach` calls `resetDomainEvents()`.
- **Helpers**:
  - `templatesSent()` returns the queued mail templates in order.
  - `paymentOf`, `paymentStatusOf` and `orderStatusOf` read state back.
  - `lapse(orderId)` expires the order's reservation through `orderService.expireReservationById`, then calls `settleOutboxNudges()`.
- **`transferOrder(...)`**: imported from `../factories`. It returns `{ order, payment, reference }`.
- **Test groups** (`describe`):
  - *Opening the transfer payment*: creates a `requires_action` / `bank_transfer` / `manual` payment for the order total, with the reference and `payBy` copied from the order. `openTransferPayment` is idempotent and sends the mail once. It opens nothing for card orders, orders with no payment method, or orders already paid. It leaves an existing payment untouched.
  - *The instructions on the payment*: checks `presentPayment(...).nextAction` (beneficiary, grouped IBAN, reference, `payBy`). The BIC appears only when `NODE_BANK_TRANSFER_BIC` is set. The instructions disappear once the buyer switches to a card, but `transferReference` stays on the payment. They are omitted when the beneficiary env var is empty.
  - *What the buyer may still do*: `actions.pay` is true for an open transfer and false when `NODE_PAYMENT_PROVIDER` is unset.
  - *Recording the money*: `recordOfflinePayment` settles the same payment row (status 200, not 201). The payment becomes `succeeded` and the order becomes `paid`.
  - *A transfer nobody sent*: expiry cancels the payment and sends `payments.transfer-expired`. A buyer's own cancel sends only `orders.order-canceled`.
  - *A transfer that lands after cancellation*: the payment is found by `transferReference` through `listPayments`. It is recorded onto the closed payment as `succeeded` with the full amount in `amountRefunded`, and one refund entry is added that is not `succeeded`. An audit entry is captured through `registerAuditSink`. The visible part of the file ends partway through this case.

## Relationships
- **`@modules/payments/*`** (`services`, `model`, `repository`, `presenter`, `module`): the code under test.
  - `paymentService` supplies `openTransferPayment`, `createIntent`, `getForOrder`, `recordOfflinePayment` and `listPayments`.
  - `paymentModel` is used for `countDocuments`.
  - The payments repository module is imported and used to read payments back by order id.
  - `presentPayment` builds `nextAction`.
  - `paymentsModule` is registered for the tests.
- **`@modules/orders`** (`orderService`) and `orders/tests/factories`: create and read orders and drive the cancel and expiry paths (`expireReservationById`, `cancelOnRequestById`).
- **`users`/`products` test factories**: seed `createUser` and `createProduct`.
- **`@kernel/events`**: `resetDomainEvents` between tests.
- **`@kernel/outbox`**: `settleOutboxNudges` waits for outbox-driven handlers before assertions.
- **`@infrastructure/adapters/mailer`**: mocked.
- **`@infrastructure/observability/audit`**: `registerAuditSink` and `AuditEntry` capture audit rows.
- **`@tests/*` helpers**: DB setup, environment overrides, caller contexts and response unwrappers.

## Notes
- Deployment config is toggled per test with `withEnvironmentOverrides` (`NODE_BANK_TRANSFER_BIC`, `NODE_BANK_TRANSFER_BENEFICIARY`, `NODE_PAYMENT_PROVIDER`).
- The card-form test notes that taking over a transfer goes through `POST /payments`, which answers 409 when no provider is configured.
- For a transfer, the expiry notice comes from payments (`payments.transfer-expired`), not orders. The comments say `orders` stays quiet because the deadline belongs to the payment.

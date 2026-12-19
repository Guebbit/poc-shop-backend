---
source: src/modules/payments/tests/integration/staff-reads.test.ts
source_sha256: dd344b95cd4358cdcd3edf890f1633636217b78c7cc2f0dd5bcd7fb20d56cbbf
context_sha256: 70745ae2846bb2e99a6441ea1698009932ef0cc432c1a1c9f39f205f55f62a2c
generated_at: 2026-12-19T12:03:14.577810+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/staff-reads.test.ts

## Purpose
Integration test (real Mongo) for the staff Payments page's three reads: the list, the refunds, and what needs attention. It checks that every `displayStatus` label the server derives is found by its own filter, that the provider's ids reach staff only, and that a needs-attention row clears once its stored problem is fixed.

## Key elements
- `setupTestDb()`: sets up the database for the suite.
- `beforeEach` / `afterEach`: register the checkout modules (`paymentsModule`) and an audit sink that collects entries into `audited`. `afterEach` calls `resetDomainEvents()`.
- `refundRecord(overrides)`: builds a schema-valid refund record with a random idempotency key.
- `seedPayment(overrides)`: creates a user with a unique email, a product, an order, and a stored payment. Returns `{ user, order, payment }`.
- `idOf`, `idsOf(filters)`, `listed(filters)`: helpers that return a payment's id, the ids on the first staff list page, and `[rows, total]`.
- `backdate(payment, minutesAgo)`: rewrites `updatedAt` with `timestamps: false`.
- `staleRefund(hoursAgo)`: seeds a payment whose only refund failed that many hours ago.
- `attentionRows()`: returns the items from `allAttention()`.
- `seedEveryLabel()`: seeds one payment for each `PaymentDisplayStatus` (incomplete, pending, succeeded, refund_pending, partially_refunded, refunded, failed, canceled) and returns a label-to-id map.
- Test groups visible here:
  - `listPayments by displayStatus`: each label's filter returns exactly its payment, and that payment's `displayStatus` equals the label.
  - `listPayments rows carry the actions of the caller`: checks the per-row `actions` object for open, declined, fully refunded, and hand-paid-with-pending-refund payments.
  - `listPayments filters and sort`: covers filters on method, provider, amount range, order id, reference, creation date and `receivedFrom`. It also covers sorting by amount and by the transfer deadline (`payBy`).

## Relationships
- `src/modules/payments/model.ts` (`paymentModel`, `PaymentDocument`): payments and refunds are seeded and read directly.
- `src/modules/payments/services/index.ts` (`paymentService`): its `listPayments` is the main subject, called with `asAdmin()`.
- `src/modules/payments/services/refunds.ts` (`refundForOrder`) and `src/modules/payments/services/reconcile.ts` (`markReconciled`): imported for the refunds and attention cases.
- `src/modules/payments/module.ts`: registered through `registerCheckoutModules`.
- `src/modules/payments/tests/factories.ts`: supplies `allAttention`.
- `src/modules/users/tests/factories.ts`, `src/modules/products/tests/factories.ts`, `src/modules/orders/tests/factories.ts`: `createUser`, `createProduct`, `createOrder`, `toOrderItem`.
- `src/kernel/events.ts`: `resetDomainEvents` is called after each test.
- `src/infrastructure/observability/audit.ts`: `registerAuditSink` and `AuditEntry` capture audit rows.
- `src/types/index.ts`: `PaymentDisplayStatus`, `PaymentAttentionKind`, `PaymentAttentionItem`.
- `tests/support/callers.ts`, `tests/support/checkout-modules.ts`, `tests/support/environment.ts`: caller contexts (`asAdmin`, `asCustomer`, `asSupport`, `callerContextAs`), module registration, and `withEnvironmentOverrides`.

## Notes
- Some imports (`refundForOrder`, `markReconciled`, `asCustomer`, `asSupport`, `callerContextAs`, `withEnvironmentOverrides`, `asSuccess`, `PaymentAttentionKind`, `Types`) are not used in the part of the file shown. They are presumably used in the rest of the file.
- Reference matching is tested as exact and case-sensitive: `rcpt-9` does not match `RCPT-9`, in both the page and the total, with or without a sort.
- The `actions` expectations treat hand settlement and cancel of a refund as offered only for the pending refund on a hand-paid (`manual`) payment, and `pay` as always false for these rows.
- `seedPayment`'s JSDoc block is stranded above the `sequence` counter, so it appears to document the wrong declaration.

---
source: src/modules/payments/tests/integration/staff-reads.test.ts
generated_at: 2026-12-14T13:46:15.108169+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/staff-reads.test.ts

## Purpose
Integration tests, run against a real Mongo database, for the three reads behind the staff Payments page: the payment list, the refunds, and the "needs attention" list. They check that every `displayStatus` label the server derives is the label its filter finds, that the provider's ids reach staff only, and that a needs-attention row clears once its stored problem is fixed. This part of the file covers the list reads. It also checks the per-row `actions` flags and the list's filters and sorting.

## Key elements
- `setupTestDb()`, `beforeEach` and `afterEach` — set up the test DB. `beforeEach` registers `paymentsModule` through `registerCheckoutModules`. `afterEach` calls `resetDomainEvents()`.
- `refundRecord(overrides)` — builds a refund subdocument with defaults: 10.00 EUR, `succeeded`, reason `goodwill`, and a random idempotency key.
- `seedPayment(overrides)` — creates a user with a unique email, a product, an order, and a `paymentModel` document. The defaults are 50.00 EUR, `succeeded`, provider `fake`, method `card`, and no refunds. It returns `{ user, order, payment }`.
- `idOf`, `idsOf(filters)`, `listed(filters)` — helpers for reading a row's payment id, the ids on a staff list page, and `[rows, totalItems]`.
- `backdate(payment, minutesAgo)` — rewrites `updatedAt` with `timestamps: false`.
- `staleRefund(hoursAgo)` — seeds a payment whose only refund failed that many hours ago.
- `attentionRows()` — returns `paymentService.listAttention()` items as `PaymentAttentionItem[]`.
- `seedEveryLabel()` — seeds one payment for each `PaymentDisplayStatus`: incomplete, pending, succeeded, refund_pending, partially_refunded, refunded, failed and canceled.
- Visible test groups:
  - `listPayments by displayStatus` — each label's filter returns exactly the payment that derives to it.
  - `listPayments rows carry the actions of the caller` — checks the `actions` object on rows (`pay`, `sync`, `refund`, `settleRefundByHand`, `cancelRefund`, `syncRefunds`, `recordLateTransfer`).
  - `listPayments filters and sort` — covers filtering by method, provider, amount range, order id, reference, creation date and `receivedFrom`. It also covers sorting by amount and by `payBy`, and composing each row with its order's number and email.

## Relationships
- Calls `paymentService` (the export of `payments/services/index.ts`) for `listPayments` and `listAttention`, and imports `refundForOrder` from `payments/services/refunds`. `refundForOrder` is imported, but the visible part of the file doesn't use it.
- Seeds data directly through `paymentModel` (and the `PaymentDocument` type) from `payments/model`.
- Registers `payments/module` through `tests/support/checkout-modules`.
- Builds fixtures with the user, product and order test factories (`createUser`, `createProduct`, `createOrder`, `toOrderItem`).
- Gets its callers from `tests/support/callers` (`asAdmin`, `asCustomer`, `callerContextAs`) and `asSuccess` from `tests/support/response`. `withEnvironmentOverrides` comes from `tests/support/environment`. These are imported, but the visible part of the file doesn't use them.
- Clears event handlers with `resetDomainEvents` from `@kernel/events`.
- Takes `PaymentDisplayStatus` and `PaymentAttentionItem` from `src/types/index.ts`.

## Notes
- A reference filter is case-sensitive: `rcpt-9` doesn't match `RCPT-9`. This holds for both the page and the total, with or without an explicit sort.
- Sorting by `payBy` treats a payment with no deadline as the earliest.
- A refund action is offered only for money that arrived and isn't fully returned. Settling or cancelling a refund by hand is offered only on pending refunds of hand-paid (`manual`) payments. `pay` is `false` in every case the tests check.
- `seedPayment` has a stray JSDoc block above the `sequence` counter, so the comment doesn't sit above the function it describes.

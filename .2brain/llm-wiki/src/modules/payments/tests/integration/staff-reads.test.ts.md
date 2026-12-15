---
source: src/modules/payments/tests/integration/staff-reads.test.ts
source_sha256: 0407b17e3b04d798c06a947814f1ed9fd459955282b7136364b268f015950e66
context_sha256: f29543d91ef14d22f8b89719a2e6d99a5eb9acc1932935c56582b0ed74127954
generated_at: 2026-12-15T06:28:37.242622+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/staff-reads.test.ts

## Purpose
Integration test (real Mongo) for the staff Payments page's three reads: the payment list, the refunds, and the needs-attention list. It checks that each server-derived `displayStatus` label is found by its own filter, that the provider's ids reach staff only, and that a needs-attention row clears once its stored problem is fixed.

## Key elements
- **Setup**: `setupTestDb()` plus a `beforeEach` that calls `registerCheckoutModules([paymentsModule])`. An `afterEach` calls `resetDomainEvents()`.
- **`refundRecord(overrides)`**: builds a schema-valid refund subdocument (default `10.00` EUR, `succeeded`, random idempotency key).
- **`seedPayment(overrides)`**: creates a user with a unique email, a product, and an order. It then stores a `paymentModel` document (default `50.00` EUR, `succeeded`, provider `fake`, method `card`). It returns `{ user, order, payment }`.
- **`seedEveryLabel()`**: seeds one payment per `PaymentDisplayStatus` (incomplete, pending, succeeded, refund_pending, partially_refunded, refunded, failed, canceled). It returns a label-to-id map.
- **`staleRefund(hoursAgo)`**: seeds a payment whose one refund failed that long ago, which is a stale-refund attention problem.
- **Helpers**:
  - `idOf` returns a seeded row's payment id as a string.
  - `backdate` rewrites `updatedAt` with `timestamps: false`.
  - `idsOf` returns the ids on the first page of a staff list.
  - `listed` returns `[rows, totalItems]`.
  - `attentionRows` returns the items from the attention read.
- **Test groups visible**:
  - `listPayments by displayStatus`: each label's filter returns exactly its payment.
  - `listPayments rows carry the actions of the caller`: asserts the per-row `actions` object. This covers `refund`, `settleRefundByHand`, `cancelRefund`, `syncRefunds`, and `pay`, which is never offered.
  - `listPayments filters and sort`:
    - filters by method, provider, amount range, order id and reference;
    - compares the reference as written (case-sensitive) in both page and total;
    - filters by creation date and `receivedAt`;
    - sorts by `amount` and by `payBy`, where a payment with no `payBy` counts as earliest;
    - composes each row with its order's number and email.

## Relationships
- **`@modules/payments/model`**: `paymentModel` seeds and mutates documents directly. `PaymentDocument` types the helpers.
- **`@modules/payments/services`**: the payment service exported here (`paymentService`) is the code under test, through its `listPayments` and `listAttention` reads.
- **`@modules/payments/services/refunds`**: `refundForOrder` is imported for the refund reads.
- **`@modules/payments/module`**: `paymentsModule` is registered through `tests/support/checkout-modules`.
- **Factories** (`users`, `products`, `orders` tests/factories): `createUser`, `createProduct`, `createOrder` and `toOrderItem` build the fixtures around each payment.
- **`@kernel/events`**: `resetDomainEvents` clears events between tests.
- **`@types`**: `PaymentDisplayStatus` and `PaymentAttentionItem`.
- **`tests/support`**:
  - `setup-test-db` provides the DB lifecycle.
  - `callers` provides `asAdmin`, `asCustomer` and `callerContextAs`.
  - `response` provides `asSuccess`.
  - `environment` provides `withEnvironmentOverrides`.

## Notes
- Staff lists are always called with `asAdmin()`. Imports such as `asCustomer`, `callerContextAs`, `asSuccess`, `refundForOrder` and `withEnvironmentOverrides` are used in parts of the file beyond the portion shown here.
- `backdate` is needed because a normal save stamps `updatedAt` with the current time.
- `seedPayment` increments a module-level `sequence` counter to keep emails unique.
- Hand-paid payments are seeded with `provider: 'manual'` and no `providerRef`.

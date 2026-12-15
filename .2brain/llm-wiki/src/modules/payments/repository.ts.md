---
source: src/modules/payments/repository.ts
source_sha256: cab9d42389c83bd36ef9c79ef6ce9899661dc8675cde500081c95582b43635f9
context_sha256: 1df47c303ffc256c150e36b1b850f7755d283fb77d895bfd02cf6279d5d2af63
generated_at: 2026-12-14T13:41:56.956235+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/repository.ts

## Purpose
Mongo repository for the Payment collection. It builds standard CRUD through the `createRepository` factory. On top of that it adds the lookups, guarded writes and aggregations that payments need: the order-keyed intent/offline upserts, dispute recording, and refund queries for the sweep and staff views. A `unique` index on `orderId` makes "one payment per order" a database guarantee. This lets the intent upsert be a single `findOneAndUpdate` with no read before it. The exported repository's return type is written out by hand because Mongoose's generics are too large for TypeScript to infer at an export boundary (TS7056).

## Key elements
- **`PaymentWire`**: `Wire<PaymentDocument>` without `providerRef`. `applyPaymentTransform` omits `providerRef` as internal bookkeeping, so the search wire type drops it too.
- **`refusalMatch(refusal)`**: builds the `$match` fields on unwound `refunds.*` for one attention kind: `'final'`, `'not-final'`, `'reversed'`, or none (the manual read, which leaves out provider-failed records).
- **`PAYMENT_SORTABLE` / `PAYMENT_SEARCHABLE`**: declarative sort and filter config for the staff list. The filters are object-id, exact, range and date-range fields. `displayStatus` is deliberately not in it, because `searchStaff` adds that query itself.
- **Types**:
  - `MixSums`: one row of the method/provider/currency mix, with a decimal sum.
  - `RecordedDispute`: the result of `recordDispute`, with `outcome` of `opened` or `updated`, the payment, and the `previous` dispute for updates.
  - `RefundRow`: one unwound refund with its payment and order ids.
  - `RefundFilters`: the Refunds tab filters, including paging.
  - `UpsertedPayment`: `{ payment, created }`.
- **`refundMatch(filters)`**: turns `RefundFilters` into `refunds.*` conditions, applying only the fields that are present.
- **`aggregatePayments`**: runs a pipeline on `paymentModel`.
- **`claimableRefund(now, staleBefore)`**: an `$elemMatch` body for refunds the sweep or a request may send now.
  - A `failed` refund is claimable if its failure is not final or canceled, it was not reversed, and its `nextAttemptAt` is unset or due.
  - A `pending` refund is claimable if it has no `providerRefundRef` and its attempt is unset or stale.
- **`rereadableRefund(staleBefore)`**: a `pending` refund that already has a `providerRefundRef`. The sweep asks the provider how it ended instead of re-sending it.
- **`REFUND_ROW_PROJECTION` / `aggregateRefundRows`**: the shared `$project` for refund reads. `aggregateRefundRows` runs the pipeline and calls `stringifyDecimals` on each row, because aggregations do not convert `Decimal128` amounts.
- **`OPEN_TRANSFER_ROW` / `CANCELED_TRANSFER_ROW`**: filter shapes for a bank-transfer row that can be taken over.
  - Open: `requires_action` with the `manual` provider.
  - Canceled: `canceled` with a `transferReference`. Only an operator recording a late transfer takes it over; a card never does.
- **`upsertOutcome(query)`**: runs a `findOneAndUpdate` made with `includeResultMetadata`. It returns `{ payment, created }`, and a duplicate-key error becomes `null` instead of being thrown. `null` means another writer inserted the row first, so the money already moved.
- **`upsertConfirmable(orderId, userId, changes, alsoTakes)`**: the shared mechanics of `upsertIntent` and `upsertOffline`.
  - It matches the order's row when its status is in `CONFIRMABLE_PAYMENT_STATUSES`, or when it matches one of the `alsoTakes` shapes.
  - It applies `setAndUnset(changes)`.
  - It sets `userId` only on insert, and only if one is given.

The repository itself, with `upsertIntent`, `upsertOffline` and the other methods, is defined in the part of the file past this excerpt.

## Relationships
- **`./model`**: supplies `paymentModel`, `applyPaymentTransform` and the `PaymentDocument`, `DisputeRecord`, `RefundRecord` and `RefundSettlement` types.
- **`./domain`** (index, plus `disputes` and `lifecycle`): supplies status sets and constants: `CONFIRMABLE_PAYMENT_STATUSES`, `SETTLEABLE_PAYMENT_STATUSES`, `REAPABLE_PAYMENT_STATUSES`, `REFUNDABLE_PAYMENT_STATUS`, `OPEN_REFUND_STATUSES`, `FINAL_REFUND_FAILURES`, `MANUAL_PROVIDER` and `openDisputeFilter`.
- **`@infrastructure/persistence/create-repository`**: provides `createRepository`, `toObjectId`, `withScope` and the `Repository` and `Wire` types.
- **`@infrastructure/persistence/search`**: provides pagination and sort helpers (`buildPaginatedMeta`, `normalizePagination`, `sortOf`, `DEFAULT_SORT`, `PaginatedMeta`).
- **`@infrastructure/persistence/conditional-status`**: `updateStatusIfIn`, imported as `conditionalStatus`, for guarded status transitions.
- **`@infrastructure/persistence/money-field`**: `stringifyDecimals`.
- **`@infrastructure/persistence/changes`**: `setAndUnset`.
- **`@infrastructure/persistence/mongo-errors`**: `isDuplicateKey`.
- **`@infrastructure/persistence/external-key-query`**: `EXTERNAL_KEY_QUERY` is imported.
- **`@infrastructure/persistence/report`**: the `ReportWindow` type.
- **`./providers/registry`**: `paymentProviderRegistry` is imported.
- **`@types`**: supplies `PaymentStatus`, `PaymentMethod`, `RefundStatus`, `RefundFailureReason` and `RefundReason`.
- The listed neighbors `src/infrastructure/adapters/logger.ts` and `src/modules/payments/services/announce.ts` are not used in the visible portion.

## Notes
- A duplicate-key collision on the `orderId` unique index is treated as a normal "already paid" answer (`null`), not an error.
- Aggregation results do not go through the model's transforms, so refund rows need `stringifyDecimals` (done in `aggregateRefundRows`).
- A `canceled` refund and a provider-`reversedAt` refund are excluded from retry. `claimableRefund` and `refusalMatch` encode this.
- A `pending` refund with a `providerRefundRef` is only ever re-read, never re-sent.
- `upsertConfirmable` with no `userId` writes no `userId` at all. This covers orders whose account has been erased.

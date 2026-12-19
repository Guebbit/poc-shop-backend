---
source: src/modules/payments/repository.ts
generated_at: 2026-12-19T11:56:15.346439+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/repository.ts

## Purpose
Data-access layer for the Payment collection. It builds the standard CRUD repository through the repository factory. On top of that it adds the lookups, the guarded write, the upserts, and the aggregation queries that the payments module needs, including refund, dispute and over-refund "attention" views and the sweep's stale-payment and claimable-refund filters. The `unique` index on `orderId` makes "one payment per order" a database guarantee, so the intent upsert is a single `findOneAndUpdate` with no read first. Per the module doc, the return type is written out by hand because Mongoose's generics are too large for TypeScript to infer at an export boundary (TS7056).

## Key elements
- `PaymentWire`: the search wire type, which is `Wire<PaymentDocument>` without `providerRef`. This matches what `applyPaymentTransform` omits.
- `PAYMENT_SORTABLE` / `PAYMENT_SEARCHABLE`: a declarative config for the staff list.
  - It covers sortable fields (`createdAt`, `amount`, `payBy`).
  - It covers filters by `orderId`, `method`, `provider`, `reference` and `transferReference`.
  - It covers an amount range and created/received date ranges.
  - `displayStatus` is deliberately left out, because `searchStaff` adds its own query for it.
- Exported result and row types:
  - `MixSums`: the payments mix, one row per method, provider and currency.
  - `RecordedDispute`: the result of `recordDispute`, with an `outcome` of `opened` or `updated`.
  - `RefundRow` and `RefundAttentionRow`
  - `OverRefundedRow`
  - `DisputeRow`
  - `AttentionPage<T>`
  - `RefundFilters`
  - `UpsertedPayment`: `{ payment, created }`.
- `refundMatch(filters)`: builds the `$match` conditions on `refunds.*` (status, reason, createdAt range) for the Refunds tab.
- `aggregatePayments`: a thin wrapper around `paymentModel.aggregate(...).exec()`.
- `claimableRefund(now, staleBefore)`: an `$elemMatch` body for refunds the sweep or a request may send now.
  - It matches `failed` refunds that are not final or canceled, have not been reversed, and whose retry delay has passed.
  - It also matches `pending` refunds with no `providerRefundRef` whose attempt is stale or was never stamped.
- `rereadableRefund(staleBefore)`: matches `pending` refunds that the provider already holds (they have a `providerRefundRef`), so the sweep re-reads them instead of re-sending.
- `REFUND_ROW_PROJECTION` and `aggregateRefundRows`: project refunds out of the `$unwind`, then run `stringifyDecimals` on each row to convert `Decimal128` amounts.
- `pageOf(base, sort, project, pagination)`: returns one page and its total from a single `$facet`, so the rows and the count never disagree.
- `staleInFlightFilter(updatedBefore)`: payments in a `SETTLEABLE_PAYMENT_STATUSES` status that hold a non-null `providerRef`. Their provider must be registered in the payment provider registry and must not be `manual`, and `updatedAt` must be at or before the cutoff. It is described as the filter behind `findStaleInFlight` (the sweep) and `countStaleInFlight` (the stuck-payments gauge).
- `OPEN_TRANSFER_ROW` / `CANCELED_TRANSFER_ROW`: filter fragments for unpaid manual bank-transfer rows and canceled transfer rows.
- `upsertOutcome(query)`: turns a `findOneAndUpdate` run with `includeResultMetadata` into `{ payment, created }`. A duplicate-key collision gives `null` rather than an error, because it means another writer inserted the order's row first.

## Relationships
- **`src/modules/payments/model.ts`**: supplies `paymentModel`, `applyPaymentTransform`, and the `DisputeRecord`, `PaymentDocument`, `RefundRecord` and `RefundSettlement` types.
- **`src/modules/payments/attention-queries.ts`**: supplies the pipeline stages, projections and sorts for disputes, over-refunds and refund attention, plus `RECONCILABLE`.
- **`src/modules/payments/domain/index.ts`**: supplies the status and refund constants (`SETTLEABLE_PAYMENT_STATUSES`, `FINAL_REFUND_FAILURES`, `MANUAL_PROVIDER`, `OPEN_REFUND_STATUSES`, and others) used in the filters.
- **`src/modules/payments/providers/registry.ts`**: `paymentProviderRegistry.names()` restricts the stale-in-flight filter to providers this process still has.
- **`src/infrastructure/persistence/create-repository.ts`**: provides `createRepository`, `toObjectId`, `withScope` and the `Repository`/`Wire` types.
- **`src/infrastructure/persistence/search.ts`**: provides pagination and sort helpers (`buildPaginatedMeta`, `normalizePagination`, `sortOf`, `DEFAULT_SORT`).
- **`src/infrastructure/persistence/money-field.ts`**: `stringifyDecimals`.
- **`src/infrastructure/persistence/mongo-errors.ts`**: `isDuplicateKey`.
- **`src/infrastructure/persistence/conditional-status.ts`**: `updateStatusIfIn`, imported as `conditionalStatus`.
- **`src/infrastructure/persistence/external-key-query.ts`**: `EXTERNAL_KEY_QUERY`.
- **`src/infrastructure/persistence/changes.ts`**: `setAndUnset`.
- **`src/infrastructure/persistence/report.ts`**: the `ReportWindow` type.
- **`@types`**: the `PaymentStatus`, `PaymentMethod`, `PaymentAttentionKind`, `RefundStatus`, `RefundFailureReason` and `RefundReason` enums and types.
- `src/modules/payments/metrics.ts`, `src/modules/payments/domain/lifecycle.ts` and `src/infrastructure/adapters/logger.ts` are graph neighbors. The visible part of this file does not show how they are used.

## Notes
- Aggregations bypass Mongoose's casting, so stored `Decimal128` amounts have to be converted explicitly with `stringifyDecimals`. `aggregateRefundRows` and `pageOf` both do this.
- `claimableRefund` treats canceled and reversed refunds as closed for good, and treats a `pending` refund that already has a `providerRefundRef` as one to re-read, never to re-send.
- `staleInFlightFilter` excludes unregistered providers on purpose. Otherwise their payments would sit at the head of the sweep's line forever.
- A transfer in `canceled` status can be taken over only by an operator recording a late transfer, never by a card.

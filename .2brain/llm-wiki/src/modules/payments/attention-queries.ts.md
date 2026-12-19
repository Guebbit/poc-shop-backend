---
source: src/modules/payments/attention-queries.ts
source_sha256: dec4192fc924c731555c1b50f34cc638dd0767284fee7d964e73433b1565d01a
context_sha256: 4580265af50d1b3c0fd5471022c1ea0e62e99227ca4b7548b79fd354415ae4e2
generated_at: 2026-12-19T11:51:38.529181+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/attention-queries.ts

## Purpose
Holds the MongoDB aggregation stages behind each kind of the staff "attention list" for payments. A page of results and its total are built from the same filter, so nothing is cut after a limit. Where the domain answers a question per record (`exceedsRemaining`, `isReconcilable`), this file restates it as an aggregation expression over the stored amounts. The module docs say integration tests pin the two readings together.

## Key elements
- `RefundAttentionKind`: the `PaymentAttentionKind` values backed by one open refund record. It excludes `over_refunded` and `dispute_needs_response`.
- `refundAttentionStages(kind, openBefore)`: builds the pipeline for one refund-backed kind, giving one row per refund and no ordering.
  - It first matches on provider. `manual_refund_owed` uses `MANUAL_PROVIDER`, and every other kind uses `$ne MANUAL_PROVIDER`.
  - It then matches open `refunds.status`, adds `_moved` via `WITH_MOVED`, and runs `$unwind: '$refunds'`.
  - A second `$match` applies kind-specific filters. `stale_refund` adds `createdAt <= openBefore`. `refund_exceeds_remaining` uses `exceedsRemaining`. `stale_refund` and `refused_refund` exclude refunds that would show as exceeding.
- `refundAttentionSort(kind)`: sorts oldest first by `refunds.reversedAt` for `reversed_refund` and by `refunds.createdAt` otherwise. Ties break on `refunds._id`, then `_id`.
- `refundAttentionProject(kind)`: projects `paymentId`, `orderId`, `provider` and `refund`. `refund_exceeds_remaining` also gets `exceedsBy`.
- `RECONCILABLE`: the `$expr` form of the domain's `isReconcilable`. It is true when `$amountRefunded > $amount` and either `$reconciledAmount` is missing or it is less than the excess. It is exported.
- `OVER_REFUNDED_STAGES`, `OVER_REFUNDED_SORT`, `OVER_REFUNDED_PROJECT`: payments refunded past what was paid and not reconciled.
  - A non-manual payment that holds an open refund shown as exceeding is excluded, because that payment shows the refund instead.
  - `since` is the latest settled refund's `settledAt`, falling back to `createdAt`.
  - Rows sort by `since` ascending.
- `DISPUTE_STAGES`, `DISPUTE_SORT`, `DISPUTE_PROJECT`: one row per dispute in `needs_response`, oldest `openedAt` first. The projection keeps `refunds` so a reader can see how much was already given back.
- Internal helpers:
  - `refusalMatch`: filters the refusal states `final`, `not-final` and `reversed`.
  - `REFUSAL_OF`: maps each kind to its refusal filter.
  - `openRefund`, `movedRefund`, `exceedsRemaining`, `withRefund`: expression builders over a refund expression.
  - `WITH_MOVED`: an `$addFields` stage that sets `_moved` to the sum of the amounts of refunds that moved.
  - `refundedPastPaid` and `EXCESS`: shared expressions for the refunded-past-paid test and the excess amount.

## Relationships
- `src/modules/payments/domain/index.ts`: supplies `FINAL_REFUND_FAILURES`, `MANUAL_PROVIDER` and `OPEN_REFUND_STATUSES` (imported from `./domain`). The file's aggregation expressions mirror domain predicates (`isOpenRefund`, `mayHaveMoved`, `exceedsRemaining`, `isReconcilable`) as named in its comments.
- `src/modules/payments/domain/lifecycle.ts`: a graph neighbor, but this file shows no direct import from it.
- `src/types/index.ts` (imported as `@types`): supplies the `DisputeStatus`, `PaymentAttentionKind`, `RefundFailureReason` and `RefundStatus` enums.
- `src/modules/payments/repository.ts`: a graph neighbor. The file doesn't show how the repository uses these stages. The exports are shaped as stages, sort and project parts meant to be composed into a pipeline.

## Notes
- The pipelines run on the payment collection and use `$unwind` on `refunds` or `disputes`. Each begins with a `$match` on `refunds.status` or `disputes.status`, so an index can serve the scan. The comments call these the compound index on `refunds.status` and the `disputes.status` index.
- `refundAttentionStages` only works with `exceedsRemaining` after `WITH_MOVED` has added `_moved`. Don't drop that stage for the `exceeding` and `dedupe` kinds.
- A refund with `failureReason` `canceled` is never reported, whatever the kind. In `refusalMatch`, the `not-final` branch replaces the caller's own canceled filter, so it excludes `canceled` again itself.
- A refund the provider reported failed before it settled (`reversedAt` set without `reversedAfterSettling`) counts as a final refusal. One reversed after settling is `reversed_refund`.
- The manual-provider reads (`manual_refund_owed`) leave out refunds that have `reversedAt`.
- Sorting adds `_id` tiebreakers so paging is deterministic.

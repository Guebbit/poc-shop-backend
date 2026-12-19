---
source: src/modules/payments/services/list.ts
source_sha256: d10a96977e66eb065e6356dd87e1c4a92197112d6367cfcc238572289aa77aa1
context_sha256: a87fd0429f2c102c225b7e66b4c765a14408e0a558974c7cad9a87c7d6ab5443
generated_at: 2026-12-19T11:57:51.622247+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/list.ts

## Purpose
Staff-facing read services behind the Payments page: a filtered payment list, a list of refunds across all payments, and the "needs attention" queue. All three are `display:Payment` routes, so rows include provider ids. It maps repository rows into API view types.

## Key elements
- `listPayments(filters, authContext?)`: returns a page of payments with order number and email attached. It canonicalises `transferReference` with `parseReference`. An invalid code returns an empty page without querying. It builds label filters from `displayStatus` and `disputed`, and calls `paymentRepository.searchStaff` with `callerScope(authContext)`. It then batch-loads orders with `orderService.findManyByIds`.
- `staffRow`: wraps `withActions(payment, undefined, authContext)` and adds `orderNumber` and `email` when the order is known.
- `listRefunds(filters)`: calls `paymentRepository.searchRefunds` and maps each row with `refundRow` into a `RefundListItem`. Dates are ISO strings and optional fields are included only when set.
- `listAttention(kind, pagination)`: returns one page of one `PaymentAttentionKind`, oldest first, with that kind's total. Each kind has its own repository source:
  - `over_refunded` uses `pageOverRefunded`.
  - `dispute_needs_response` uses `pageDisputes`.
  - `refund_exceeds_remaining` uses `pageRefundAttention` with `exceedingRow`.
  - Any other kind uses `pageRefundAttention` with `refundAttention`.
- `attentionCounts()`: returns a count for every `PaymentAttentionKind`, with zeros included, via `countAttention`. The doc comment says the navigation badge is their sum.
- Row mappers (private):
  - `refundAttention`: builds a row from an open refund.
  - `exceedingRow`: adds `exceedsBy` to a `refundAttention` row.
  - `overRefundedRow`: builds a payment-level row.
  - `disputeRow`: builds a dispute row, with `dueBy` and `alreadyRefunded` when applicable.
  - `dueByOf`: adds `refundDueBy` and `refundDueRule` when the refund has a legal deadline.
  - `refundedForGood`: sums succeeded, non-reversed refunds.
- `staleCutoff()`: `now` minus `paymentAttentionMinutes()` minutes. Refunds open since before this are treated as stale.

## Relationships
- `../repository`: the only data source. It supplies search, paging and count methods and the row types (`RefundRow`, `DisputeRow`, `OverRefundedRow`, `RefundAttentionRow`, `AttentionPage`, `RefundFilters`).
- `../domain`: provides `parseReference`, `displayStatusFilter`, `openDisputeFilter`, `refundDueBy` and `refundedPastPaidBy`.
- `../config`: `paymentAttentionMinutes` sets the stale-refund threshold.
- `../model`: `PaymentDocument` and `RefundRecord` types.
- `./scope` (`callerScope`) restricts the staff search to the caller's scope. `./view` (`withActions`) supplies each row's `actions`.
- `@modules/orders`: the orders module is asked once per page for order numbers and emails.
- `@infrastructure/persistence/search`: `normalizePagination`, `buildPaginatedMeta` and the pagination types.
- `@domain-primitives/money` and `@domain-primitives/time`: decimal and minor-unit conversion and arithmetic, and `MINUTE_MS`.

## Notes
- A `transferReference` that is not a valid RF reference gives an empty page, not an error. The code comments say this deliberately avoids hinting that a nearly right code was close.
- Rows from `listPayments` do not read order documents. `pay` stays false, so `actions.refund` matches the order page's panel.
- A `reversed_refund` row uses `reversedAt` as `since`. Other refund rows use `createdAt`.
- `over_refunded` rows describe the payment, not a single refund. They carry no `refundId`.
- The attention list pages each kind from its own source, so pagination and totals are exact. Nothing is cut after a limit.

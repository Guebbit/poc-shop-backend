---
source: src/modules/payments/services/disputes.ts
source_sha256: 0f14e384598be98ee30306787804118d516210ba4b220d6f72f61a773a0df488
context_sha256: cc44cf43bce0c5a452f8a8f73ef49acabd126df94956a7be14c5f054690ee991
generated_at: 2026-12-15T06:27:00.709318+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/disputes.ts

## Purpose
Applies provider dispute reports to a payment. A delivery carrying a dispute's state is stored on the payment, written to the order timeline, and announced through the outbox, all in one transaction. The dispute state is taken from the verified delivery body, not fetched from the provider. Ordering uses the stored `observedAt`, not arrival order. A dispute is not a refund: it never touches `amountRefunded`, the order status or a credit note.

## Key elements
- `applyDisputeDelivery(payment, report)` (exported): converts the report with `recordOf`, stores it with `storeDispute`, then logs either "applied" or "stale; ignored".
- `disputeStanding(paymentId)` (exported): reads the payment with `findByIdScoped` and returns `{ open, currency }`, or `undefined` if the payment is missing. `open` comes from `hasOpenDispute`, so inquiries count as open.
- `recordOf`: turns a `ProviderDisputeState` into a `DisputeRecord`. It parses dates, sets both `openedAt` and `observedAt` to the report's `observedAt`, and adds `closedAt` for the statuses in `CLOSED_DISPUTE_STATUSES` (won, lost, accepted, closed).
- `storeDispute`: runs inside `announceInTransaction`. It calls `paymentRepository.recordDispute`, then `appendRows`, then `owedAfter`. It returns the `RecordedDispute`, or `null` if the report was stale or repeated.
- `timelineTypes` / `appendRows`: write `dispute_opened` for a first report and `dispute_closed` when the dispute newly reads closed. Rows are written one after another, because a session can't take parallel operations.
- `owedAfter` / `owedOf` / `flipsToWon`: work out which refunds the write left owed again. This only runs when the dispute newly closed or flipped from the bank keeping money to not keeping it (a late win). The payment is re-read inside the transaction. A flip combines `refundsOwedAfterWin` with `refundsOwedAfterDispute`, marking the latter `followsFlip: true`.
- `announcementsOf` / `payloadOf`: build the outbox announcements. The first is the `PAYMENT_DISPUTE_OPENED` or `PAYMENT_DISPUTE_UPDATED` event. After it comes one `PAYMENT_REFUND_OWED_AFTER_DISPUTE` event per owed refund, each as its own outbox row. All use the order id as `aggregateId`.

## Relationships
- `../repository` (`paymentRepository`): `recordDispute` does the stale-aware write, `findByOrderId` re-reads the payment in the session, and `findByIdScoped` backs `disputeStanding`.
- `../domain` (`disputes.ts`, `dispute-end.ts` via the index): the predicates and refund calculations `isOpenDispute`, `hasOpenDispute`, `bankKeptMoney`, `refundsOwedAfterDispute` and `refundsOwedAfterWin`. It also takes the `RefundOwedAfterDispute` type from there.
- `../events`: provides the event names and the `DisputeEventPayload` type.
- `../model`: provides the `DisputeRecord` and `PaymentDocument` types.
- `../providers`: provides the `ProviderDisputeState` input type.
- `@kernel/outbox`: `announceInTransaction` and `OutboxAnnouncement` give transactional event publishing.
- `@modules/orders`: the file calls `orderService` from here to append the staff timeline rows.
- `@domain-primitives/money`: `padDecimal` formats amounts for events and timeline data.
- `@infrastructure/adapters/logger`: logs the outcome of each applied delivery.
- `@types`: provides the `DisputeStatus` enum.

## Notes
- A stale or repeated report produces no write, no timeline rows and no events.
- A report in a different currency than the payment's is stored like any other. Only the refund arithmetic skips it (see `lostToChargebacks`), and staff check its amount in the provider's dashboard.
- A late win (closed to closed) adds no timeline row.
- The logging block is wrapped in `Stryker disable/restore` mutation-testing comments.
- Further docs: `docs/modules/payments.md#disputes`.

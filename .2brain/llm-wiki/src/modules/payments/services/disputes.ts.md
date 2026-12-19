---
source: src/modules/payments/services/disputes.ts
generated_at: 2026-12-19T11:57:03.544303+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/disputes.ts

## Purpose
Handles provider-reported disputes (chargebacks and inquiries) for a payment. A verified delivery carrying a dispute's state is stored on the payment and announced through the outbox. The provider's word comes from the verified body, and ordering uses the stored `observedAt`, not arrival order. A dispute is not a refund. It never touches `amountRefunded`, the order's status or a credit note. It does change what a refund may do, via `src/modules/payments/domain/disputes.ts`.

## Key elements
- `applyDisputeDelivery(payment, report)` (exported): converts the report to a record, stores it, then logs whether it was applied or stale and ignored.
- `disputeStanding(paymentId)` (exported): reads the payment with no caller scope. It returns `{ open, currency }`, or `undefined` if the payment is missing. `open` is true if any dispute is still open, inquiries included.
- `storeDispute`: in one `announceInTransaction`, it records the dispute, appends timeline rows, works out refunds that are owed again, and builds the outbox announcements. It returns `null` for a stale or repeated report.
- `recordOf`: turns the provider's ISO-string report into a `DisputeRecord`. Both `openedAt` and `observedAt` are set from `report.observedAt`. `closedAt` is stamped for `won`, `lost`, `accepted` and `closed` (`CLOSED_DISPUTE_STATUSES`).
- `timelineTypes` and `appendRows`: add `dispute_opened` for a first report. They add `dispute_closed` when the dispute now reads closed and did not before. A late win (closed to closed) adds no row. Rows are appended one at a time on the same session.
- `owedAfter`, `owedOf` and `flipsToWon`: decide which refunds are owed again. This only happens when the dispute newly closed or flipped from lost to won (bank kept money, now does not). They re-read the payment inside the transaction. A flip combines `refundsOwedAfterWin` with `refundsOwedAfterDispute`, and the latter are marked `followsFlip: true`.
- `announcementsOf` and `payloadOf`: build the outbox announcements. The first is `PAYMENT_DISPUTE_OPENED` or `PAYMENT_DISPUTE_UPDATED`, depending on whether the outcome was `opened`. After it comes one `PAYMENT_REFUND_OWED_AFTER_DISPUTE` announcement per owed refund. Each announcement is its own row, aggregated by order id, with amounts formatted by `padDecimal`.

## Relationships
- `src/modules/payments/repository.ts`: `paymentRepository.recordDispute` does the ordered write. `findByOrderId` is used for the in-transaction re-read, and `findByIdScoped` for `disputeStanding`. `RecordedDispute` carries `outcome` and `previous`.
- `src/modules/payments/domain/index.ts` (re-exporting `dispute-end.ts` and `disputes.ts`): supplies `isOpenDispute`, `hasOpenDispute`, `bankKeptMoney`, `otherCurrencyKept`, `refundsOwedAfterDispute`, `refundsOwedAfterWin` and the `RefundOwedAfterDispute` type.
- `src/modules/payments/events.ts`: dispute event names and `DisputeEventPayload`.
- `src/modules/payments/model.ts` and `src/modules/payments/providers/index.ts`: `DisputeRecord`, `PaymentDocument` and `ProviderDisputeState`.
- `src/kernel/outbox.ts`: `announceInTransaction` and `OutboxAnnouncement`.
- `src/modules/orders/index.ts`: `orderService.appendTimeline` writes the staff timeline rows.
- `src/domain-primitives/money.ts`: `padDecimal`.
- `src/infrastructure/adapters/logger.ts`: logging.
- `src/types/index.ts`: `DisputeStatus`.

## Notes
- A stale or repeated report matches no write, so it announces nothing and only logs.
- A report in a different currency from the payment's is stored like any other. Only the refund arithmetic skips it (see `lostToChargebacks`), so staff check its amount in the provider's dashboard.
- The `otherCurrencyKept` import suggests a helper for that case, but its use is in the part of the file past the shown portion.
- The `Stryker disable` comments around the logging call exclude it from mutation testing.

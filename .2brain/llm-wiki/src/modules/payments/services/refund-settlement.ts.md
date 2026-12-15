---
source: src/modules/payments/services/refund-settlement.ts
source_sha256: c7f255e1394a915323644fc73409957eee858eb72560036a3cbdc80d024133cd
context_sha256: b9584857c6ae93c8c1d6560454a0db13f1720e5d7a9dd3445369b9913413812b
generated_at: 2026-12-14T13:42:36.797106+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/refund-settlement.ts

## Purpose
Defines how a refund record ends. Either it settles as `succeeded`, which stamps the order and writes `payment.refunded` to the outbox. Or the provider's refusal is recorded. It was split out of `refunds.ts` so that the flows that send refunds (`./refunds.ts`) and the flows that reach a record from the provider's side (`./refund-sync.ts`) can share these writes without importing each other.

## Key elements
- `refundRow(refund)`: builds the order-timeline row data (refund id, padded amount, currency, closed reason code). It never includes the provider's wording.
- `isFullyRefunded(payment)`: true when `remainingOf(payment) <= 0` and no refund is still open. The `<=` allows for outside refunds that push the total past what was paid.
- `announceRefund(payment, refund, context, outcome, byHand)`: logs a line and calls `recordAudit`. The audit action is `ADMIN_PAYMENT_REFUND_SETTLED_BY_HAND` or `ADMIN_PAYMENT_REFUNDED`, and the metadata includes `ownOrderFlag`. It does not write the `payment.refunded` event.
- `refundedPayload(payment, refund)`: builds the `payment.refunded` payload. It includes `returnId` and goods lines with shipping when present, and `full` is true when the refund amount equals the payment amount in minor units. It is built the same way for the corrupted-row `failure` case.
- `stampOrder(payment, session)`: marks the order's payment status as `refunded` or `partially_refunded`, inside the settlement's transaction.
- `writeSettlement` (private): inside a session, calls `paymentRepository.settleRefund`. If the record was still open, it then stamps the order and appends a `refund_settled` timeline entry. Otherwise it returns `null`.
- `refundedAnnouncement` (private): builds the outbox announcement for the settlement, with the order id as `aggregateId`.
- `settleWithin(payment, refund, fields, session, actor?)`: settles inside a caller-owned transaction through `announceWithin`. The caller must nudge the outbox after commit.
- `settleRefund(payment, refund, fields, context, outcome='success')`: settles in its own transaction through `announceInTransaction`. If it settled, it then calls `announceRefund`. It returns `null` when another caller settled the refund first.
- `isNewFailure` (private): true for the first attempt, or when the failure reason differs from the last one.
- `failedPayload` (private): builds the `payment.refund_failed` payload (reason, `final` flag).
- `recordRefundFailure(payment, refund, failureReason)`: marks the record `failed` and counts the attempt. When `isNewFailure` is true, it adds a timeline row and announces `payment.refund_failed`, all in one transaction. Only the current attempt can fail the record. The visible part of the file ends partway through this function.

## Relationships
- **Orders** (`src/modules/orders/index.ts`): the file calls the orders service to stamp the order's payment status and append timeline entries with the settlement's session, and uses `ownOrderFlag` for audit metadata.
- **Payments internals**: uses `paymentRepository` (`settleRefund`, `failRefund`), the domain helpers (`isOpenRefund`, `remainingOf`, `isFinalFailure`, `nextRefundAttemptAt`, `OPEN_REFUND_STATUSES`), `paymentsAuditActions` from `../audit`, `paymentEffectRetryMinutes` from `../config`, the event names in `../events`, and the `PaymentDocument`, `RefundRecord` and `RefundSettlement` types from `../model`.
- **Kernel**: `announceInTransaction` and `announceWithin` from `@kernel/outbox` write the events atomically with the settlement. `DomainEventMap` from `@kernel/events` types the payloads.
- **Infrastructure**: `logger` for log lines and `recordAudit` for audit rows.
- **Money**: `padDecimal` and `toMinorUnits` from `@domain-primitives/money` format amounts and compare them.
- **Downstream consumers** (per the comments): `invoicing` issues a credit note from the refunded event, and `webhooks` fans it out.

## Notes
- The conditional write in `paymentRepository.settleRefund` is what makes settlement idempotent. A sweep racing a request gets `null`, so the announcement fires once.
- The refunded-event outbox row and the order stamp commit with the settlement or not at all. Nothing later repairs a missed stamp.
- Audit happens only when a `CallerContext` is present, which means an admin request.
- `outcome: 'failure'` means the status moved but no money actually went back. A credit note is still owed, so the event is still emitted.
- Timeline rows for refusals are deduplicated. The sweep retries every few minutes, and a row for each retry would bury the other entries.

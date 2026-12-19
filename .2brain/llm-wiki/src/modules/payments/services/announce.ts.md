---
source: src/modules/payments/services/announce.ts
source_sha256: 73097ab29624e2e7980c9f8d16d9d61884033824cdeb8cf30ca0736963a9b577
context_sha256: e0e21399798c7cf93c0d80dd74f101bb818a35e389d85b05df143fb198b01ace
generated_at: 2026-12-19T11:56:46.566038+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/announce.ts

## Purpose
Handles announcing a declined payment. It moves a payment to `declined` and writes the `PAYMENT_FAILED` event through the transactional outbox in the same transaction as the status change. The `PAYMENT_SUCCEEDED` counterpart is written by `./settlement.ts` inside the settlement's own transaction.

## Key elements
- `recordDecline(orderId, extra, newAttempt = false)` is the file's only export. It returns `Promise<PaymentDocument | null>`.
  - It runs inside `announceInTransaction`. It calls `paymentRepository.updateStatusIfIn(...)` to move the payment to `declined`, passing `extra` (e.g. the card's last four digits) and the session.
  - When the update succeeds, it appends a `payment_declined` timeline entry to the order via `orderService.appendTimeline`. The entry holds only `paymentId` (ids only, not the provider's wording), and it uses the same session.
  - It then emits a `PAYMENT_FAILED` outbox event with payload `{ paymentId, orderId }` and `aggregateId: orderId`.
  - It returns the updated payment, or `null` when the call did not move it. A `null` result means no timeline row and no event.
  - `newAttempt` controls which source statuses are allowed:
    - `true` allows every status in `SETTLEABLE_PAYMENT_STATUSES`, including `declined`. A confirm is itself an attempt, so a second declined card counts as a new decline.
    - `false` removes `declined` from the allowed set. Observers such as a webhook or sync therefore cannot re-announce a decline that is already recorded. Stripe sends two events for one decline, and a poll repeats it.

## Relationships
- `src/kernel/outbox.ts` provides `announceInTransaction`, which supplies the session and commits the event row with the status write.
- `src/modules/orders` (`orderService`) provides `appendTimeline`, called with the shared session.
- `src/modules/payments/events.ts` provides the `PAYMENT_FAILED` event name.
- `src/modules/payments/domain` provides `SETTLEABLE_PAYMENT_STATUSES`, the set of statuses a payment can be declined from.
- `src/modules/payments/repository.ts` provides `paymentRepository`, whose conditional status update (`updateStatusIfIn`) performs the move to `declined`.
- `src/modules/payments/model.ts` provides the `PaymentDocument` type.
- The integration tests `announce.test.ts` and `timeline.test.ts` are listed as graph neighbors of this file.

## Notes
- Atomicity matters here. A decline that lost its race is never announced, and one that landed always is. A redelivered decline must not tell `webhooks` the attempt happened twice.
- Callers must set `newAttempt` correctly. Only the confirm path should pass `true`. Reports that merely observe the provider should leave it `false`.
- The module doc says `PAYMENT_SUCCEEDED` is written by `./settlement.ts` in the settlement's own transaction.
- More background is in `docs/understand/outbox.md#using-it`.

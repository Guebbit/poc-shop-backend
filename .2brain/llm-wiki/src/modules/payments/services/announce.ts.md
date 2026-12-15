---
source: src/modules/payments/services/announce.ts
source_sha256: 73097ab29624e2e7980c9f8d16d9d61884033824cdeb8cf30ca0736963a9b577
context_sha256: 69e2b17c0ad64d8aea837224a5c8f78ccbf0715c399b03c996b4ca6c62cc7989
generated_at: 2026-12-15T06:26:43.609091+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/announce.ts

## Purpose
Announces a declined payment. It moves a payment to `declined` and writes the `PAYMENT_FAILED` event through the transactional outbox in the same transaction as the status change. The module comment says `PAYMENT_SUCCEEDED` is not handled here. `./settlement.ts` writes it inside the settlement's own transaction.

## Key elements
- **`recordDecline(orderId, extra, newAttempt = false)`** is the only export. It returns `Promise<PaymentDocument | null>`.
  - It runs inside `announceInTransaction`.
  - It calls `paymentRepository.updateStatusIfIn(orderId, allowedFrom, 'declined', extra, session)`.
  - If the payment moved, it appends a `payment_declined` timeline entry to the order. The entry's data is `{ paymentId }` only, so the provider's wording is not copied. It uses the same session.
  - It then emits `PAYMENT_FAILED` with payload `{ paymentId, orderId }` and `aggregateId: orderId`.
  - It resolves to the updated payment, or `null` if the call did not move it. The `null` case writes no timeline row and no event.
- **`extra`** is a `Partial<PaymentDocument>` applied with the status change, for example the card's last four digits.
- **`newAttempt`** sets which statuses the move may start from:
  - `true` is for a confirm, which is itself an attempt. The allowed set is all of `SETTLEABLE_PAYMENT_STATUSES`, so an already-`declined` payment can be declined again.
  - `false` is for observers such as a webhook or sync. `declined` is filtered out of the set, so a repeat report of a decline already recorded does nothing.

## Relationships
- `src/kernel/outbox.ts`: provides `announceInTransaction`, which supplies the `session` and writes the event row atomically with the status write.
- `src/modules/payments/repository.ts`: exports `paymentRepository`, whose `updateStatusIfIn` method does the conditional status update.
- `src/modules/payments/domain/index.ts`: supplies `SETTLEABLE_PAYMENT_STATUSES`. `src/modules/payments/domain/lifecycle.ts` is also a graph neighbor, but this file does not import it directly.
- `src/modules/payments/events.ts`: supplies the `PAYMENT_FAILED` event name.
- `src/modules/payments/model.ts`: supplies the `PaymentDocument` type, used as a type import only.
- `src/modules/orders/index.ts`: exports `orderService`, whose `appendTimeline` method adds the timeline row in the decline's transaction. `src/modules/orders/services/index.ts` is also a graph neighbor, but this file does not import it directly.
- `src/modules/payments/tests/integration/announce.test.ts` and `src/modules/payments/tests/integration/timeline.test.ts` are listed as neighbors. Their contents are not shown.

## Notes
- Stripe sends two events for one decline, and a poll repeats it. The `newAttempt = false` default stops these duplicates from announcing the decline twice. A redelivered decline must not tell `webhooks` the attempt happened twice.
- Because the event, the timeline row and the status change share one transaction, a decline that lost its race leaves no event and no timeline entry.
- Only confirm-type callers should pass `newAttempt = true`.
- The module doc points to `docs/understand/outbox.md#using-it`.

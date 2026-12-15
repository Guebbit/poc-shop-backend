---
source: src/modules/shop-tasks/services/tasks.ts
source_sha256: 858ceeb26a70a2dd46bfbfcc4cdd296012809a3ab069224c01a4d5146bbacd87
context_sha256: 40ce06f8b3ddd9c8c862b84828683a0558e3e1e9cb33bd9105c628e7396fd3fc
generated_at: 2026-12-14T14:11:15.655898+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/tasks.ts

## Purpose
Maps payment, stock and delivery domain events to staff to-dos for the shop. Each event opens (or touches) one task per situation, and the event that ends the situation clears it. The generic tasks engine (`taskService.openSystemTask` / `clearSystemTasks`) does the writing and deduplication. This file only decides which event is which situation, and which staff screen does the work.

## Key elements
- `shopTasks`: the exported object of event handlers that `module.ts` subscribes. Each takes the event payload, and most also take `DomainEventMeta`. The visible handlers are:
  - `onRefundOwedByHand`: opens a refund-owed to-do for money that must be sent outside the app.
  - `onRefundFailed`: acts only on a `final` refusal. It is skipped if an open dispute's to-do already carries a `disputed` refusal. Otherwise it opens a refund-refused to-do, due at the legal deadline or else the attention window.
  - `onRefundReversed`: opens a refund-reversed to-do, using the same dispute-carried check and due-date logic as `onRefundFailed`.
  - `onRefundClosed`: clears `manual_refund_owed`, `refund_refused` and `refund_reversed` tasks linked to the refund.
  - `onAmountMismatch`: opens an amount-mismatch to-do that staff close themselves.
  - `onRefundUnrecorded`: opens a refund-unrecorded to-do. Nothing closes it by event, so staff close it.
  - `onReturnRefundShort`: opens a to-do linked to the return's staff page.
  - `onReturnClosedByHand`: clears `return_refund_short` tasks for the return.
  - `onDispute`: handles `payment.dispute_opened` and `payment.dispute_updated`, with one to-do per stage (`dispute`, then `dispute_awaiting_bank`, closed on a decision). Its body is not shown here.
- `open`: local helper that adds a `work` link to a `ShopOpening` and passes it to `taskService.openSystemTask`. The event's `meta.eventId` makes a redelivery a no-op.
- `guarded`: logs a handler failure and rethrows it, so the outbox redelivers instead of losing the task.
- `attentionDueAt(now)`: the due date for situations with no legal clock, using `paymentAttentionMinutes()`.
- `afterDisputeDueAt(due, now)`: due date for refunds a dispute held back. It is never already past. The legal day is used only if it is still ahead and sooner than the attention window.
- `legalDeadlineOf(due)`: turns a `RefundDue` into a `LegalDeadline` (rule plus day in the shop's timezone).
- `disputeTaskCarries(payload)`: true when the refund is `disputed` and `paymentService.disputeStanding` reports an open dispute.
- `disputeEndedNote(payload)`: closing note for a dispute to-do. It adds a warning when `paymentService.keptInOtherCurrencyOn` reports a dispute in a different currency, because the app never subtracted that amount.
- `orderWork(orderId)`, `ORDER_LINK`, `PAYMENTS_ATTENTION_WORK`, `HELD_ACCOUNTS_WORK`: build the staff-screen links that become each task's `work`.

## Relationships
- `src/modules/shop-tasks/domain/openings.ts`: supplies the `*Opening` builders (such as `refundOwedOpening`, `disputeOpening`, `accountReviewOpening`), plus the `ShopOpening` and `LegalDeadline` types. This file calls them and hands the result to the tasks engine.
- `src/modules/payments/index.ts`: supplies `paymentService` (dispute standing, legal refund deadlines, other-currency check), `paymentAttentionMinutes` and the `RefundDue` type.
- `src/modules/shop/index.ts`: `shopTimezone` is used in `legalDeadlineOf` to compute the legal day on the shop's calendar. `shopCountry` is imported, but the visible code does not use it.
- `src/modules/shop-tasks/staff-routing.ts` (`PAGES`): staff screen paths such as `salesPayments`, `heldAccounts` and `return`.
- `src/infrastructure/http/frontend-link.ts` (`ownLinkRows`, `linkTemplate`, `fillPath`): resolves the order and return links.
- `src/kernel/events.ts`: the `DomainEventMap` and `DomainEventMeta` types for handler payloads.
- `src/domain-primitives/time.ts`: `MINUTE_MS` and `dayInZone`.
- `src/infrastructure/adapters/logger.ts`: used by `guarded` to log failures.

## Notes
- Handlers propagate errors after logging. A missed open is a lost task, so the outbox must redeliver.
- Some situations are closed by staff rather than by an event (`amount_mismatch`, `refund_unrecorded`). `refund_unrecorded` stays open because the import's `payment.refunded` names a new record that the to-do does not link to.
- `disputed` refund failures and reversals are deferred to an open dispute's to-do, and open their own only when no dispute is open.
- `onReturnRefundShort` keeps its original figures, because there is one open to-do per return.

---
source: src/modules/shop-tasks/services/tasks.ts
source_sha256: 28b72e0e951b792d272abe76308a5ab44d7781e327f28023d641c481d74f49fe
context_sha256: 40ce06f8b3ddd9c8c862b84828683a0558e3e1e9cb33bd9105c628e7396fd3fc
generated_at: 2026-12-19T12:10:12.538532+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/tasks.ts

## Purpose
Maps payment, stock and delivery events to the shop's staff to-dos. Each event opens (or touches) one task per situation, and the event that ends the situation clears it. The file only decides which event is which situation and which staff screen does the work. The writing and deduplication are done by the tasks engine (`taskService.openSystemTask` / `clearSystemTasks`).

## Key elements
- `shopTasks`: exported object of event handlers, which `module.ts` subscribes. Each handler takes the event payload, and most also take the delivery `meta`. The visible handlers are:
  - `onRefundOwedByHand`: opens a refund-owed to-do for money to send outside the app.
  - `onRefundFailed`: acts only when `payload.final` is true. It skips the refund if an open dispute's to-do already carries a `disputed` failure. Otherwise it opens a "refund refused" to-do, due at the legal deadline if there is one.
  - `onRefundReversed`: opens a to-do when a settled refund came back from the bank, using the same dispute check and due-date logic.
  - `onRefundClosed`: clears the `manual_refund_owed`, `refund_refused` and `refund_reversed` tasks linked to the refund id. It handles `payment.refunded` and `payment.refund_canceled`.
  - `onAmountMismatch`: opens a to-do on the sales payments page. Staff close it themselves.
  - `onRefundUnrecorded`: opens a to-do on the payments attention tab. Staff close it themselves, and no event closes it.
  - `onReturnRefundShort`: opens a to-do linked to the return's staff page, with one open to-do per return.
  - `onReturnClosedByHand`: clears `return_refund_short` for the return.
  - `onDispute`: handles `payment.dispute_opened` and `payment.dispute_updated`, with one to-do per stage. While proof is owed it is a `dispute`. After the proof is sent it becomes `dispute_awaiting_bank`, and a decision closes whichever is open. The rest of the file, including any further handlers, is not shown here.
- `open`: private helper that passes a `ShopOpening` plus a `work` link to `taskService.openSystemTask`. It takes optional `replaceOpen` options, and the event's `eventId` makes a redelivery a no-op.
- `guarded`: logs a handler failure and rethrows it, so the outbox redelivers. A missed open would be a lost task.
- `attentionDueAt(now)`: due date for situations with no legal clock, computed as now plus `paymentAttentionMinutes()`.
- `afterDisputeDueAt`: due date for a refund the dispute held back. It is never already past. The legal deadline is used only while it is still ahead and sooner than the attention window.
- `legalDeadlineOf`: turns a stamped refund deadline into `{ rule, day }`, with the day in the shop's timezone.
- `disputeTaskCarries`: true when the failure reason is `disputed` and the payment's dispute is still open.
- `disputeEndedNote`: builds the closing text for a dispute to-do. It adds a warning when the bank kept money in a different currency than the payment's.
- `orderWork`, `ORDER_LINK`, `PAYMENTS_ATTENTION_WORK`, `HELD_ACCOUNTS_WORK`: link helpers and constants for the staff screens.

## Relationships
- `../domain/openings`: supplies the `*Opening` builders (such as `refundOwedOpening` and `amountMismatchOpening`) and the `ShopOpening` and `LegalDeadline` types. This file feeds them payloads and due dates.
- `../staff-routing`: provides `PAGES`, the staff screen paths used as each to-do's `work` link.
- `@modules/tasks` (`taskService`): does the actual opening and clearing of tasks.
- `@modules/payments`: provides `paymentService`, `paymentAttentionMinutes` and the `RefundDue` type. The service is used for `disputeStanding`, `refundLegalDue` and `keptInOtherCurrencyOn`.
- `@modules/shop`: provides `shopTimezone` (used for deadline days) and `shopCountry`.
- `@kernel/events`: provides the `DomainEventMap` and `DomainEventMeta` types for the handler signatures.
- `@infrastructure/http/frontend-link`: provides `ownLinkRows`, `linkTemplate` and `fillPath`, used to build order and return links.
- `@infrastructure/adapters/logger`: used in `guarded` to log failures.
- `@domain-primitives/time`: provides `MINUTE_MS` and `dayInZone`.

## Notes
- Handlers return the promise from the engine and rethrow after logging, so a failed handler is retried by the outbox.
- A `disputed` refund failure or reversal gets its own to-do only when no dispute is open. Otherwise the dispute's to-do carries it.
- Due dates: refund-failure and reversal to-dos use the legal deadline when the law sets one (a past date is accepted as truthful). Otherwise they use the attention window from now, never the refund's creation time.

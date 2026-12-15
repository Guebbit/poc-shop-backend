---
source: src/modules/payments/asyncapi.domain-events.yaml
generated_at: 2026-12-14T13:36:45.649315+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the payments module emits. It is backend-only and is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`. It is a fragment, not a standalone document. Each event is described in detail: when it fires, what its payload fields mean, and how listeners should treat it.

## Key elements
- **`channels`**: one channel per event, named `domain.payment.*`. Each has an `address` (such as `payment.succeeded`), a long `description`, `x-transport: outbox`, and a `messages` entry that `$ref`s `#/components/messages/<Name>DomainEvent`. The channels are:
  - `succeeded`: a payment settled. It is emitted alongside `order.status_changed` (`to: 'paid'`).
  - `failed`: the provider declined the method. It can fire more than once per order, because retrying with another method is allowed.
  - `refunded`: one refund settled, emitted from `settleRefund`. Partial refunds each raise it. `amount` is for this refund only, and `full` marks a refund of the whole payment.
  - `refund_canceled`: staff voided a refund. No money moved.
  - `refund_failed`: the provider refused a refund. `final` says whether retrying has ended, and `failureReason` is a closed code.
  - `refund_reversed`: the provider took back a refund it had settled.
  - `dispute_opened` and `dispute_updated`: the lifecycle of a buyer's bank dispute.
  - `refund_owed_after_dispute`: a dispute ended and a refund that was refused as `disputed` is owed again. It is raised once per refund. Its flags are `bankKept`, `otherCurrency`, `markedReturned` and `followsFlip`.
  - `refund_owed_by_hand`: a refund of a hand-recorded payment is owed outside the app.
  - `amount_mismatch`: the provider reported a success that does not match the frozen payment. The order is canceled and a refund is opened.
  - `refund_unrecorded`: a dashboard refund the import could not record. The reason is `lost_race` or `other_currency`.
  - `return_refund_short`: a return asked for more money than the payment could give back.
- **`operations`**: `send` operations such as `domainPaymentSucceeded` and `domainPaymentFailed`. Each points at its channel and message. Only the first two operations are visible in the content shown. The rest are cut off.

## Relationships
- `src/modules/payments/asyncapi.webhooks.yaml`: the `succeeded` description names `webhooks` as the first listener that needs the payment fact on its own. The `refund_canceled` description notes that no webhook carries that event.
- `src/modules/returns/asyncapi.domain-events.yaml`: the sibling fragment for the returns module. `return_refund_short` is raised from a return's own transaction, and a returns-side event closes the loop.
- `src/modules/shop-tasks/openapi.tasks.yaml`: several events (`dispute_opened`, `refund_canceled`, `refund_owed_after_dispute`, `refund_unrecorded`, `return_refund_short`) open or close staff tasks. The `tasks` listener consumes these.

## Notes
- All events go through the transactional outbox, written in the transaction of the state change. Delivery is **at-least-once**, so listeners must dedupe on `meta.eventId`. They can arrive after the HTTP response.
- Emitters are referenced in the descriptions: `./services/announce.ts` (including `recordDecline`), `./services/refund-settlement.ts` (`settleRefund`) and `./services/refunds.ts` (`cancelRefund`).
- Several events can fire repeatedly for the same order or payment (`failed`, `refunded`, `refund_owed_after_dispute`). Each occurrence is its own fact.
- `refund_failed` is emitted once per new refusal, so a retry that fails for the same reason is silent. `dispute_updated` stays silent for a repeated or older report.
- `failureReason` is a closed code, never the provider's wording.
- `refund_reversed` is followed by `payment.refunded` again for the same `refundId`, once staff mark the refund as returned.

---
source: src/modules/payments/asyncapi.domain-events.yaml
generated_at: 2026-12-15T06:23:54.965270+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the payments module emits. Per its header, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`, is backend-only, and is a fragment rather than a standalone document. It gives listeners (invoicing, webhooks, tasks and others) a contract for each payment event's meaning and delivery guarantees.

## Key elements
**`channels`**: one channel per event. Each has an `address`, a long `description`, `x-transport: outbox`, and a `$ref` to a message under `#/components/messages/`.

- `domain.payment.succeeded`: a payment settled. Emitted alongside `order.status_changed` (`to: 'paid'`).
- `domain.payment.failed`: the provider declined the method. Can fire more than once per order, because the payment is retryable with another method.
- `domain.payment.refunded`: one refund settled, emitted from `settleRefund`. `amount` is that refund's amount, and `full` marks a refund of the whole payment. `invoicing` issues a credit note from it.
- `domain.payment.refund_canceled`: staff voided a refund. No money moved.
- `domain.payment.refund_failed`: the provider refused a refund. `final` says whether retrying has ended. It fires once per new refusal.
- `domain.payment.refund_reversed`: the provider took back a settled refund.
- `domain.payment.dispute_opened` and `domain.payment.dispute_updated`: a buyer's bank disputed the payment, then newer reports of that dispute.
- `domain.payment.refund_owed_after_dispute`: a dispute ended and a refund it had refused is owed again. One event per refund, with the flags `bankKept`, `otherCurrency`, `markedReturned` and `followsFlip`.
- `domain.payment.refund_owed_by_hand`: a refund of a hand-recorded payment is owed outside the app.
- `domain.payment.amount_mismatch`: the provider reported a success that doesn't match the frozen payment. The order was canceled and a refund opened.
- `domain.payment.refund_unrecorded`: a dashboard refund the import could not record (`lost_race` or `other_currency`).
- `domain.payment.return_refund_short`: a return asked for more money than the payment could give back.

**`operations`**: `send` operations such as `domainPaymentSucceeded` and `domainPaymentFailed`. Each points at its channel and its message. The rest of the operations list is not shown here.

## Relationships
- `src/modules/payments/asyncapi.webhooks.yaml`: the `domain.payment.succeeded` description names `webhooks` as the first listener that needs the payment as its own fact. The `domain.payment.refund_canceled` description says that no webhook carries it.
- `src/modules/returns/asyncapi.domain-events.yaml`: `domain.payment.return_refund_short` opens a staff to-do on a return.
- `src/modules/shop-tasks/openapi.tasks.yaml`: several events (`domain.payment.dispute_opened`, `domain.payment.refund_owed_after_dispute`, `domain.payment.refund_unrecorded`, `domain.payment.return_refund_short`) open staff tasks, and `domain.payment.refund_canceled` closes them. The text refers to `tasks` as the listener.

## Notes
- Every event goes through the transactional outbox (`src/modules/orders/services/announce.ts` and related services). Delivery is at-least-once, so listeners must dedupe on `meta.eventId`. Events can arrive after the originating response.
- Events are facts written in the same transaction as the state change they describe. For example, `domain.payment.refund_owed_after_dispute` is written with the dispute's end so each to-do opens exactly once.
- `domain.payment.refunded` can fire more than once per payment, once per partial refund. It can also fire again for the same `refundId` after a `domain.payment.refund_reversed`.
- `domain.payment.refund_failed` carries a closed `failureReason` code, never the provider's wording.
- `domain.payment.refund_failed` fires only for a new refusal, so a retry that fails the same way is silent.
- `domain.payment.refund_owed_after_dispute` is raised only when no other dispute on the payment is still open.
- Messages are referenced from `#/components/messages/...` and are not defined in this fragment's visible portion.

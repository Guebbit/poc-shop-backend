---
source: src/modules/payments/asyncapi.domain-events.yaml
source_sha256: 1226ab38ca8cb226179ce353ddfcf787bb41511ba489c28274aa1bba78453b8c
context_sha256: 60170a71d55eaffed6bd693f1dd23533bc058f58b379a6fe7c8cfadf59d5e4b6
generated_at: 2026-12-19T11:51:01.753948+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the payments module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only. It documents each event's meaning, its delivery guarantees, and when it fires.

## Key elements
Every channel below has `x-transport: outbox`, an `address` of the form `payment.<name>`, and a single message that `$ref`s `#/components/messages/<Name>DomainEvent`. The `operations` section declares a matching `send` operation per channel (e.g. `domainPaymentSucceeded`, `domainPaymentFailed`), each pointing at its channel and message.

- `domain.payment.succeeded`: a payment settled. It is emitted alongside `order.status_changed` (`to: 'paid'`) from the same at-most-once write. It can arrive after the settlement's response, or minutes later if a settlement died after charging.
- `domain.payment.failed`: the provider declined the method. It can fire more than once per order, because the payment is retryable with another method.
- `domain.payment.refunded`: one refund settled, from `settleRefund`. It fires once per partial refund. `amount` is that refund's amount, and `full` marks a refund of the whole payment. `invoicing` issues a credit note from it. It is not emitted while a hand-paid refund waits for an operator.
- `domain.payment.refund_canceled`: staff voided a refund via `cancelRefund`. No money moved, and the share becomes refundable again.
- `domain.payment.refund_failed`: the provider refused a refund. `final` says whether retrying ends. It is emitted once per new refusal or changed reason. `failureReason` is a closed code, not provider wording.
- `domain.payment.refund_reversed`: the provider took back a settled refund. The record reopens, and `payment.refunded` fires again later for the same `refundId`.
- `domain.payment.dispute_opened` and `domain.payment.dispute_updated`: a dispute was first reported, then updated. A repeated or older report announces nothing. Opening a dispute credits nothing and does not change the order.
- `domain.payment.refund_owed_after_dispute`: a dispute ended and a refund it had refused is owed again. It is raised once per refund, only when no other dispute is still open. The flags `bankKept`, `otherCurrency`, `markedReturned` and `followsFlip` shape its meaning, and `tasks` replaces a refund's open to-do.
- `domain.payment.refund_owed_by_hand`: a refund of a hand-recorded payment opened, so the money is owed outside the app. It closes on `payment.refunded` or `payment.refund_canceled`.
- `domain.payment.amount_mismatch`: the provider's success did not match the frozen payment (amount, currency or payment id). The order was canceled and a refund opened.
- `domain.payment.refund_unrecorded`: a provider-dashboard refund the import could not record (`lost_race` or `other_currency`). It opens a staff to-do, and `POST /payments/{id}/refunds/sync` re-runs the import.
- `domain.payment.return_refund_short`: a return asked for more money than the payment could give. It opens a staff to-do on the return.

## Relationships
- `src/modules/payments/asyncapi.webhooks.yaml` is the sibling fragment. The `succeeded` description names `webhooks` as the first listener that needs the payment fact as its own event instead of inferring it from the order's status. The `refund_canceled` description also states that no webhook carries that event.

## Notes
- Delivery is at-least-once through the transactional outbox, so listeners must dedupe on `meta.eventId`.
- Most events are written inside the transaction that changes the underlying record. That is why some fire once per refund or per new refusal rather than per provider report.
- `$ref`s to `#/components/messages/...` resolve only after the merge into the shared document, because this file is a fragment.

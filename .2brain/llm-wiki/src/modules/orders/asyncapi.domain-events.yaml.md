---
source: src/modules/orders/asyncapi.domain-events.yaml
source_sha256: 9f1ac7cda985d45dd8afbdd12ee8bb245ac42463454d1efe16257d9c22eaeebd
context_sha256: 7222bcf6292296c36925bd7181fbf5e9e56b65b03db1ea13ff710a8406384d0d
generated_at: 2026-12-19T11:39:35.522333+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment (not a standalone document) declaring the domain events the orders module emits. It is merged into the backend-only `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`. It documents each event's channel, delivery transport, semantics and listener expectations.

## Key elements
Each event has a channel, a `send` operation and a message under `components.messages`. Each message points to a payload schema under `components/schemas`. The `x-transport` extension marks how an event is delivered.

Outbox events (`x-transport: outbox`):
- `domain.order.canceled`: written in the cancel's own transaction. Delivery is at-least-once, so listeners dedupe on `meta.eventId`.
  - `refund` carries the refund policy. `payments` opens its refund record from this event.
  - `cause` selects the buyer's mail. `reservation_expired` is answered by `payments`, any other hold by `orders`.
  - `informedAt` is set only for the buyer-initiated causes `customer` and `withdrawal`. It is the date the 14-day refund deadline counts from, and it is never published.
- `domain.order.status_changed`: fires on any status move, including admin overrides. Moves are mostly forward. The exceptions are `reopen` (a lost shipment takes `shipped` back to `processing`) and `reship` (a replacement on a `delivered` order).
- `domain.order.created`: emitted once per order by `placeOrder` in `src/modules/orders/services/place.ts`, in the same transaction as the order.
- `domain.order.status_overridden`: an admin forward override, written beside `order.status_changed`. `delivery` uses it to ship or deliver the remaining items at `at`.
- `domain.order.billing_corrected`: staff changed who the order is invoiced to. `invoicing` cancels the existing invoice with a credit note and issues a new one.
- `domain.order.redacted`: `reap:orders` scrubbed the remaining personal data. It has no in-process subscriber and exists for a webhook (GDPR Art. 19).
- `domain.purchase_hold.review_flagged`: an account was flagged for staff review without being paused. `shop-tasks` opens a review task.
- `domain.purchase_hold.review_cleared`: staff placed or lifted a hold. `shop-tasks` closes the review task.

In-process events (`x-transport: in-process`):
- `domain.order.purchase_hold_placed`: the cancellation rule paused a buyer's checkout. `shop-tasks` turns it into a staff work notice.
- `domain.order.tax_rate_missing`: a checkout or staff order was refused because a tax class has no VAT rate in force. `shop-tasks` opens one to-do per class, and `tax-rules`' `tax_rate.added` closes it.

## Relationships
- `src/modules/orders/asyncapi.webhooks.yaml`: the descriptions say webhooks fire on status changes and for newly created and redacted orders. The webhook definitions themselves are not in this file.
- `src/modules/delivery/openapi.yaml`: `delivery` listens to `status_overridden` to keep its fulfillment orders and shipments in step. A forced shipment recorded through `delivery` does not emit this event.
- `src/modules/invoicing/openapi.yaml`: `invoicing` consumes `billing_corrected`.
- `src/modules/inventory/asyncapi.domain-events.yaml`: the cancel event notes that stock is already back on the shelf when it is emitted.
- `src/modules/notifications/openapi.yaml`: the file does not explicitly reference it in the visible content. The buyer's cancel mail is sent by `orders` itself.
- Other consumers are named in descriptions only: `payments`, `shop-tasks`, `tax-rules` and `webhooks`.

## Notes
- Listeners must dedupe on `meta.eventId`. For `billing_corrected` this matters because a redelivery would burn two numbers of a gap-free invoice series.
- Cancel is at-most-once to write (the `$in` guard) but at-least-once to deliver (the relay).
- Do not assume statuses only advance (see `reopen` and `reship`).
- `domain.order.status_changed` does not record who or what moved the status.

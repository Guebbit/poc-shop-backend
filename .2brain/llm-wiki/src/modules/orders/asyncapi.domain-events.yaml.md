---
source: src/modules/orders/asyncapi.domain-events.yaml
source_sha256: 91540a0ec8b4001cce3e1f4d72508fa360a650a8a37bf70f4ddca05462ac7534
context_sha256: c4056378c5d18541ba0cb10f607db902db3899e89e40716f8e4ca64cee4158be
generated_at: 2026-12-14T13:17:22.413463+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the `orders` module emits. It is merged into the backend-only `domain-events` section of the shared domain-events contract. It documents each event's channel, transport, semantics and delivery guarantees, so listeners in other modules know what to rely on.

## Key elements
The file has three top-level blocks: `channels`, `operations` and `components.messages`. Each event has one entry in each block. Every operation is `action: send`. Each message points to a payload schema named `<Message>Payload` under `#/components/schemas`.

Channels (address → transport):
- `domain.order.canceled` (`order.canceled`, outbox): a cancel went through and stock is already restored. It is written in the cancel's own transaction.
  - `refund` carries the refund policy. `payments` opens its refund record from this event.
  - `cause` selects the buyer's mail. `reservation_expired` is answered by `payments`, and any other hold by `orders`.
  - `informedAt` is the start of the 14-day refund deadline. It applies only to the buyer-initiated causes `customer` and `withdrawal`, and it is never published.
- `domain.order.status_changed` (`order.status_changed`, outbox): the status moved, by any actor, admin override included. Listeners filter on `to`. Webhooks fire either way.
- `domain.order.created` (`order.created`, outbox): emitted once per order by `placeOrder` in `src/modules/orders/services/place.ts`. `webhooks` listens.
- `domain.order.status_overridden` (`order.status_overridden`, outbox): an admin forced the status forward. `delivery` listens to align fulfillment orders and shipments. This event is written beside `order.status_changed`.
- `domain.order.billing_corrected` (`order.billing_corrected`, outbox): staff changed who the order is invoiced to. `invoicing` cancels and reissues the invoice.
- `domain.order.redacted` (`order.redacted`, outbox): `reap:orders` scrubbed the remaining personal data. It has no in-process subscriber and exists for the `order.redacted` webhook (GDPR Art. 19).
- `domain.order.purchase_hold_placed` (`order.purchase_hold_placed`, **in-process**): the cancellation rule paused a buyer's checkout. `shop-tasks` turns it into a staff notice.
- `domain.purchase_hold.review_flagged` (`purchase_hold.review_flagged`, outbox): an account was flagged for review without a pause. `shop-tasks` opens the review task.
- `domain.purchase_hold.review_cleared` (`purchase_hold.review_cleared`, outbox): staff placed a hold or lifted it. `shop-tasks` closes the review task.

## Relationships
- `src/modules/inventory/asyncapi.domain-events.yaml` and `src/modules/notes/asyncapi.domain-events.yaml` are sibling fragments that fill the same role for their modules, and are merged into the same shared domain-events section.
- `src/modules/orders/asyncapi.webhooks.yaml` is the webhook-side contract. Several events here (`status_changed`, `created`, `redacted`) are described as feeding webhooks.
- The descriptions also name consumers by module: `payments`, `delivery`, `invoicing`, `webhooks` and `shop-tasks`.

## Notes
- **Delivery guarantee.** Outbox events are at-least-once, so listeners must dedupe on `meta.eventId`. This matters most for `billing_corrected`, because a redelivery would burn two numbers of a gap-free invoice series.
- **Cancel event.** The `$in` guard makes the write at-most-once.
- **Backward status moves.** `status_changed` is not strictly forward-only. A lost shipment moves `shipped` back to `processing` (`reopen`). A replacement on a `delivered` order is `reship`.
- **Forced shipments.** A forced shipment recorded through `delivery` is not a `status_overridden` event.
- **Transport.** Only `order.purchase_hold_placed` uses `x-transport: in-process`. The other events use `outbox`.
- **Truncation.** Only part of the file was available when this page was written. The `components.messages` block and everything after it, including the payload schemas, were not seen. For payload field definitions, read the file itself.

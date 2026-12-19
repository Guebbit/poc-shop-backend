---
source: src/modules/delivery/asyncapi.domain-events.yaml
source_sha256: 1e4558406d0e5f04797364affcfe64c1a4d7096f48f51b2ca7d7e77d395f97a8
context_sha256: 47eb712080fec592a6a3e20fa9c8dad9e57a8ce6406976fccfb0dc194d41cf46
generated_at: 2026-12-19T11:27:38.546496+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the delivery module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only.

## Key elements
- **Channels** (all `x-transport: outbox`, each with an `address` and one message):
  - `domain.shipment.shipped`: fires once per shipment, so an order shipped in two goes fires it twice. It does not fire for forced shipments from an admin status override.
  - `domain.shipment.delivered`: a shipment arrived. A digital fulfillment fires it right after `shipment.shipped`.
  - `domain.shipment.lost`: staff reported a shipment lost or damaged. It is written in the same transaction that reopens the units.
  - `domain.fulfillment_order.held`: staff put an order on hold, or the stock it awaits did not arrive.
  - `domain.fulfillment_order.hold_noticed`: a hold the buyer has something to act on or read. A bare delay and `awaiting_stock` fire nothing.
  - `domain.fulfillment_order.released`: a hold ended and the order may ship.
  - `domain.fulfillment_order.canceled`: the remainder, or the whole order, was canceled.
  - `domain.fulfillment_order.delayed`: a waiting preorder's buyer was told its date moved or will be missed. It is written in the same transaction as the fulfillment order change.
- **Operations**: one `send` operation per channel (e.g. `domainShipmentShipped`, `domainFulfillmentOrderDelayed`). Each has a `summary` and references its channel message.
- **Components/messages**: `<Name>DomainEvent` messages, each with a name, a title and a payload `$ref`.
- **Components/schemas**: `<Name>DomainEventPayload` object schemas with `additionalProperties: false`.
  - The shipment payloads share `orderId`, `shipmentId`, `fulfillmentOrderId` and `lines` (`productId`, `quantity`).
  - `ShipmentShippedDomainEventPayload` adds an optional `remainingUnits`.
  - `ShipmentLostDomainEventPayload` additionally requires `orderNumber`, `reason` and `owed`.
  - The rest of the schema list is not covered here.

## Relationships
- `asyncapi.webhooks.yaml` (same module) is the public webhook counterpart. The `remainingUnits` description says it is "Internal — the webhook omits it", so the webhook payload is a narrower view of the shipped event.

## Notes
- Because this is a fragment, the `$ref`s such as `#/components/messages/...` resolve only after the merge into the shared contract.
- Events are delivered via the outbox transport, and some are written in the same transaction as the state change that causes them. The lost event "exists exactly when the loss does".
- The channel descriptions name consumers outside this file: this module mails the buyer from several of these events, and the `notifications` module writes inbox rows (`fulfillment-held`, `fulfillment-delayed`) from some of them.
- `remainingUnits` is absent for digital fulfillments, which are born delivered. Their arrival mail is the only one the buyer gets.
- The delayed event is informational only: "The shop only tells: it asks nothing and cancels nothing on its own."
- One long `$ref` (hold_noticed operation) is split across lines with a `\` continuation inside a double-quoted string.

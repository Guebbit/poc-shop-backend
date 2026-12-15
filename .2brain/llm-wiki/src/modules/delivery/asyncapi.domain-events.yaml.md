---
source: src/modules/delivery/asyncapi.domain-events.yaml
source_sha256: 1e4558406d0e5f04797364affcfe64c1a4d7096f48f51b2ca7d7e77d395f97a8
context_sha256: f546ab8ed0e74447bdf02922ecd696bedbf5fb132a236fb140e2f7f1d1c40a6e
generated_at: 2026-12-14T12:28:07.464936+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment (not a standalone document) declaring the domain events the delivery module emits. Per its header, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only.

## Key elements
- **Channels** (all `x-transport: outbox`, addresses without the `domain.` prefix):
  - `domain.shipment.shipped`: fires once per shipment, so an order shipped in two goes fires twice. It is not fired for forced shipments from an admin status override.
  - `domain.shipment.delivered`: a shipment arrived. A digital fulfillment fires it right after `shipment.shipped`.
  - `domain.shipment.lost`: staff reported a shipment lost or damaged. It is written in the same transaction as the act that reopened the shipment's units.
  - `domain.fulfillment_order.held`: staff put a fulfillment order on hold, or the stock it awaits did not arrive.
  - `domain.fulfillment_order.hold_noticed`: a hold the buyer has something to do or read about, such as an address to check or a staff message. A bare delay and `awaiting_stock` fire nothing.
  - `domain.fulfillment_order.released`: a hold ended and the order may ship.
  - `domain.fulfillment_order.canceled`: the remainder, or the whole order, was canceled.
  - `domain.fulfillment_order.delayed`: a waiting preorder's buyer was told its date moved or will be missed. It is written in the same transaction as the fulfillment order change.
- **Operations**: one `send` operation per channel (`domainShipmentShipped`, `domainShipmentDelivered`, `domainShipmentLost`, `domainFulfillmentOrderHeld`, `domainFulfillmentOrderHoldNoticed`, `domainFulfillmentOrderReleased`, `domainFulfillmentOrderCanceled`, `domainFulfillmentOrderDelayed`). Each references its channel and message.
- **Components**: one message per event (`<Name>DomainEvent`), each pointing to a `<Name>DomainEventPayload` schema.
- **Payload schemas** use `additionalProperties: false`.
  - The shipment payloads share `orderId`, `shipmentId`, `fulfillmentOrderId`, and `lines` (`productId`, `quantity`).
  - `ShipmentShippedDomainEventPayload` adds an optional `remainingUnits`. It is absent for digital fulfillment and is internal, because the webhook omits it.
  - `ShipmentLostDomainEventPayload` additionally requires `orderNumber`, `reason`, and `owed`.
  - The remaining payload definitions are not covered here.

## Relationships
- `src/modules/delivery/asyncapi.webhooks.yaml`: the sibling spec for the delivery module's webhooks. The `remainingUnits` description notes the webhook omits that field, so the webhook payload is a trimmed version of the internal event.
- `src/modules/cart/asyncapi.domain-events.yaml`: the cart module's equivalent fragment. Both are merged into the shared `domain-events` contract.
- Consumers named in descriptions: the delivery module itself mails the buyer from the shipped, lost, hold-noticed, and delayed events, and the `notifications` module writes inbox rows from the lost, hold-noticed (`fulfillment-held`), and delayed (`fulfillment-delayed`) events.

## Notes
- It is a fragment: `$ref`s such as `#/components/messages/...` resolve only after merging.
- Events use the outbox transport, and several descriptions stress that they are written in the same transaction as the state change they describe.
- For a digital fulfillment, the shipped event carries no `remainingUnits`. Its arrival mail is the only one the buyer gets.
- The `delayed` event is notice-only. The shop asks nothing and cancels nothing on its own.

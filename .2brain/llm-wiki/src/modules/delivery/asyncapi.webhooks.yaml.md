---
source: src/modules/delivery/asyncapi.webhooks.yaml
source_sha256: ba146c9d1626308be8a2e7cdeae47563e287928893e99f15985ba164e80131fc
context_sha256: e1d6eca2b9b4ea3d0bf4af0278387ed25393e178b31597c53758b7bcd3213e6f
generated_at: 2026-12-14T12:28:21.045472+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the delivery module's outbound webhook events: `shipment.shipped`, `shipment.delivered` and `shipment.lost`. It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which the webhooks module's root document declares. The bundler (`scripts/contracts/asyncapi-section-fragments.ts`) merges it into the `webhooks` section only while the delivery module exists. `GET /webhooks/events` lists these events only while the module is registered. Deleting the module removes its events from the contract.

## Key elements
- **Channels** `shipment.shipped`, `shipment.delivered`, `shipment.lost`: each has `address` equal to its name, `x-read-rule: display:Order`, the `subscriberEndpoint` server, and one message.
- **Operations** `webhookShipmentShipped`, `webhookShipmentDelivered`, `webhookShipmentLost`: all `action: send`. Each is one-to-one with the domain event of the same name, implemented in `src/modules/delivery/services/ship.ts`, `deliver.ts` and `lost.ts`.
- **Messages** `ShipmentShippedEvent`, `ShipmentDeliveredEvent`, `ShipmentLostEvent`: headers use `WebhookHeaders`, and payloads use the matching envelope schema.
- **Envelope schemas** `ShipmentShippedEnvelope`, `ShipmentDeliveredEnvelope`, `ShipmentLostEnvelope`: the Standard Webhooks shape `{ type, timestamp (date-time), data }`. `type` is a single-value enum, and `additionalProperties: false` applies throughout.
- **`ShipmentPayload`**: used as `data` by the shipped and delivered envelopes. It has `orderId`, `shipmentId`, `fulfillmentOrderId` and `lines[]` (`productId`, `quantity` ≥ 1).
- **`ShipmentLostPayload`**: the same fields plus a required `reason` enum (`lost` | `damaged`).

## Relationships
- Neighbor `src/modules/delivery/asyncapi.domain-events.yaml` holds the internal domain events of the same names. This file's operations are described as one-to-one with them.
- It refs `Id`, `WebhookHeaders` and `subscriberEndpoint`, which are not defined here. They come from the webhooks module's root AsyncAPI document.
- Per the header comment, the delivery module's `publicEvents` is what actually fires these events.
- The `title` on the envelope `type` properties names the generated model. A comment points to the orders module's webhooks fragment for the convention.

## Notes
- `shipment.shipped` fires once per shipment, so an order shipped in two goes fires it twice. The order reaching `shipped` is the last one.
- A status-only override's forced shipments fire nothing.
- A digital fulfillment fires `shipment.delivered` right after `shipment.shipped`.
- On `shipment.lost`, the units return to the fulfillment order, so a replacement `shipment.shipped` follows. The order may step back `shipped → processing`, which emits an `order.status_changed`.
- `shipment.lost` carries only the reason code. It never includes staff's note or the buyer-facing sentence.

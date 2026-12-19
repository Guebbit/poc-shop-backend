---
source: src/modules/delivery/asyncapi.webhooks.yaml
source_sha256: ba146c9d1626308be8a2e7cdeae47563e287928893e99f15985ba164e80131fc
context_sha256: 11110ff288fdcfc125511346cdc65f1e2378c08ceec657124822f08d1b76e6cf
generated_at: 2026-12-19T11:27:54.865802+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/asyncapi.webhooks.yaml

## Purpose
Declares the delivery module's outbound webhook events (`shipment.shipped`, `shipment.delivered`, `shipment.lost`) as an AsyncAPI fragment. It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which `src/modules/webhooks/asyncapi.yaml` declares. The bundler (`scripts/contracts/asyncapi-section-fragments.ts`) merges it into the `webhooks` section only while the delivery module exists. `GET /webhooks/events` likewise lists these events only while the module is registered.

## Key elements
- **Channels** `shipment.shipped`, `shipment.delivered`, `shipment.lost`:
  - Each has an `address` equal to its name, `x-read-rule: display:Order`, and the `subscriberEndpoint` server.
  - Each has one message.
- **Operations** `webhookShipmentShipped`, `webhookShipmentDelivered`, `webhookShipmentLost`:
  - All use `action: send`.
  - Each maps one-to-one to a domain event, produced by `src/modules/delivery/services/ship.ts`, `deliver.ts` and `lost.ts` respectively.
- **Messages** `ShipmentShippedEvent`, `ShipmentDeliveredEvent`, `ShipmentLostEvent`. Each uses `WebhookHeaders` as headers and its own envelope schema as payload.
- **Envelope schemas** `ShipmentShippedEnvelope`, `ShipmentDeliveredEnvelope`, `ShipmentLostEnvelope`:
  - Each is the Standard Webhooks envelope `{ type, timestamp, data }`.
  - `type` is a single-value enum.
  - `timestamp` is a `date-time` string.
- **Payload schemas**:
  - `ShipmentPayload` is used by shipped and delivered. It has `orderId`, `shipmentId`, `fulfillmentOrderId` and `lines[]` (`productId`, `quantity` ≥ 1).
  - `ShipmentLostPayload` has the same fields plus a required `reason` enum (`lost` | `damaged`).
- All schemas set `additionalProperties: false`, and the IDs reference `#/components/schemas/Id`.

## Relationships
- **`asyncapi.domain-events.yaml`**: Each webhook is described as one-to-one with the same-named domain event.
- **`authorization.yaml`**: The `x-read-rule: display:Order` on each channel is a read rule. Authorization is presumably defined in that file, but its content isn't shown here.

## Notes
- **Per-shipment firing**: `shipment.shipped` fires once per shipment, so an order split into two shipments fires it twice. A status-only override's forced shipments fire nothing.
- **Digital fulfillment**: It fires `shipment.delivered` right after `shipment.shipped`.
- **Lost shipments**:
  - The units return to the fulfillment order, so a replacement `shipment.shipped` follows.
  - The order may step back `shipped → processing`, which emits an `order.status_changed`.
  - The payload carries only the reason code, never staff's note or the buyer-facing sentence.
- **`title` on the envelope `type` property**: It names the generated model (for example `ShipmentShippedEventType`).
- **Duplicated line schema**: The `lines` item schema is duplicated inline in `ShipmentPayload` and `ShipmentLostPayload`, so edit both together.
- **What fires**: The module's `publicEvents` in `module.ts` decides what actually fires.

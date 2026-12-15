---
source: src/modules/orders/asyncapi.webhooks.yaml
source_sha256: a3b06bec625626631ff68d86540220ef12c61627e11f84c14524e939979599ec
context_sha256: cca00ce07988898dcaaff0a68574e3a0a96ef7688f2c2d5346052de4b7908c1b
generated_at: 2026-12-14T13:17:41.750620+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the orders module's outbound webhook events (`order.created`, `order.paid`, `order.canceled`, `order.redacted`). It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which the webhooks module's AsyncAPI document declares. Each event uses the Standard Webhooks envelope `{ type, timestamp, data }`.

## Key elements
- **Channels** (`order.created`, `order.paid`, `order.canceled`, `order.redacted`): each has an `address` equal to its name, `x-read-rule: display:Order`, the shared `subscriberEndpoint` server, and one message.
- **Operations** (`webhookOrderCreated`, `webhookOrderPaid`, `webhookOrderCanceled`, `webhookOrderRedacted`): all `action: send`. Their descriptions record when each fires:
  - **created:** once per order, from an admin create or a storefront checkout (`recordCreated` in `src/modules/orders/services/crud.ts`).
  - **paid:** derived from the status-changed event with `to: 'paid'`, not from its own domain event.
  - **canceled:** the cancel domain event without its refund policy. Refund money movement is signalled by `payment.refunded`.
  - **redacted:** fired once per order by the nightly `reap:orders` retention sweep, inside the scrub transaction. It is not fired at the erasure itself.
- **Messages** (`OrderCreatedEvent`, `OrderPaidEvent`, `OrderCanceledEvent`, `OrderRedactedEvent`): each uses the `WebhookHeaders` headers schema and its own envelope payload.
- **Schemas:**
  - `OrderIdPayload`: `{ orderId }`, with `orderId` an `Id` ref. Used as `data` for created, paid and redacted.
  - `OrderCanceledPayload`: `{ orderId, cause }`. `cause` (titled `OrderCancelCause`) is one of `customer`, `operator`, `withdrawal`, `reservation_expired`, `erasure`, `payment_mismatch`, `lost`.
  - `Order{Created,Paid,Canceled,Redacted}Envelope`: `type` is a single-value enum, `timestamp` is a date-time, and `data` is the payload. All set `additionalProperties: false`.

## Relationships
- **`asyncapi.domain-events.yaml`** is the sibling file for the same module's internal domain events. The webhook descriptions here derive from those domain events (the status-changed and cancel events). This file only declares the externally delivered subset.

## Notes
- The bundler merges the fragment only while the orders module exists. `GET /webhooks/events` lists these events only while the module is registered. Deleting the module removes the events from the contract.
- The `title` on each envelope's `type` property (e.g. `OrderCreatedEventType`) names the generated model. Without it, Modelina would generate an `AnonymousSchemaN` that gets renumbered whenever unrelated schemas are added.
- A `lost` cancel does not restock its units, because they were never on the shelf.
- A recipient of `order.redacted` is expected to drop the buyer's email, addresses and notes it holds for that `orderId` (GDPR Art. 19). The order row itself is kept as the invoice.

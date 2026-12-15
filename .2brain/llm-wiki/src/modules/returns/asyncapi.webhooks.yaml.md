---
source: src/modules/returns/asyncapi.webhooks.yaml
generated_at: 2026-12-14T13:58:46.565080+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the returns module's outbound webhook events: `return.requested`, `return.received` and `return.closed`. It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which `src/modules/webhooks/asyncapi.yaml` declares. The bundler merges it into the `webhooks` section only while the module exists (`scripts/contracts/asyncapi-section-fragments.ts`). `GET /webhooks/events` lists these events only while the module is registered, so deleting the module removes them from the contract.

## Key elements
- **Channels** `return.requested`, `return.received`, `return.closed`:
  - Each has an `address` equal to its name, the `x-read-rule: read:Return` extension, and the `subscriberEndpoint` server.
  - Each carries one message.
- **Operations** `webhookReturnRequested`, `webhookReturnReceived`, `webhookReturnClosed`. All three use `action: send`. Each is one-to-one with the domain event of the same name and points to the service that fires it (`src/modules/returns/services/create.ts`, `receive.ts`, `close.ts`).
- **Messages** `ReturnRequestedEvent`, `ReturnReceivedEvent`, `ReturnClosedEvent`: headers are `WebhookHeaders`, and the payload is the matching envelope.
- **Envelopes** `Return{Requested,Received,Closed}Envelope`: the Standard Webhooks shape `{ type, timestamp, data }`. `type` is a single-value enum, and `additionalProperties` is false.
- **Payloads**:
  - `ReturnRequestedPayload`: `returnId`, `orderId`, `reason`, `requestedAt`, and optional `statedVia`.
  - `ReturnReceivedPayload`: `returnId`, `orderId`.
  - `ReturnClosedPayload`: `returnId`, `orderId`, `refundAmount`, `currency`, and optional `remedy`.
  - All three set `additionalProperties: false`.

## Relationships
- `src/modules/returns/openapi.yaml`: closed-code schemas are referenced from it as `./openapi.yaml#/components/schemas/…`. They are `ReturnReason` and `ReturnStatementChannel` in the requested payload, and `ReturnRemedy` in the closed payload. The bundler copies the schemas in, so the REST and event contracts share one list.
- `src/modules/returns/asyncapi.domain-events.yaml`: each webhook operation's description says it is one-to-one with the domain event of the same name. This file does not reference that file directly.
- The `Id`, `NonNegativeDecimalAmount`, `CurrencyCode`, and `WebhookHeaders` schemas are referenced but not defined here. They come from the merged document.

## Notes
- The module's `publicEvents` in `module.ts` decides what actually fires.
- `return.requested` also fires for a withdrawal before dispatch. It is followed at once by `return.closed`, because the return is born closed. `order.canceled` is what reports the order cancellation.
- `return.closed` fires when the refund settles. That is either straight after receipt or later, when the payment sweep completes a refund the provider first refused. A return born closed fires it at birth, possibly while money is still owed.
- A return whose refund could not be opened stays `received` until staff close it by hand, and that fires nothing.
- To track the money, follow `payment.refunded` and `payment.refund_failed`, joined on the refund's `returnId`.
- `refundAmount` is the total the customer gets back for the return. It can exceed the refund on the payment when part of the payment already went back another way.
- `return.received` fires only after the stock movement and the status change have committed together.
- `requestedAt` is when the buyer asked, or for a withdrawal when they stated it. Staff recording a phone call or letter set the day it was made.

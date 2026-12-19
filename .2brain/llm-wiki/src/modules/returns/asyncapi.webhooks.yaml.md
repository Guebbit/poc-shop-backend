---
source: src/modules/returns/asyncapi.webhooks.yaml
source_sha256: b63244c67e5fa0ba12ed7e6d8f610d0bf644dc4c27490d8080234c9467608f4c
context_sha256: f7cf03a6edcf3e75e8ffc29715212b161fbe34989e4031c7738125fb15f49551
generated_at: 2026-12-19T12:06:25.696949+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the returns module's outbound webhook events: `return.requested`, `return.received` and `return.closed`. Each event uses the Standard Webhooks envelope `{ type, timestamp, data }`. It is a fragment, not a standalone document. The event contract exists only while the returns module does.

## Key elements
- **Channels** `return.requested`, `return.received`, `return.closed`: each has an address equal to its name, `x-read-rule: read:Return`, and the `#/servers/subscriberEndpoint` server. Each carries one message.
- **Operations** `webhookReturnRequested`, `webhookReturnReceived`, `webhookReturnClosed`: all `action: send`. Each one maps one-to-one to a domain event of the same name, implemented in `src/modules/returns/services/create.ts`, `receive.ts` and `close.ts`.
- **Messages** `ReturnRequestedEvent`, `ReturnReceivedEvent`, `ReturnClosedEvent`: headers use `WebhookHeaders`, and the payload is the matching envelope schema.
- **Envelope schemas** `Return{Requested,Received,Closed}Envelope`: `type` is an enum with the single event name. `timestamp` is a date-time. `data` refs the payload schema. `additionalProperties: false`.
- **Payload schemas**:
  - `ReturnRequestedPayload`: `returnId`, `orderId`, `reason`, `requestedAt`, optional `statedVia`.
  - `ReturnReceivedPayload`: `returnId`, `orderId`.
  - `ReturnClosedPayload`: `returnId`, `orderId`, `refundAmount`, `currency`, optional `remedy`.

## Relationships
- The graph neighbor `asyncapi.domain-events.yaml` declares the domain events that these operations mirror one-to-one.
- Several refs are resolved outside this file: `#/servers/subscriberEndpoint` and the schemas `WebhookHeaders`, `Id`, `NonNegativeDecimalAmount` and `CurrencyCode` are declared elsewhere, in the webhooks document that this fragment is merged into. `ReturnReason`, `ReturnStatementChannel` and `ReturnRemedy` come from the module's OpenAPI file, and the bundler copies them in so the REST and event contracts share one list.
- A bundler script merges this file into the `webhooks` section only while the module exists. `GET /webhooks/events` lists these events only while the module is registered. The module's `publicEvents` determines what actually fires.

## Notes
- `return.requested` for a withdrawal before dispatch is followed at once by `return.closed`. The return is born closed, and `order.canceled` signals the order cancellation.
- `return.closed` fires when the refund settles. That is straight after receipt, or later via the payment sweep after a provider refusal. It can also fire at birth while money may still be owed.
- A return whose refund could not be opened stays `received` until staff close it by hand. That fires no event.
- For the money itself, follow `payment.refunded` and `payment.refund_failed`, joined on the refund's `returnId`.
- `return.received` fires only after the stock movement and the status change have committed together.
- `refundAmount` is the customer's total refund for this return. The refund on the payment can be smaller if part of the payment already went back another way.
- `requestedAt` is the day staff set when recording a phone call or letter.

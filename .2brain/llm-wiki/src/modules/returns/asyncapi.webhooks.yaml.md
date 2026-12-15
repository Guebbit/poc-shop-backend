---
source: src/modules/returns/asyncapi.webhooks.yaml
generated_at: 2026-12-15T06:29:45.387047+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/asyncapi.webhooks.yaml

## Purpose
Declares the returns module's outbound webhook events (`return.requested`, `return.received`, `return.closed`) as an AsyncAPI fragment. Each event is a Standard Webhooks envelope `{ type, timestamp, data }`. The file puts the events in the public contract only while the module exists.

## Key elements
- **Channels** (`return.requested`, `return.received`, `return.closed`): each has an address equal to its name, `x-read-rule: read:Return`, the `#/servers/subscriberEndpoint` server, and one message.
- **Operations** (`webhookReturnRequested`, `webhookReturnReceived`, `webhookReturnClosed`): all `action: send`. Each is documented as one-to-one with a domain event, and the description names the service that raises it: `src/modules/returns/services/create.ts`, `receive.ts` or `close.ts`.
- **Messages** (`ReturnRequestedEvent`, `ReturnReceivedEvent`, `ReturnClosedEvent`): use `WebhookHeaders` as headers and the matching envelope schema as payload.
- **Envelope schemas** (`Return{Requested,Received,Closed}Envelope`): `type` is a single-value enum, `timestamp` is a date-time, and `data` refs the payload schema. All are closed with `additionalProperties: false`.
- **Payload schemas**:
  - `ReturnRequestedPayload`: `returnId`, `orderId`, `reason` and `requestedAt` are required. `statedVia` is optional.
  - `ReturnReceivedPayload`: only `returnId` and `orderId`.
  - `ReturnClosedPayload`: `returnId`, `orderId`, `refundAmount` and `currency` are required. `remedy` is optional.

## Relationships
- **`src/modules/returns/openapi.yaml`**: the payloads `$ref` its `ReturnReason`, `ReturnStatementChannel` and `ReturnRemedy` schemas. The bundler copies them in, so the REST API and the events share one list of codes.
- **`src/modules/returns/asyncapi.domain-events.yaml`**: each webhook is described as one-to-one with the domain event of the same name.

## Notes
- This is a fragment, not a standalone AsyncAPI document. It refs `#/servers/subscriberEndpoint`, `#/components/schemas/WebhookHeaders` and shared schemas such as `Id`, `NonNegativeDecimalAmount` and `CurrencyCode`, which are declared elsewhere (the file's header names `webhooks/asyncapi.yaml`). It does not resolve without that host document.
- The file's header says a bundler merges it into the `webhooks` section only while the module exists, and `GET /webhooks/events` lists these events only while the module is registered. The module's `publicEvents` decides what actually fires.
- `return.requested` also fires for a withdrawal before dispatch, followed at once by `return.closed`. That return is born closed, and `order.canceled` reports the order cancellation.
- `return.closed` fires when the refund settles. That can be right after receipt, or later when the payment sweep completes a refund the provider first refused. A return born closed fires it at birth, while money may still be owed.
- A return whose refund could not be opened stays `received` until staff close it by hand, and that fires no event.
- To follow the money, use `payment.refunded` and `payment.refund_failed`, joined on the refund's `returnId`.
- `return.received` fires only after the stock movement and the status change have committed together.
- `refundAmount` is the total the customer gets back for the return. The payment refund can be smaller if part of the payment already went back another way.
- `requestedAt` is when the buyer asked or stated a withdrawal. Staff recording a phone call or letter set the day it was made.

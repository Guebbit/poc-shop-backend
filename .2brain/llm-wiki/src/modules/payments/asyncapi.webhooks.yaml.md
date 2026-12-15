---
source: src/modules/payments/asyncapi.webhooks.yaml
generated_at: 2026-12-14T13:37:04.950159+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the payments module's outbound webhook events (`payment.*`). It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which `src/modules/webhooks/asyncapi.yaml` declares. The bundler (`scripts/contracts/asyncapi-section-fragments.ts`) merges it into the `webhooks` section only while the payments module exists, and `GET /webhooks/events` lists these events only while the module is registered. Each event uses the Standard Webhooks envelope `{ type, timestamp, data }`. The module's `publicEvents` (`module.ts`) is what actually fires them.

## Key elements
- **Channels** (7), each with `address` equal to its name, `x-read-rule: display:Payment`, and the shared `subscriberEndpoint` server:
  - `payment.succeeded`: a payment settled.
  - `payment.failed`: a payment attempt was declined.
  - `payment.refunded`: a refund settled, in whole or in part.
  - `payment.refund_failed`: the provider refused a refund or reported one failed.
  - `payment.refund_reversed`: the provider took back a settled refund.
  - `payment.dispute_opened`: the buyer's bank disputed a card payment.
  - `payment.dispute_updated`: a dispute changed.
- **Operations** (`webhookPaymentSucceeded`, `webhookPaymentFailed`, `webhookPaymentRefunded`, `webhookPaymentRefundFailed`, `webhookPaymentRefundReversed`, `webhookPaymentDisputeOpened`, `webhookPaymentDisputeUpdated`): all `action: send`. Each is described as one-to-one with the same-named domain event.
- **Messages**: one per channel (e.g. `PaymentSucceededEvent`). Each uses `WebhookHeaders` for headers and a `Payment…Envelope` schema for the payload.
- **Schemas** visible here:
  - `PaymentEventPayload`: `paymentId` and `orderId`.
  - `PaymentRefundedPayload`: adds `refundId`, `amount` and `currency`.
  - `PaymentRefundReversedPayload`: the refunded fields plus `failureReason`.
  - `PaymentRefundFailedPayload`: includes a `refund` property.
  - All use `additionalProperties: false`.
  - The envelope schemas and the other payload schemas fall in the part of the file not shown here.

## Relationships
- **`openapi.yaml`** (`src/modules/payments/openapi.yaml`): `PaymentRefundReversedPayload.failureReason` refs its `RefundFailureReason` schema. The bundler copies the schema in, so the REST and event contracts share one list of codes.
- **`asyncapi.domain-events.yaml`**: each webhook operation's description says it is one-to-one with the domain event of the same name. This file is the public webhook face of those events.
- **`alerts.yaml`**: no interaction is visible in this file.

## Notes
- The shared server and schemas this fragment refs (`WebhookHeaders`, `Id`, `NonNegativeDecimalAmount`, `CurrencyCode`) are not defined here. The header comment names `src/modules/webhooks/asyncapi.yaml` as the declarer of the server and `WebhookHeaders`.
- Removing the payments module removes these events from the contract.
- `payment.failed` can fire more than once per order, because a failed payment can be retried with another method.
- `payment.refunded`:
  - It fires once per refund, whether an operator asked for it directly, a cancel opened it, or the retry sweep completed it.
  - It does not fire while a hand-paid refund waits for an operator to confirm it.
  - It can fire again for the same `refundId` after `payment.refund_reversed`, once an operator marks the refund returned.
  - A refund made in the provider's own dashboard is imported and announced too.
- `payment.refund_failed` fires once per new refusal (the first, or a changed reason), not on every retry. `final` says whether retrying has ended.
- `payment.dispute_opened` fires once per dispute and is followed by no refund or credit note. `payment.dispute_updated` fires for each newer report of a known dispute, and older or repeated reports are dropped.
- Channel names contain dots and underscores, so channel refs read like `#/channels/payment.refund_failed`.

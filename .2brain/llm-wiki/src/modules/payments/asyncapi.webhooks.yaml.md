---
source: src/modules/payments/asyncapi.webhooks.yaml
generated_at: 2026-12-15T06:24:10.309950+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the payments module's outbound webhook events (`payment.*`). It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which `src/modules/webhooks/asyncapi.yaml` declares. The bundler (`scripts/contracts/asyncapi-section-fragments.ts`) merges it into the `webhooks` section only while the module exists. `GET /webhooks/events` lists these events only while the module is registered. Each event uses the Standard Webhooks envelope `{ type, timestamp, data }`. The module's `publicEvents` (`module.ts`) is what actually fires them.

## Key elements
- **Channels** (all `x-read-rule: display:Payment`, all on `subscriberEndpoint`):
  - `payment.succeeded`: a payment settled.
  - `payment.failed`: an attempt was declined.
  - `payment.refunded`: a refund settled, in full or in part.
  - `payment.refund_failed`: the provider refused a refund or reported one failed.
  - `payment.refund_reversed`: the provider took back a settled refund.
  - `payment.dispute_opened`: the buyer's bank disputed a card payment.
  - `payment.dispute_updated`: a dispute changed.
- **Operations** (`action: send`): `webhookPaymentSucceeded`, `webhookPaymentFailed`, `webhookPaymentRefunded`, `webhookPaymentRefundFailed`, `webhookPaymentRefundReversed`, `webhookPaymentDisputeOpened` and `webhookPaymentDisputeUpdated`. Each is described as one-to-one with the same-named domain event.
- **Messages** (`components.messages`): one `Payment<X>Event` per channel. Each has `headers` set to `WebhookHeaders` and a `payload` set to a `Payment<X>Envelope` schema.
- **Schemas** (`components.schemas`), as far as visible:
  - `PaymentEventPayload`: `paymentId` and `orderId`.
  - `PaymentRefundedPayload`: adds `refundId`, `amount` and `currency`.
  - `PaymentRefundReversedPayload`: the same fields plus `failureReason`.
  - `PaymentRefundFailedPayload`: starts with `paymentId`, `orderId` and `refund`.
  - Every one of these schemas sets `additionalProperties: false`.

## Relationships
- **`openapi.yaml`** (same directory): `failureReason` in `PaymentRefundReversedPayload` `$ref`s `./openapi.yaml#/components/schemas/RefundFailureReason`. The bundler copies the schema in, so REST and event contracts share one closed list of codes.
- **`asyncapi.domain-events.yaml`**: each webhook operation is described as one-to-one with the domain event of the same name. This file is the public webhook counterpart.
- **`alerts.yaml`**: nothing in the visible content references it.

## Notes
- Deleting the module removes its events from the contract.
- `payment.failed` can fire more than once per order, because a failed payment can be retried with another method.
- `payment.refunded` fires once per refund and is never fired while a hand-paid refund waits for operator confirmation. It can fire again for the same `refundId` after `payment.refund_reversed`, once an operator marks the refund returned. Refunds made in the provider's dashboard are imported and announced too.
- `payment.refund_failed` fires once per new refusal (the first, or a changed reason), not on each retry. `final` marks the refusal that ends retrying.
- `payment.dispute_opened` fires once per dispute and is followed by no refund or credit note. The shop must answer before `evidenceDueBy`.
- `payment.dispute_updated` fires for each newer report of a known dispute. Older or repeated reports are dropped.
- After `payment.refund_reversed`, the refund is owed again another way. The credit note issued when it settled stays.

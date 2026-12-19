---
source: src/modules/payments/asyncapi.webhooks.yaml
source_sha256: 76e66b014b4c21625f5ca7e7742c2ab162245818ad08b65805c5d2e3f623e588
context_sha256: d63ad23bda0a7af4b1ee6080aefbe6f0dd04f9eb162996fa8cf207548b5ca891
generated_at: 2026-12-19T11:51:17.392635+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the payments module's outbound webhook events (`payment.*`). It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which `src/modules/webhooks/asyncapi.yaml` declares. The bundler (`scripts/contracts/asyncapi-section-fragments.ts`) merges it into the `webhooks` section only while the payments module exists. `GET /webhooks/events` lists these events only while the module is registered. Each event uses the Standard Webhooks envelope `{ type, timestamp, data }`.

## Key elements
- **`channels`**: seven channels, each with an `address` equal to its name, `x-read-rule: display:Payment`, the `subscriberEndpoint` server, and one message:
  - `payment.succeeded`: a payment settled.
  - `payment.failed`: a payment attempt was declined.
  - `payment.refunded`: a refund settled, in full or in part.
  - `payment.refund_failed`: the provider refused a refund or reported one failed.
  - `payment.refund_reversed`: the provider took back a refund it had settled.
  - `payment.dispute_opened`: the buyer's bank disputed a card payment.
  - `payment.dispute_updated`: a dispute changed.
- **`operations`**: one `action: send` operation per channel (`webhookPaymentSucceeded`, `webhookPaymentFailed`, `webhookPaymentRefunded`, `webhookPaymentRefundFailed`, `webhookPaymentRefundReversed`, `webhookPaymentDisputeOpened`, `webhookPaymentDisputeUpdated`). Each is described as one-to-one with the same-named domain event. Their descriptions record when each event fires:
  - `payment.failed` can fire more than once per order, because another payment method can be tried.
  - `payment.refunded` fires once per refund. It is not fired while a hand-paid refund waits for an operator to confirm it. It may fire again for the same `refundId` after a `payment.refund_reversed`. Refunds made in the provider's own dashboard are imported and announced too.
  - `payment.refund_failed` fires once per new refusal, not on every retry. A `final` flag says whether retrying has ended.
  - `payment.dispute_opened` fires once per dispute and is followed by no refund or credit note.
  - `payment.dispute_updated` fires for each newer report of a known dispute. Older or repeated reports are dropped.
- **`components.messages`**: `Payment{Succeeded,Failed,Refunded,RefundFailed,RefundReversed,DisputeOpened,DisputeUpdated}Event`. Each uses `WebhookHeaders` as headers and a matching `*Envelope` schema as payload.
- **`components.schemas`**: payload schemas defined in this file include `PaymentEventPayload` (`paymentId`, `orderId`), `PaymentRefundedPayload` (adds `refundId`, `amount`, `currency`), `PaymentRefundReversedPayload` (adds `failureReason`) and `PaymentRefundFailedPayload`. All use `additionalProperties: false`. The file continues with further schemas, including the `*Envelope` ones.

## Relationships
- `asyncapi.domain-events.yaml` is the companion contract for the internal domain events. Each webhook operation is described as one-to-one with a `payment.*` domain event of the same name.

## Notes
- Deleting the payments module removes these events from the contract.
- The module's own `./openapi.yaml` supplies `RefundFailureReason` via `$ref`. The bundler copies that schema in, so the REST and event contracts share one list of closed codes.
- Refs such as `#/components/schemas/Id` resolve only after bundling, not within this file.

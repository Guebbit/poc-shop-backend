---
source: src/modules/webhooks/asyncapi.domain-events.yaml
source_sha256: 9c9952fdc5e189a35526410a938b6c3dd0bbf6aa83dac0bffbacc7ea9eafd908
<<<<<<< HEAD
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T06:33:44.010877+00:00
=======
context_sha256: 10951dca8d967bee388db2b9735873b20366de7bcb5036591daae2cd916cb9d5
generated_at: 2026-12-19T06:25:32.629146+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/asyncapi.domain-events.yaml

## Purpose
<<<<<<< HEAD
An AsyncAPI fragment (not a full document) declaring the domain events the webhooks module emits. It is merged into the `domain-events` section of the shared domain-events contract and is backend-only. Currently it defines one event: a webhook subscription being auto-disabled after repeated delivery failures.

## Key elements
- **Channel `domain.webhook.subscription_auto_disabled`**: address `webhook.subscription_auto_disabled`, `x-transport: in-process`. It carries the `WebhookSubscriptionAutoDisabledDomainEvent` message.
- **Operation `domainWebhookSubscriptionAutoDisabled`**: `action: send` on that channel. Its summary says the event is emitted once, by the call that actually disabled the subscription.
- **Message `WebhookSubscriptionAutoDisabledDomainEvent`**: titled "Webhook subscription auto disabled". Its payload is the schema below.
- **Schema `WebhookSubscriptionAutoDisabledDomainEventPayload`**: an object with all fields required and `additionalProperties: false`:
  - `tenantId` (string)
  - `subscriptionId` (string)
  - `disabledAt` (string, an ISO instant). A later re-enable followed by another disable counts as a new situation.

## Relationships
- The graph shows no dependencies for this file. It only declares the contract for the event.
- The channel description says a subscriber may turn the event into a notice for the staff who manage webhooks.

## Notes
- It is a fragment, so `$ref`s such as `#/components/messages/...` resolve only after the merge.
- The operation's message `$ref` is split across two lines with a `\` continuation inside a double-quoted string. The pieces join into `.../WebhookSubscriptionAutoDisabledDomainEvent`, so don't add whitespace there.
- The event is emitted once, by the call that actually disabled the subscription, so there are no duplicates.
- The transport is in-process, so it is not an external network channel.
=======
An AsyncAPI fragment (not a full document) that declares the domain events the webhooks module emits. Per its header comment, it is merged into the `domain-events` section of the shared contracts' `asyncapi.domain-events.yaml` and is backend-only. Today it describes one event: a webhook subscription being auto-disabled after repeated delivery failures.

## Key elements
- **Channel `domain.webhook.subscription_auto_disabled`**: address `webhook.subscription_auto_disabled`, transport `x-transport: in-process`. It carries the `WebhookSubscriptionAutoDisabledDomainEvent` message. Its description says a subscriber may turn the event into a notice for the staff who manage webhooks.
- **Operation `domainWebhookSubscriptionAutoDisabled`**: `action: send` on that channel. The event is emitted once, by the call in `src/modules/webhooks/services/attempt.ts` that actually disabled the subscription.
- **Message `WebhookSubscriptionAutoDisabledDomainEvent`**: titled "Webhook subscription auto disabled". Its payload is the schema below.
- **Schema `WebhookSubscriptionAutoDisabledDomainEventPayload`**: an object with required string fields `tenantId`, `subscriptionId` and `disabledAt`. `disabledAt` is the ISO instant of the disable. `additionalProperties` is `false`.

## Relationships
- `src/modules/webhooks/openapi.yaml` is the module's other contract file and sits next to this one. This file covers the events the module emits. Nothing in this file references the OpenAPI file directly.

## Notes
- Since this is a fragment, the `$ref`s only resolve once it is merged into the combined document.
- The operation's message `$ref` is a double-quoted string folded with a `\` line continuation, which splits `WebhookSubscriptionAutoDisabledDomainEvent` across two lines. Keep the folding intact when editing, so the name still resolves to the message under the channel.
- `disabledAt` is an ISO instant on purpose. A later re-enable followed by another disable counts as a new situation, so it produces a new event.
- Emission is once per disable, by the call that actually performed it.
>>>>>>> core

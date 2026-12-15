---
source: src/modules/webhooks/asyncapi.domain-events.yaml
source_sha256: 9c9952fdc5e189a35526410a938b6c3dd0bbf6aa83dac0bffbacc7ea9eafd908
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T06:33:44.010877+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/asyncapi.domain-events.yaml

## Purpose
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

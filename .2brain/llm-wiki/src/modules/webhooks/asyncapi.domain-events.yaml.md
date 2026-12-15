---
source: src/modules/webhooks/asyncapi.domain-events.yaml
generated_at: 2026-12-14T14:49:37.279451+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a standalone document) declaring the domain events the webhooks module emits. Per its header comment, it is merged into the `domain-events` section of the shared contracts AsyncAPI file and is backend-only.

## Key elements
- **Channel `domain.webhook.subscription_auto_disabled`**: address `webhook.subscription_auto_disabled`, transport `in-process`. Fired when repeated delivery failures switch a subscription off (described as happening in `services/attempt.ts` within the webhooks module). It is emitted once, by the call that actually disabled the subscription. A subscriber may turn it into a notice for staff who manage webhooks.
- **Operation `domainWebhookSubscriptionAutoDisabled`**: `action: send` on that channel, referencing the message through the channel's `messages` path.
- **Message `WebhookSubscriptionAutoDisabledDomainEvent`**: titled "Webhook subscription auto disabled"; its payload is the schema below.
- **Schema `WebhookSubscriptionAutoDisabledDomainEventPayload`**: an object with `additionalProperties: false` and these required string fields:
  - `tenantId`
  - `subscriptionId`
  - `disabledAt`: an ISO instant, so a later re-enable followed by another disable counts as a new situation.

## Relationships
No graph neighbors; this file has no tracked dependencies in the graph. Its comments and descriptions mention other files only as prose context (the parent contract file it is merged into, and the code that performs the auto-disable).

## Notes
- Because this is a fragment, the `$ref`s (`#/channels/...`, `#/components/...`) resolve only after merging into the parent document.
- The operation's message `$ref` is split across two lines with a `\` continuation inside a double-quoted YAML string. Keep that quoting if you edit it.
- The payload schema is closed (`additionalProperties: false`), so adding a field means changing the schema.

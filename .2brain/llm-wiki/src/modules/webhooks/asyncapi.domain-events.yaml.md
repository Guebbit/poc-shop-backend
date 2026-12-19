---
source: src/modules/webhooks/asyncapi.domain-events.yaml
generated_at: 2026-12-19T12:24:38.352652+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the webhooks module emits. Per its header, it is merged into the `domain-events` section of the shared contracts' `asyncapi.domain-events.yaml` and is backend-only.

## Key elements
- **Channel `domain.webhook.subscription_auto_disabled`**: address `webhook.subscription_auto_disabled`, transport `in-process`. It carries one message. It fires when repeated delivery failures switch a subscription off (`services/attempt.ts` in the webhooks module). It is emitted once, by the call that actually disabled the subscription. A subscriber may turn it into a notice for staff who manage webhooks.
- **Operation `domainWebhookSubscriptionAutoDisabled`**: `action: send` on that channel. Its message `$ref` is a long channel-scoped pointer, with the string wrapped across lines in the YAML.
- **Message `WebhookSubscriptionAutoDisabledDomainEvent`**: titled "Webhook subscription auto disabled". Its payload is `WebhookSubscriptionAutoDisabledDomainEventPayload`.
- **Schema `WebhookSubscriptionAutoDisabledDomainEventPayload`**: an object with `additionalProperties: false`. All three fields are required strings:
  - `tenantId`
  - `subscriptionId`
  - `disabledAt`: the ISO instant the subscription was disabled. A later re-enable and disable counts as a new situation.

## Relationships
- Sits next to `src/modules/webhooks/rules.yaml` in the webhooks module. This file shows no direct reference to it.

## Notes
- Because this is a fragment, `$ref`s such as `#/components/messages/...` resolve only after merging into the shared document.
- The event is emitted once, by the call that actually disabled the subscription. Consumers shouldn't expect repeats for the same disable.
- `disabledAt` makes each disable distinct, so a re-enable followed by another disable is a new event, not a duplicate.

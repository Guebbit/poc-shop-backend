---
source: src/modules/webhooks/services/actions.ts
source_sha256: 08b8a45d0df2078bb04342a10d4fa12c117ee1e581bbd32627d466097536424f
context_sha256: 554c44b807a416512f536ea6b117e76617d010694ef02ff602b63615ad9546cf
generated_at: 2026-12-14T14:55:51.435069+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/actions.ts

## Purpose
Centralises the rules for what a caller may do to a webhook subscription or delivery, so clients don't re-derive them. Each action flag requires the caller to hold the matching permission key (e.g. `update:WebhookSubscription`); without it the flag is `false`. State-dependent conditions are read from the stored subscription row, so list responses get an `actions` block without extra loading.

## Key elements
- `Standing` (interface): the caller's standing on subscriptions: `update` and `delete` booleans plus `reads(eventTypes)`, which is true when the caller may receive every event in the filter.
- `standingOn(caller)`: builds a `Standing` from a `TenantCaller`. It uses `holds(...)` for `update`/`delete` and `unreadableEventTypes(...)` for `reads`.
- `withSubscriptionActions(row, standing)`: takes a `StoredWebhookSubscription` list row and returns a `WebhookSubscription` with `actions` added. State comes from `row.enabled`, `row.secretIds.length` and `row.eventTypes`.
- `viewSubscription(subscription, caller)`: takes a full `WebhookSubscriptionDocument` and returns the wire form through `presentWebhookSubscription`. It computes `enabled` as `!disabledAt` and the secret count from `liveRingEntries(secrets)`.
- `deliveryActions(subscriptionEnabled, eventType, standing)`: returns `WebhookDeliveryActions` with `replay`.
- `subscriptionActions` (internal): the shared rule set over a `SubscriptionState` (`enabled`, `secretCount`, `eventTypes`):
  - `update` and `delete` follow the caller's permission.
  - `enable` needs `update` and a disabled subscription.
  - `disable` needs `update` and an enabled subscription.
  - `createSecret` needs `update` and the ability to read every event in the stored filter.
  - `deleteSecret` needs `update` and more than one secret.
- `deliveryActions` rule: `replay` needs `update`, an existing and enabled subscription, and read access to the delivery's event type.

## Relationships
- `src/kernel/ability.ts`: provides `holds`, which checks the permission keys.
- `src/modules/webhooks/services/catalog.ts`: provides `unreadableEventTypes`, which backs the `reads` check in `Standing`.
- `src/modules/webhooks/secrets.ts`: provides `liveRingEntries`, which counts live secrets on a document.
- `src/modules/webhooks/presenters.ts`: provides `presentWebhookSubscription`, which `viewSubscription` calls with the computed actions.
- `src/modules/webhooks/repository.ts` and `src/modules/webhooks/model.ts`: supply the `StoredWebhookSubscription` and `WebhookSubscriptionDocument` types.
- `src/types/index.ts`: supplies `TenantCaller`, `WebhookSubscription`, `WebhookSubscriptionActions` and `WebhookDeliveryActions`.
- The subscription controllers (`post-subscription*.ts`, `update-subscription.ts`) and the sibling services (`subscriptions.ts`, `deliveries.ts`) are neighbors in the graph. This file does not import them.

## Notes
- `deleteSecret` encodes that a secret ring never empties (the `deleteSecret` operation returns 422 for the last one), so at least two secrets must exist.
- `createSecret` depends on the stored event filter, because a newly minted secret signs for the whole filter.
- `deliveryActions` takes `subscriptionEnabled` from the caller. The file does not look up the subscription itself.
- The `*` event filter means "all events" for `reads`.

---
source: src/modules/webhooks/presenters.ts
source_sha256: c889f590c7c47af3dacad0d862b40c6d72a7331c9e0a59e56d17c066ff7ec628
context_sha256: bf8506b088ac522577002ed2ec745e38c1d99c67b1e10135295b63487b16807b
generated_at: 2026-12-14T14:54:34.554955+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/presenters.ts

## Purpose
Converts stored webhook documents into their wire shapes. Webhooks serves two resources, a subscription and its delivery log, so this file has one presenter for each. The `create` and `secrets` controllers add a one-time plaintext secret on top of the subscription presenter. All other subscription reads and the delivery reads return the presenters' output unchanged.

## Key elements
- `presentWebhookSubscription(document, actions)` takes a `WebhookSubscriptionDocument` and the caller's finished `WebhookSubscriptionActions`, and returns a `WebhookSubscription`. It spreads `document.toJSON()`, cast to `StoredWebhookSubscription`, adds `actions`, and wraps the result in `carryVersion(document, ...)`.
- `presentWebhookDelivery(document, actions, readsEvent)` takes a `WebhookDeliveryDocument`, the caller's `WebhookDeliveryActions` and a `readsEvent` flag, and returns a `WebhookDelivery`. It spreads `document.toJSON()`, cast to `Omit<WebhookDelivery, 'actions'>`, and adds `actions`. It includes `subjectId` only when `readsEvent` is true and the document has a `subjectId`.

## Relationships
- `src/modules/webhooks/model.ts`: supplies the `WebhookSubscriptionDocument` and `WebhookDeliveryDocument` types. The model's `toJSON` transform maps `_id` to `id`, collapses the secret ring to `secretIds` and derives `enabled`.
- `src/modules/webhooks/repository.ts`: supplies the `StoredWebhookSubscription` type, which names the shape the subscription's `toJSON` transform produces.
- `src/modules/webhooks/services/actions.ts`: builds the `actions` values, which arrive finished. `src/modules/webhooks/services/deliveries.ts` is a graph neighbor, but this file does not show how it uses the presenters.
- `src/infrastructure/persistence/versioning.ts`: `carryVersion` is used on the subscription output only.
- `src/types/index.ts` (imported as `@types`): defines the `WebhookSubscription`, `WebhookDelivery` and action types.

## Notes
- The documents are typed as stored, not as the wire shape. The `toJSON()` casts are therefore unchecked, and per the comments the contract tests cover the rest.
- The comments say `toJSON` leaves no date or id object (`serialize.ts`).
- `subjectId` is gated on event-read permission, which the caller passes in as `readsEvent`. Without it the field is omitted, not nulled.

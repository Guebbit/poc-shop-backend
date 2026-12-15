---
source: src/modules/webhooks/services/index.ts
source_sha256: 4934e62853281e8f13b593a39f53a64a84ee27a224489bf83ba06d7c0aa4164c
context_sha256: 7788ca589e4d6ac7ed3273e41ba3f9a7ffd15d72cc74cdc7c3d3ee4d1e544f3a
generated_at: 2026-12-14T14:57:01.085857+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/index.ts

## Purpose
Barrel for the webhooks module's services. It collects operations from the per-concern service files (`subscriptions`, `deliveries`, `publish`, `sweep`, `reencrypt`, `attempt`, `catalog`) into a single `webhooksService` object. Controllers call services through this object rather than importing the bare functions.

## Key elements
- `webhooksService`: the exported object. Its members are grouped below.
  - **Subscriptions** (from `./subscriptions`): `listSubscriptions`, `createSubscription`, `getSubscription`, `updateSubscription`, `enableSubscription`, `disableSubscription`, `createSubscriptionSecret`, `removeSubscriptionSecret`, `removeSubscription`, `forgetOwner`.
  - **Deliveries** (from `./deliveries`): `listDeliveries`, `getDelivery`, `replayDelivery`.
  - **Event fan-out** (from `./publish`): `subscribeToWebhookEvents`.
  - **Retry sweep** (from `./sweep`): `sweepDueWebhookDeliveries`, `sendDueWebhookDeliveries`.
  - **Secrets** (from `./reencrypt`): `reencryptWebhookSecrets`.
  - **Delivery core** (from `./attempt`): `processDeliveryJob`.
  - **Event catalog** (from `./catalog`): `listWebhookEventCatalog`, `registerWebhookCatalog`.
- Type re-exports: `WebhookEventCatalogEntry` (from `@types`), `SubscriptionWithMintedSecrets` and `SubscriptionListFilters` (from `./subscriptions`), `DeliveryListFilters` (from `./deliveries`).

## Relationships
- Each controller in `src/modules/webhooks/controllers/` is a consumer, covering subscription CRUD, enable/disable, secret create/delete, deliveries list/get/replay, and events. They are expected to call `webhooksService.*`.
- `src/modules/webhooks/module.ts` and `src/modules/webhooks/index.ts` are also neighbors. They are the module wiring and public entry, and presumably use this barrel or its types.

## Notes
- The file's header comment describes the split:
  - `subscriptions.ts` and `deliveries.ts` are the admin surface's two resources.
  - `attempt.ts` is the delivery core, shared by `deliveries.ts`'s replay and the queued worker.
  - `sweep.ts` is the retry sweep run by `sweep:webhook-retries`.
  - `publish.ts` is the domain-event fan-out.
- Some members are not admin-API operations. `sweepDueWebhookDeliveries`, `sendDueWebhookDeliveries`, `processDeliveryJob`, `subscribeToWebhookEvents`, and `reencryptWebhookSecrets` are for background or event wiring.

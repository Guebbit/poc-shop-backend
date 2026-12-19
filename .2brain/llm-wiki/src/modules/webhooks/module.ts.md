---
source: src/modules/webhooks/module.ts
source_sha256: ad1962c50698f08075878dd4d7e7bf505a91b43c14f4a8edf7a6a3012c2ec015
context_sha256: fff70dd577d1d90390b6c89da0587e6294b4355c063a3a30137c99531667765b
generated_at: 2026-12-19T12:25:19.798235+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/module.ts

## Purpose
Manifest entry for the `webhooks` module: outbound webhook subscriptions, the delivery log, and the admin surface over both. It subscribes to domain events that other modules' manifests declare as `publicEvents`, via the domain-event bus. This is a reverse edge, so the webhooks module never imports the publishing modules and they never import it.

## Key elements
- **`onRegistered(modules)`** (private): runs once all enabled modules are known. It does three things:
  - Calls `webhooksService.subscribeToWebhookEvents(resolvePublicEvents(modules))`.
  - Calls `webhooksService.registerWebhookCatalog(...)` with the module names.
  - Logs a warning if `isQueueEnabled()` is false. Without a broker, deliveries are sent by the per-minute retry sweep (`npm run job sweep:webhook-retries`) instead of immediately.
- **Default export** (`satisfies AppModule`): the manifest, with these fields:
  - `name: 'webhooks'`.
  - `mounts`: the `router` from `./routes` at `/webhooks`.
  - `jobs`: `webhooksJobs`.
  - `locales`: the `locales` directory next to this file.
  - `onRegistered`: the hook above.
  - `consumers`: one queue consumer, described below.
  - `config`: `[webhooksConfig.slice]`.
  - `reencrypt`: `webhooksService.reencryptWebhookSecrets`, because every subscription's signing-secret ring is encrypted at rest.
  - `personalData`: one entry, described below.
- **Consumer**:
  - Queue: `WORKER_CHANNELS.WEBHOOK_DELIVER`, kind `external`.
  - Handler: `webhooksService.processDeliveryJob`.
  - Schema: `WebhookDeliverJobPayloadSchema`.
  - `prefetch: 5`.
  - `fallbackSweep`: `webhooksService.sendDueWebhookDeliveries`.
- **`personalData`**: section `webhookOwnership`. `collect` resolves `undefined`, so the section never appears in an export. `erase` calls `webhooksService.forgetOwner(userId, session)`.

## Relationships
- `src/kernel/registry.ts` supplies the `AppModule` type and `resolvePublicEvents`, which turns each module's `publicEvents` into subscription targets.
- `src/modules/webhooks/services/index.ts` (`webhooksService`) holds all the behavior wired here: subscription, catalog registration, delivery processing, the sweep, re-encryption and owner erasure.
- `src/modules/webhooks/routes.ts` provides the router, `src/modules/webhooks/jobs.ts` the job definitions, and `src/modules/webhooks/config.ts` the config slice (secret-ring key, subscription cap, retention).
- `src/infrastructure/adapters/queue.ts` provides `isQueueEnabled`. Its delivery handling validates payloads against `schema` before the handler runs.
- `src/infrastructure/adapters/logger.ts` provides the logger used for the no-broker warning.
- `src/types/index.ts` provides `WORKER_CHANNELS` and `WebhookDeliverJobPayloadSchema`.
- `src/modules/webhooks/module.yaml` sits beside this file as the module's other descriptor.
- `src/modules/webhooks/tests/unit/module.test.ts` and `src/modules/webhooks/tests/integration/reencrypt.test.ts` exercise this manifest. `tests/cross-cutting/webhook-event-producers-core.test.ts`, `tests/cross-cutting/webhook-event-producers.test.ts`, `tests/integration/concurrency/cart-races.test.ts` and `tests/integration/erased-staff-attribution.test.ts` are graph neighbors too.

## Notes
- Subscription happens in `onRegistered`, not `subscribe()`. The full module list that `resolvePublicEvents` needs only exists at that point. The `locales` module follows the same pattern for its `translatables` lookup.
- The consumer has no guard in front of `processDeliveryJob`. The `schema` already rejects jobs missing required fields before the handler is called.
- `prefetch: 5` reflects that each job is one I/O-bound signed POST. A dead endpoint's hard timeout shouldn't let a burst of jobs pile up serially.
- `fallbackSweep` means that while the broker is down, no `jobs` row is created. The delivery row itself is the durable store.
- `ownerUserId` on a subscription is a pointer to the operator who configured the integration, not a copy of personal data. It is forgotten when that account is erased. No email is stored.

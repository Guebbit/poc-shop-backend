---
source: src/modules/webhooks/module.ts
source_sha256: ad1962c50698f08075878dd4d7e7bf505a91b43c14f4a8edf7a6a3012c2ec015
context_sha256: 6f12763f4c8aee2353b84adac764917da6bd16c8bb3383e53014401990536c63
generated_at: 2026-12-14T14:53:57.524285+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/module.ts

## Purpose
Manifest entry for the `webhooks` module (outbound webhooks: subscriptions, the delivery log, and the admin surface over both). It declares the module to the kernel registry and wires its routes, jobs, queue consumer, config, re-encryption and personal-data hooks. It reacts to any domain event that a registered module's manifest names in `publicEvents`, so the webhooks module never imports the modules that publish those events, and they never import it.

## Key elements
- **Default export** (`satisfies AppModule`): the manifest. Its fields are:
  - `name: 'webhooks'`.
  - `mounts`: the `router` from `./routes`, mounted at `/webhooks`.
  - `jobs`: `webhooksJobs`.
  - `locales`: the `locales` directory next to the module.
  - `config`: `[webhooksConfig.slice]`. This covers the secret-ring key, the subscription cap and the retention (see `./config`).
  - `reencrypt`: `webhooksService.reencryptWebhookSecrets`, because every subscription's signing-secret ring is encrypted at rest.
  - `personalData`: a single `webhookOwnership` section.
  - `onRegistered`: the registration hook described below.
  - `consumers`: the delivery queue consumer, described below.
- **`onRegistered(modules)`**: runs once all enabled modules are known. It does three things:
  - Calls `webhooksService.subscribeToWebhookEvents(resolvePublicEvents(modules))`.
  - Calls `webhooksService.registerWebhookCatalog(...)` with the module names.
  - Logs a warning through the logger if `isQueueEnabled()` is false. In that case deliveries go out through the per-minute retry sweep (`npm run job sweep:webhook-retries`) rather than immediately.
- **Consumer**: it reads `WORKER_CHANNELS.WEBHOOK_DELIVER` and has `kind: 'external'`. Its handler is `webhooksService.processDeliveryJob`, validated with `WebhookDeliverJobPayloadSchema`, and `prefetch` is 5. `fallbackSweep` is `webhooksService.sendDueWebhookDeliveries`.
- **`personalData`**: `collect` resolves `undefined`, so the section never appears in an export. `erase` calls `webhooksService.forgetOwner(userId, session)`.

## Relationships
- `src/kernel/registry.ts`: provides `AppModule` and `resolvePublicEvents`, which turns the modules' `publicEvents` declarations into event subscriptions.
- `src/modules/webhooks/services/index.ts`: `webhooksService` supplies all behavior: subscribing, catalog registration, delivery processing, the fallback sweep, re-encryption and owner erasure.
- `src/modules/webhooks/routes.ts`, `src/modules/webhooks/jobs.ts`, `src/modules/webhooks/config.ts`: supply the router, job list and config slice that the manifest mounts.
- `src/infrastructure/adapters/logger.ts` and `src/infrastructure/adapters/queue.ts`: `onRegistered` uses the logger's `warn` and the queue adapter's `isQueueEnabled()`. The consumer is processed through the queue adapter's `consumeFromQueue`.
- `src/types/index.ts`: supplies `WORKER_CHANNELS` and `WebhookDeliverJobPayloadSchema`.
- `src/modules/webhooks/module.yaml` and `src/modules/users/asyncapi.domain-events.yaml` are neighbors in the graph. The module imports neither of them.
- Tests: `src/modules/webhooks/tests/unit/module.test.ts` and `src/modules/webhooks/tests/integration/reencrypt.test.ts` cover this module. The cross-cutting `tests/cross-cutting/webhook-event-producers-core.test.ts` and `tests/cross-cutting/webhook-event-producers.test.ts`, and `tests/integration/concurrency/cart-races.test.ts`, are also related.

## Notes
- The subscription is made in `onRegistered`, not in `subscribe()`. The full module list that the registry lookup needs only exists at that point. The `locales` module builds its `translatables` lookup the same way.
- The consumer has no guard in front of the handler. `schema` already rejects jobs that are missing required fields before the handler is called.
- `prefetch: 5` is there because each job is one signed, I/O-bound POST. A dead endpoint's hard timeout must not let a burst of jobs pile up serially.
- With the broker down, the delivery row is its own durable store, so no `jobs` row is created. `fallbackSweep` picks up the due deliveries.
- `ownerUserId` on a subscription points at the operator who configured the integration, not at an export subject. It is a pointer only: no personal data is copied and no email is stored. The pointer is forgotten when that account is erased.

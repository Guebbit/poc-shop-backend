---
source: src/modules/webhooks/services/publish.ts
source_sha256: 3fee21bf0507634f608013a9962cfc05cf0da1f937783c14406b3ae079f00b1d
context_sha256: dc59fce76681e6d4301fe1a56b7757893449d835073429c0ef5f0c257d5140e9
generated_at: 2026-12-14T14:57:17.165579+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/publish.ts

## Purpose
The domain-event subscriber for the webhooks module. For every domain event that a registered module's manifest maps to a `PublicEventTarget`, it projects the payload to a public event, matches it against all enabled subscriptions' event filters, and fans out. Each match gets one delivery row and one queue message. This lets publishing modules stay free of any import from `webhooks`.

## Key elements
- **`subscribeToWebhookEvents(publicEvents)`** is the only export. It registers one listener per `[domainEventName, target]` entry and skips entries whose target is undefined. According to its docs, it runs once, from the `onRegistered` hook of the webhooks module's `module.ts`.
- **`subscribeToTarget`** (internal) registers one `onDomainEvent` listener. It calls `target.toPublicEvent(payload)` and fans out only if that returns a projection. It uses two documented casts: the event name to `DomainEventName`, and `toPublicEvent` back to a callable `(payload: unknown)`.
- **`fanOut`** (internal) loads enabled subscriptions and filters them with `matchesEventFilter`. It delivers to every match using `Promise.allSettled`, and logs each failure with the subscription id and event id. If any failed, it then throws one aggregate error.
- **`deliverToOne`** (internal) creates the delivery row. If a row was created, it calls `enqueueDeliveryAttempt`. If the row already existed, it does nothing.
- **`createDeliveryRow`** (internal) creates a `pending` row with `attempt: 1` and `nextAttemptAt: now`. A duplicate-key error on `(subscriptionId, eventId)` becomes `null`. `subjectId` is included only when the event has an `aggregateId`.

## Relationships
- **`@kernel/events`**: provides `onDomainEvent`, `DomainEventMeta` (`eventId`, `aggregateId`) and `DomainEventName`.
- **`@kernel/registry`**: provides the `PublicEventTarget` and `PublicEventProjection` types. The lookup comes from `resolvePublicEvents`.
- **`../repository`**: supplies the subscription repository (used to load enabled subscriptions) and the delivery repository (used to create delivery rows).
- **`../domain`**: `matchesEventFilter` matches the event type against each subscription's event types.
- **`../model`**: the `WebhookDeliveryDocument` and `WebhookSubscriptionDocument` types.
- **`./enqueue`**: `enqueueDeliveryAttempt(delivery)` queues the first attempt.
- **`@infrastructure/persistence/mongo-errors`**: `isDuplicateKey` detects a duplicate row.
- **`@infrastructure/adapters/logger`**: logs per-subscription fan-out failures.
- **Tests**: `tests/integration/kernel/outbox.test.ts` appears in the dependency graph as a related file.

## Notes
- **At-least-once delivery from the outbox**: `eventId` is the outbox row id when the event came through the outbox, so a redelivered event keeps its id and the unique index dedupes it. A plain in-process emit gets a fresh `randomUUID()`.
- **Shared `eventId`**: one `eventId` is shared across all subscriptions an event fans out to. It is the id consumers dedupe `webhook-id` on, per Standard Webhooks.
- **Failure handling**: the thrown aggregate error makes the event bus report `false`, and the outbox retries. On that retry, subscriptions that already have a row are skipped.
- **Fire-and-forget enqueue**: the file docs say a failed queue publish leaves the row `pending` and a `sweep:webhook-retries` job retries it. The row is not lost, only delayed to the sweep interval.
- **Unknown event names**: the registry is keyed by plain strings, so a name no module emits never fires.

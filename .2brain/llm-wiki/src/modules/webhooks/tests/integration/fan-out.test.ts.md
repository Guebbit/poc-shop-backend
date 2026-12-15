---
source: src/modules/webhooks/tests/integration/fan-out.test.ts
source_sha256: 726f604f73d69d7cf401a0589dece2af03229c076e50bcdb5994d3100667e295
context_sha256: a5dc317c184a76238d5750994edd924a7272272c46d6f378464c1c7e6fdb9932
generated_at: 2026-12-14T14:59:36.398738+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/fan-out.test.ts

## Purpose
Integration tests for webhook fan-out: when one public event is emitted, only an enabled subscription whose event-type filter matches gets a delivery row, and all rows from one event share the same `eventId` (the `webhook-id` consumers dedupe on). Disabled subscribers are treated as cut-off third parties, so sending them data would be a leak.

## Key elements
- `jest.mock('@infrastructure/adapters/queue', ...)` — stubs `publishToQueue` to resolve `true`, so no real queue is involved.
- `setupTestDb()` — sets up the test database for the suite.
- `afterEach(() => resetDomainEvents())` — clears domain-event handlers between tests.
- `subscribe(eventTypes, enabled)` — helper that saves a real subscription via `webhookSubscriptionRepository.create`. It uses tenant `TEST_TENANT_ID`, URL `https://example.invalid/hook`, zero `consecutiveFailures` and one secret from `mintRingSecret().entry`. When `enabled` is false it sets `disabledAt`.
- `announceSetup(meta?)` — helper that wires `subscribeToWebhookEvents` for `user.setup_requested` (mapped to a public event with `{ userId }`), then emits that domain event for `user_1`. The optional `meta` (`eventId`, `aggregateId`) mimics what the outbox relay supplies; a plain emit has none.
- `describe('webhook fan-out')` cases:
  - Only the enabled subscription with a matching filter gets a row. A disabled one and a non-matching `payment.succeeded` one get none.
  - Two subscriptions (a specific filter and `*`) receive rows with one shared `eventId`.
  - With outbox meta, the `aggregateId` is stored as `subjectId` on every row.
  - A plain emit leaves `subjectId` off the row entirely (`toObject()` lacks the property).
  - If creating one subscription's delivery rejects, the error is logged with `subscriptionId` and `error`. The emit resolves to `false` and the healthy subscription's row is still written.

## Relationships
- `@modules/webhooks/services/publish` (`src/modules/webhooks/services/publish.ts`) — `subscribeToWebhookEvents` is the code under test.
- `@kernel/events` (`src/kernel/events.ts`) — `emitDomainEvent` triggers the fan-out and `resetDomainEvents` cleans up.
- `@modules/webhooks/repository` (`src/modules/webhooks/repository.ts`) — `webhookSubscriptionRepository` creates fixtures. `webhookDeliveryRepository` is used to read back the resulting rows, and its `create` is spied on in the failure test.
- `@modules/webhooks/secrets` (`src/modules/webhooks/secrets.ts`) — `mintRingSecret` supplies the secret on each fixture subscription.
- `@infrastructure/adapters/logger` (`src/infrastructure/adapters/logger.ts`) — the `logger` is spied on to assert failure logging.
- `@tests/setup-test-db` and `@tests/callers` (`tests/support/setup-test-db.ts`, `tests/support/callers.ts`) — DB setup and `TEST_TENANT_ID`.

## Notes
- Assertions read deliveries via `findDue(10)`, so they assume rows are due and fewer than 10.
- The failure test wraps the original `create` via `bind`. It rejects only for the failing subscription and delegates to the real implementation for the rest.
- `jest.spyOn` is used without a restore in this file. It relies on whatever jest config handles mock reset or restore, which isn't visible here.

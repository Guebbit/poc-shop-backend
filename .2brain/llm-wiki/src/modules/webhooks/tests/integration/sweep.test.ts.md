---
source: src/modules/webhooks/tests/integration/sweep.test.ts
source_sha256: 961493b696df49893a7af775f3882177e9be89c563ce383b0bad4cb15ae27f4c
context_sha256: 74e3189ebeb0f5fe6e15524ccad3380c477cbd117f207de8a4e96abc147b0a5f
generated_at: 2026-12-14T15:00:50.728758+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/integration/sweep.test.ts

## Purpose
Integration tests for the webhook retry sweep (`src/modules/webhooks/services/sweep.ts`) running against a real test database, with the queue publisher and the delivery transport mocked. It covers what the sweep actually enqueues or sends, which `delivery.test.ts` never exercises because it calls `processDeliveryJob` directly against fixtures.

## Key elements
- `publishToQueueMock` / `isQueueEnabledMock`: mocks for `@infrastructure/adapters/queue`. A case chooses whether publish accepts and whether a broker is configured.
- `deliverWebhookMock`: replaces `deliverWebhook` from `transport/webhook-delivery` (the rest of that module stays real via `requireActual`). Cases assert which rows it ran for.
- `setupTestDb()` plus a `beforeEach` that resets the mocks to "queue enabled, publish succeeds".
- `createSubscription()`: saves a real subscription with one ring secret from `mintRingSecret()`.
- `createDue(subscription, eventId)`: saves a pending delivery that is already due.
- `overdueNow()`: reads the `webhook_deliveries_overdue` gauge from `metricsRegistry`. `get()` triggers `collect`, as a scrape does.
- Test groups:
  - **Queue path:**
    - A due pending row is published as `{ queue: WORKER_CHANNELS.WEBHOOK_DELIVER, payload: { deliveryId } }`, and the row stays `pending` (not claimed).
    - A stranded `in_flight` row with an expired lease is republished.
    - A row under a live lease, or a pending row not yet due, is ignored.
  - **Overdue gauge (`WebhookRetriesStalled` alert):** a pending row 5 minutes late gives 0. One 11 minutes late gives 1.
  - **No broker configured:** `sweepDueWebhookDeliveries` sends due rows itself and records the outcome (`succeeded`). It sends all 7 due rows once each, skips live-leased rows, and resolves even when one send throws.
  - **Broker configured but down (publish returns false):**
    - The cron sweep leaves the due row `pending`, without sending.
    - `sendDueWebhookDeliveries` (the worker fallback) sends it without publishing, and the row becomes `succeeded`.

## Relationships
- Exercises `sweepDueWebhookDeliveries` and `sendDueWebhookDeliveries` from `src/modules/webhooks/services/sweep.ts`.
- Seeds and inspects data through `webhookSubscriptionRepository` and `webhookDeliveryRepository` (`repository.ts`), typed by `WebhookSubscriptionDocument` from `model.ts`.
- Uses `mintRingSecret` from `secrets.ts` to build subscription secrets.
- Imports `@modules/webhooks/metrics` (`src/modules/webhooks/metrics.ts`) for its side effect only, registering the overdue gauge. It then reads the gauge via `metricsRegistry` from `metrics-registry.ts`.
- Takes `WORKER_CHANNELS` from `src/types/index.ts` and `TEST_TENANT_ID` from `tests/support/callers.ts`.
- `tests/support/setup-test-db.ts` supplies the database lifecycle.

## Notes
- The cron sweep deliberately does not send inline when a broker is configured but down. A worker does that through `sendDueWebhookDeliveries`, so sending in both places would deliver everything twice.
- The sweep does not claim rows (never sets `in_flight`). The test comments point to `sweep.ts`'s docblock for why duplicate publishes are safe.
- Delivery times are set relative to `Date.now()` with offsets of ±1 s, ±60 s and 5 or 11 minutes.
- Test addresses use `example.invalid`, so nothing real is contacted.

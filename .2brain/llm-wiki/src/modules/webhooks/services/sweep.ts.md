---
source: src/modules/webhooks/services/sweep.ts
generated_at: 2026-12-19T12:26:48.584370+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/sweep.ts

## Purpose
Implements the webhook retry sweep. It finds deliveries that are due for another attempt, including stranded `in_flight` rows whose lease has expired, and either publishes them to the queue or sends them directly. This is the "degrade, don't drop" rule run in the background, so a slow subscriber never slows the API.

## Key elements
- `sweepDueWebhookDeliveries()`: the cron job (`sweep:webhook-retries`, per minute). It publishes each due row without claiming it, so a worker sends it. If no broker is configured at all, it sends the row itself. If a broker is configured but down, it leaves the rows for a worker, because sending here too would double every delivery.
- `sendDueWebhookDeliveries()`: the worker's `fallbackSweep` while the broker is down. It sends each due row itself.
- `sweepWith(handle)` (internal): loads up to `SWEEP_BATCH_LIMIT` (200) due rows with `webhookDeliveryRepository.findDue`, logs the count, and runs `handle` over them.
- `handleInGroups` (internal): processes rows in groups of `INLINE_CONCURRENCY` (5) using `Promise.allSettled`. Each group settles before the next starts. Failures are logged as a count and the row is left for the next sweep.
- `publishOrSend` (internal): calls `enqueueDeliveryAttempt`. It falls back to `send` only if publishing failed and `isQueueEnabled()` is false.
- `send` (internal): calls `processDeliveryJob({ deliveryId })`, the same path a queue consumer runs.

## Relationships
- `src/modules/webhooks/repository.ts`: `webhookDeliveryRepository.findDue` supplies the rows. The lease-based claim design lives there.
- `src/modules/webhooks/services/attempt.ts`: `processDeliveryJob` performs the claim and the single real HTTP attempt.
- `src/modules/webhooks/services/enqueue.ts`: `enqueueDeliveryAttempt` publishes a row and reports whether it was published.
- `src/infrastructure/adapters/queue.ts`: `isQueueEnabled()` distinguishes "no broker configured" from "broker down".
- `src/infrastructure/adapters/logger.ts`: logs the sweep count and per-group failures.
- `src/modules/webhooks/model.ts`: provides the `WebhookDeliveryDocument` type.
- The two exported functions are the entry points for the cron job and the worker fallback. The neighbors `src/modules/webhooks/jobs.ts` and `src/modules/webhooks/services/index.ts` are the likely wiring points, but this file's content doesn't show how they connect.
- Tests: `src/modules/webhooks/tests/integration/sweep.test.ts` and `tests/unit/infrastructure/adapters/queue.test.ts`.

## Notes
- The sweep itself never claims a row. Only a worker, an admin replay, or a sweep's own inline send claims one.
- Publishing a row twice is safe. Whichever claim lands first makes the one real attempt, and every other delivery of the same message finds the row under a live lease.
- Webhooks never write a `jobs` row. The delivery row is the durable store.
- `INLINE_CONCURRENCY` is meant to match the consumer's `prefetch` in the webhooks module's `module.ts`. It keeps a dead endpoint's hard timeout from stacking serially past the sweep's one-minute cadence.
- The `Stryker disable` comment on the info log excludes it from mutation testing.

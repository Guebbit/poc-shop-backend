---
source: src/modules/webhooks/services/sweep.ts
source_sha256: 59112d553c8694233f21c9f570a52f397a5c08bd44c8d77924efb8ec93666ff8
context_sha256: 845ff027d46a48c2ada99019fbaf2416072278d27b1c737a49abacdf7dbb3dcf
<<<<<<< HEAD
generated_at: 2026-12-14T14:58:03.424560+00:00
=======
generated_at: 2026-12-19T06:26:39.110414+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/sweep.ts

## Purpose
<<<<<<< HEAD
Implements the webhook retry sweep: it finds deliveries that are due for another attempt (including stranded `in_flight` rows whose lease expired) and either publishes them to the queue or sends them directly. It follows the mailer's "degrade, don't drop" rule, running retries away from the request path so a slow subscriber never slows the API.

## Key elements
- `sweepDueWebhookDeliveries()`: the cron entry point (`sweep:webhook-retries`, per minute). Publishes each due row without claiming it, so a worker sends it. It sends inline only when no broker is configured at all.
- `sendDueWebhookDeliveries()`: the worker's `fallbackSweep` while the broker is down. It sends each due row itself through `processDeliveryJob`.
- `sweepWith(handle)`: loads up to `SWEEP_BATCH_LIMIT` (200) due rows via `webhookDeliveryRepository.findDue`, logs the count, and processes them with `handle`.
- `handleInGroups(rows, handle)`: processes rows in sequential groups of `INLINE_CONCURRENCY` (5) using `Promise.allSettled`. Failures are logged as an aggregate count and the sweep continues.
- `publishOrSend(delivery)`: calls `enqueueDeliveryAttempt`. If that did not publish, it sends inline only when `isQueueEnabled()` is false.
- `send(delivery)`: runs `processDeliveryJob({ deliveryId })`, the same path a queue consumer uses.

## Relationships
- `src/modules/webhooks/repository.ts`: supplies the due rows (via the repository's `findDue`). Claiming and leases are defined there.
- `src/modules/webhooks/services/attempt.ts`: `processDeliveryJob` makes the real claim and HTTP attempt.
- `src/modules/webhooks/services/enqueue.ts`: `enqueueDeliveryAttempt` publishes a delivery message and reports whether it was published.
- `src/infrastructure/adapters/queue.ts`: `isQueueEnabled()` distinguishes "no broker configured" from "broker configured but down".
- `src/infrastructure/adapters/logger.ts`: logs the sweep count and failed rows.
- `src/modules/webhooks/model.ts`: supplies the `WebhookDeliveryDocument` type.
- `src/modules/webhooks/jobs.ts` and `src/modules/webhooks/services/index.ts`: neighbors in the graph, but this file does not show how they use or call it. The header says the cron job is `sweep:webhook-retries` and the worker calls `sendDueWebhookDeliveries` as its `fallbackSweep`.
- `src/modules/webhooks/tests/integration/sweep.test.ts`: tests this module.
- `tests/unit/infrastructure/adapters/queue.test.ts`: a neighbor in the graph; this file does not show how it relates.

## Notes
- The sweep itself does not claim rows. Only a worker, an admin replay, or an inline send claims one. A row published twice is safe: the first claim does the one real HTTP attempt, and later deliveries find the row under a live lease.
- With a broker configured but down, the cron sweep deliberately leaves rows alone. The worker's fallback sends them, and sending here too would double every delivery.
- A failed row is only logged. Because claims are lease-based, it becomes due again on a later sweep.
- `INLINE_CONCURRENCY` is meant to match the consumer's `prefetch` (set in the webhooks module's `module.ts`, per the source comment). Its purpose is to keep a dead endpoint's hard timeout from stacking up serially past the sweep's own minute.
- Webhooks never write a `jobs` row. The delivery row is the durable store.
=======
Implements the webhook retry sweep. It finds deliveries that are due for another attempt, including `in_flight` rows whose lease has expired, and either publishes them to the queue or sends them directly. This is the "degrade, don't drop" path. It runs away from the request, so a slow subscriber never slows the API.

## Key elements
- `sweepDueWebhookDeliveries()` is the cron job (`sweep:webhook-retries`, per minute). It publishes each due row without claiming it, so a worker sends it. With no broker configured, it sends the row itself.
- `sendDueWebhookDeliveries()` is the worker's `fallbackSweep` while the broker is down. It sends each due row directly.
- `sweepWith(handle)` loads up to `SWEEP_BATCH_LIMIT` (200) due rows, logs the count, and processes them with `handle`.
- `handleInGroups` processes rows in groups of `INLINE_CONCURRENCY` (5) with `Promise.allSettled`. Each group settles before the next starts. Failures are logged as a count, and the failed row is left for the next sweep.
- `publishOrSend` calls `enqueueDeliveryAttempt`. It sends the row inline only if publishing failed and `isQueueEnabled()` is false.
- `send` calls `processDeliveryJob({ deliveryId })`, the same claim path a queue consumer uses.

## Relationships
- `src/modules/webhooks/repository.ts` supplies `webhookDeliveryRepository`, whose `findDue` loads the due rows. The lease design there is what makes a repeated publish safe.
- `src/modules/webhooks/services/attempt.ts` supplies `processDeliveryJob`, which does the claim and the HTTP attempt.
- `src/modules/webhooks/services/enqueue.ts` supplies `enqueueDeliveryAttempt`, which publishes the row to the queue.
- `src/infrastructure/adapters/queue.ts` supplies `isQueueEnabled`, which decides whether an unpublished row is sent inline or left for a worker.
- `src/infrastructure/adapters/logger.ts` is used for the sweep and failure logs.
- `src/modules/webhooks/model.ts` supplies the `WebhookDeliveryDocument` type.
- `src/modules/webhooks/services/index.ts` and `src/modules/webhooks/jobs.ts` are not imported by this file. Going by the header comments, they are the likely places where the cron job and the worker's `fallbackSweep` are wired to these exports. The file content doesn't confirm that.
- `src/modules/webhooks/tests/integration/sweep.test.ts` covers this file.

## Notes
- If a broker is configured but down, the cron sweep deliberately leaves the rows alone. Workers send them through `sendDueWebhookDeliveries`, and sending from the cron too would double every delivery.
- Publishing is safe to repeat. Only a worker, an admin replay, or a sweep's own inline send claims a row. Whichever claim lands first makes the one real HTTP attempt, and other copies find a live lease.
- Webhooks never write a `jobs` row. The delivery row is the durable store.
- `INLINE_CONCURRENCY` matches the consumer's `prefetch` in the webhooks module's `module.ts`. Groups run in sequence, so a dead endpoint's hard timeout can't stack up past the sweep's own minute.
>>>>>>> core

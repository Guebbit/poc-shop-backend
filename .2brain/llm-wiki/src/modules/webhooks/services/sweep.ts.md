---
source: src/modules/webhooks/services/sweep.ts
source_sha256: 59112d553c8694233f21c9f570a52f397a5c08bd44c8d77924efb8ec93666ff8
context_sha256: 845ff027d46a48c2ada99019fbaf2416072278d27b1c737a49abacdf7dbb3dcf
generated_at: 2026-12-14T14:58:03.424560+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/sweep.ts

## Purpose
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

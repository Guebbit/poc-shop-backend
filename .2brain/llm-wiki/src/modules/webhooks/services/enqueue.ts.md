---
source: src/modules/webhooks/services/enqueue.ts
source_sha256: e54b0a087d643bbaa1dcb9117d88890f6d34323de43c58493bbf67f8fb006186
context_sha256: 3346596014c2b4d02875ab105b6775878f3c1a7ae88c0c436440da15acdb1f84
generated_at: 2026-12-14T14:56:54.685394+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/enqueue.ts

## Purpose
Single place that publishes a webhook delivery row's next attempt to the worker queue. Both the fast path (`publish.ts`, right after a delivery row is created) and the retry sweep (`sweep.ts`, for rows already due) use it. It follows the Claim Check pattern: the message carries only the row's id, because the row is the source of truth for everything an attempt needs.

## Key elements
- `enqueueDeliveryAttempt(delivery)`: builds a `WebhookDeliverJobPayload` (`{ deliveryId: String(delivery._id) }`) and publishes it to the `WORKER_CHANNELS.WEBHOOK_DELIVER` queue. It returns `Promise<boolean>`: whether the broker accepted the message.

## Relationships
- **`src/infrastructure/adapters/queue.ts`**: supplies `publishToQueue`, which does the actual publish.
- **`src/modules/webhooks/model.ts`**: supplies the `WebhookDeliveryDocument` type for the input row.
- **`src/types/index.ts`**: supplies `WORKER_CHANNELS` (the queue name) and the `WebhookDeliverJobPayload` type.
- **`src/modules/webhooks/services/publish.ts`** and **`src/modules/webhooks/services/sweep.ts`**: the two callers. The `false` return is the sweep's cue to send the row itself.

## Notes
- This function never claims the row. Publishing an already-live row twice is safe, because the worker's own claim (in `./attempt.ts`) decides who makes the one real HTTP attempt.
- `false` means nobody will consume the message: there is no broker, or the broker refused it.
- The payload holds only the id, so the worker must load the row to get anything else.

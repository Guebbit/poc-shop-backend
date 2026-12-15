---
source: src/app/workers.ts
generated_at: 2026-12-14T10:44:50.686467+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/workers.ts

## Purpose
Registers queue consumers for the worker process in this build. It names the infrastructure queues (email, urgent email, image) directly, collects module-owned queues from enabled modules' manifests, and starts draining the durable fallback queue for the channels the process's role serves.

## Key elements
- `registerImageWriteback()`: builds the per-collection image writeback map from every enabled module's `imageTargets` (via `resolveImageTargets`) and passes a lookup to `registerImageWritebackResolver`. It is needed by both the worker and the web process, since the web process runs digest jobs inline when the broker is unconfigured or down.
- `allConsumers()` (private): returns every `ModuleConsumer` this build knows:
  - `EMAIL_QUEUE` → `handleEmailJob`, kind `external`, `prefetch: 5`.
  - `EMAIL_URGENT_QUEUE` → the same handler on its own consumer, kind `external`, `prefetch: 5`, so ordinary mail never waits ahead of urgent mail such as reset links.
  - `IMAGE_QUEUE` → `handleImageDigestJob`, kind `heavy`, `prefetch: 1`, because image work is CPU-bound.
  - `...resolveConsumers(enabledModules)`: module-declared consumers, with no edit needed here when a module adds one.
- `registerWorkers()`: the entry point for the worker process.
  - Does nothing if `isQueueEnabled()` is false.
  - Otherwise it reads `NODE_WORKER_ROLE` from `serverConfig()`.
  - It filters consumers with `isServedBy(role, consumer)` and calls `consumeFromQueue` for each, passing the queue, handler, schema and prefetch.
  - After all consumers are registered, it calls `startJobDrain(consumers, role)`.

## Relationships
- `src/infrastructure/adapters/queue.ts` supplies `consumeFromQueue`, `isQueueEnabled` and `EMAIL_URGENT_QUEUE`.
- `src/infrastructure/adapters/email.worker.ts` supplies `EMAIL_QUEUE` and `handleEmailJob`.
- `src/infrastructure/adapters/image.worker.ts` supplies `IMAGE_QUEUE`, `handleImageDigestJob` and `registerImageWritebackResolver`.
- `src/infrastructure/adapters/job-drain.ts` supplies `startJobDrain`, which drains held jobs for the same role.
- `src/infrastructure/adapters/job-kinds.ts` supplies `isServedBy`, which decides which consumers a role serves.
- `src/infrastructure/runtime/config.ts` supplies `serverConfig()` and the worker role.
- `src/kernel/registry.ts` supplies `resolveImageTargets`, `resolveConsumers` and the `ModuleConsumer` type.
- `src/modules.ts` supplies `enabledModules`.
- `src/types/index.ts` supplies the payload schemas `EmailJobPayloadSchema` and `ImageDigestJobPayloadSchema`.
- `src/infrastructure/adapters/logger.ts` is used for status messages.
- `registerWorkers` is meant to be called by the worker process, never the web process; the file's header comment refers to `src/worker.ts` as that entry point.
- Covered by `tests/unit/app/workers.test.ts` and `tests/integration/job-drain.test.ts`.

## Notes
- Modules cannot call `consumeFromQueue` themselves. They declare a `ModuleConsumer` in their manifest and this file registers it (see `src/kernel/registry.ts`).
- Handlers are invoked as `consumer.handler(message)` rather than passed detached, because a module's handler may be a method.
- Jobs held in the database while the broker is down are drained by the same role that consumes the live queue.
- `Stryker disable` comments mark the log lines as excluded from mutation testing.

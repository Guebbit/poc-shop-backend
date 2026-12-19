---
source: src/app/workers.ts
generated_at: 2026-12-19T10:53:50.937466+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/workers.ts

## Purpose
Registers the queue consumers for the worker process (`src/worker.ts`, as named in the file header). It is the assembly point that decides which queues this build consumes: the email and image queues are named directly, and module-owned queues are collected from enabled modules' manifests via `resolveConsumers`, so adding a module's consumer needs no edit here. It also starts the durable-fallback job drain for the same role.

## Key elements
- `registerImageWriteback()`: builds the per-collection image `imageTargets` map from `enabledModules` and passes a resolver to `registerImageWritebackResolver`. Both the worker and the web process need it, because the web process runs digest jobs inline when the broker is unconfigured or down.
- `registerWorkers()`: the main entry point, called once by the worker process.
  - If the queue is disabled, it logs and resolves immediately.
  - Otherwise it reads `NODE_WORKER_ROLE` from `serverConfig()` and keeps only the consumers that `isServedBy(role, consumer)` accepts.
  - It calls `consumeFromQueue` for each kept consumer.
  - Once all are registered, it calls `startJobDrain(consumers, role)`.
- `allConsumers()` (private): the full list of `ModuleConsumer` entries for any role:
  - `EMAIL_QUEUE`: kind `external`, `handleEmailJob`, `EmailJobPayloadSchema`, prefetch 5.
  - `EMAIL_URGENT_QUEUE`: the same handler as the email queue, on its own consumer so ordinary mail never waits ahead of urgent mail such as reset links. Kind `external`, prefetch 5.
  - `IMAGE_QUEUE`: kind `heavy`, `handleImageDigestJob`, `ImageDigestJobPayloadSchema`, prefetch 1.
  - The spread of `resolveConsumers(enabledModules)`.

## Relationships
- `src/app/worker-process.ts` and `src/app/process-boot.ts` are neighbors in the dependency graph. The file header says `src/worker.ts` runs this registration; the visible content doesn't show how those files call it.
- `src/infrastructure/adapters/queue.ts` supplies `consumeFromQueue`, `EMAIL_URGENT_QUEUE` and `isQueueEnabled`.
- `src/infrastructure/adapters/email.worker.ts` supplies `EMAIL_QUEUE` and `handleEmailJob`.
- `src/infrastructure/adapters/image.worker.ts` supplies `IMAGE_QUEUE`, `handleImageDigestJob` and `registerImageWritebackResolver`.
- `src/infrastructure/adapters/job-drain.ts` supplies `startJobDrain`.
- `src/infrastructure/adapters/job-kinds.ts` supplies `isServedBy`, which maps role to consumer kind.
- `src/infrastructure/adapters/logger.ts` supplies `logger`.
- `src/infrastructure/runtime/config.ts` supplies `serverConfig` (role).
- `src/kernel/registry.ts` supplies `resolveImageTargets`, `resolveConsumers` and the `ModuleConsumer` type.
- `src/modules.ts` supplies `enabledModules`.
- `src/types/index.ts` supplies the payload schemas.
- Tests: `tests/unit/app/workers.test.ts` and `tests/integration/job-drain.test.ts` are related. `tests/unit/scripts/ops/reencrypt.test.ts` is also a graph neighbor.

## Notes
- Modules cannot call `consumeFromQueue` themselves. They declare a `ModuleConsumer` in their manifest instead (see `src/kernel/registry.ts`).
- The handler is wrapped as `(message) => consumer.handler(message)` rather than passed detached, because a module's handler may be a method that needs its `this`.
- The prefetch values are deliberate. Mail is I/O-bound, so several jobs can be in flight. Image processing is CPU-bound, so it runs one at a time to avoid starving the process.
- The drain is started only after every consumer has registered. It covers jobs held in the database while the broker is down.
- The web process publishes jobs and never calls `registerWorkers`.

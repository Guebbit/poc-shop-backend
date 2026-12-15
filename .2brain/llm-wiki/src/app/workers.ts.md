---
source: src/app/workers.ts
source_sha256: b844b2624ee723b0a0c4143a9a922843c1fc054278248df89e3b6fd269c24bd5
context_sha256: 269b938654e6687b19d609068072a6128742dd9aafd7397b34b04d3d4398b3ca
generated_at: 2026-12-15T06:03:15.850588+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/workers.ts

## Purpose
Registers the queue consumers for the worker process (`src/worker.ts`). It is the assembly point that decides which queues this build consumes: the email and image queues are named directly, and module-owned queues are collected from each enabled module's manifest. It also starts the durable fallback job drain for the same channels.

## Key elements
- `registerImageWriteback()`: builds a collection-to-writeback lookup from `resolveImageTargets(enabledModules)` and passes it to `registerImageWritebackResolver`. Both process roles need it, because the web process runs digest jobs inline when the broker is unconfigured or down.
- `allConsumers()` (private): returns every consumer this build knows about.
  - `EMAIL_QUEUE`: kind `external`, `handleEmailJob`, `EmailJobPayloadSchema`, prefetch 5.
  - `EMAIL_URGENT_QUEUE`: same handler and schema as `EMAIL_QUEUE`, on its own consumer so ordinary mail never waits ahead of urgent mail such as reset links. Kind `external`, prefetch 5.
  - `IMAGE_QUEUE`: kind `heavy`, `handleImageDigestJob`, `ImageDigestJobPayloadSchema`, prefetch 1 because image work is CPU-bound.
  - `...resolveConsumers(enabledModules)`: every module-declared consumer, such as webhooks' `worker.webhook.deliver` and account's `worker.account.export`.
- `registerWorkers(): Promise<void>`: the main entry point.
  - It returns immediately, after logging, if `isQueueEnabled()` is false.
  - Otherwise it reads `NODE_WORKER_ROLE` from `serverConfig()` and keeps the consumers where `isServedBy(role, consumer)` is true.
  - It calls `consumeFromQueue` for each of those consumers.
  - Once all are registered, it calls `startJobDrain(consumers, role)`. The drain is given the full consumer list, not the role-filtered one.

## Relationships
- `src/infrastructure/adapters/queue.ts`: supplies `consumeFromQueue`, `isQueueEnabled` and `EMAIL_URGENT_QUEUE`.
- `src/infrastructure/adapters/job-kinds.ts` (`isServedBy`): filters consumers by role.
- `src/infrastructure/adapters/job-drain.ts` (`startJobDrain`): drains jobs held in the database while the broker is down.
- `src/kernel/registry.ts`: supplies `resolveImageTargets`, `resolveConsumers` and the `ModuleConsumer` type.
- `src/modules.ts` (`enabledModules`): the list of modules the registry functions read.
- `src/types/index.ts`: supplies the email and image payload schemas.
- `src/infrastructure/runtime/config.ts` (`serverConfig`) and `src/infrastructure/adapters/logger.ts`: supply the role and logging.
- `src/app/worker-process.ts` and `src/app/process-boot.ts`: `registerWorkers` is meant to be called by the worker process and `registerImageWriteback` by process boot. These callers are inferred from the doc comments and the neighbor list, not shown in this file.
- `tests/unit/app/workers.test.ts` and `tests/integration/job-drain.test.ts` cover this file, going by the neighbor list.

## Notes
- A module cannot call `consumeFromQueue` itself. Modules declare a `ModuleConsumer` in their manifest and this file registers it (see `src/kernel/registry.ts`).
- The handler is wrapped as `(message) => consumer.handler(message)` rather than passed detached, because a module's handler may be a method.
- `registerWorkers` is meant for the worker process only. The web process publishes jobs and does not consume them.
- Stryker mutation-testing disables are placed on the log lines.

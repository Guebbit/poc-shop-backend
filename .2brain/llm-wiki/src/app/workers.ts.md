---
source: src/app/workers.ts
source_sha256: b844b2624ee723b0a0c4143a9a922843c1fc054278248df89e3b6fd269c24bd5
context_sha256: 269b938654e6687b19d609068072a6128742dd9aafd7397b34b04d3d4398b3ca
<<<<<<< HEAD
generated_at: 2026-12-15T06:03:15.850588+00:00
=======
generated_at: 2026-12-19T06:12:08.534961+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/app/workers.ts

## Purpose
<<<<<<< HEAD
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
=======
Queue-consumer registration for the worker process. It assembles the full list of consumers for this build (email, urgent email, image digest, plus every enabled module's own consumers) and registers the ones the process's role serves. It also starts draining the durable fallback queue for those same channels.

## Key elements
- **`registerImageWriteback()`**: Builds the per-collection image writeback map from `resolveImageTargets(enabledModules)` and passes a resolver to `registerImageWritebackResolver`. Both process roles need it. The worker runs the digest job, and the web process runs it inline when the broker is unconfigured or down. This is the one place that sees every module's `imageTargets`.
- **`allConsumers()`** (private): Returns the `ModuleConsumer[]` list:
  - `EMAIL_QUEUE` and `EMAIL_URGENT_QUEUE` (kind `external`): both use `handleEmailJob` and `EmailJobPayloadSchema`, with `prefetch: 5`.
  - `IMAGE_QUEUE` (kind `heavy`): uses `handleImageDigestJob` and `ImageDigestJobPayloadSchema`, with `prefetch: 1`.
  - Module-declared consumers from `resolveConsumers(enabledModules)`, so new modules need no edit here.
- **`registerWorkers()`**: Returns a `Promise<void>`.
  - If `isQueueEnabled()` is false, it logs and resolves without doing anything.
  - Otherwise it reads `NODE_WORKER_ROLE` from `serverConfig()` and filters consumers with `isServedBy(role, consumer)`.
  - It calls `consumeFromQueue` for each remaining consumer, then calls `startJobDrain(consumers, role)` and logs completion.

## Relationships
- **`src/infrastructure/adapters/queue.ts`**: provides `consumeFromQueue`, `isQueueEnabled` and `EMAIL_URGENT_QUEUE`.
- **`src/infrastructure/adapters/email.worker.ts` / `src/infrastructure/adapters/image.worker.ts`**: supply the queue names and handlers wired directly here. `image.worker.ts` also supplies `registerImageWritebackResolver`.
- **`src/infrastructure/adapters/job-kinds.ts`**: `isServedBy` decides which consumers a role serves.
- **`src/infrastructure/adapters/job-drain.ts`**: `startJobDrain` drains jobs held in the database while the broker is down.
- **`src/kernel/registry.ts`**: provides `resolveConsumers`, `resolveImageTargets` and the `ModuleConsumer` type.
- **`src/modules.ts`**: provides `enabledModules`, the source of module consumers and image targets.
- **`src/types/index.ts`**: provides the payload schemas.
- **`src/infrastructure/runtime/config.ts`** (`serverConfig`) and **`src/infrastructure/adapters/logger.ts`**: supply the role and the logging.
- **Callers**: the worker process calls `registerWorkers` (`src/app/worker-process.ts` is a graph neighbor). Both roles use `registerImageWriteback`, though the file doesn't show where it is called. `src/app/process-boot.ts` is a graph neighbor, but this file doesn't show how it is involved.
- **Tests**: `tests/unit/app/workers.test.ts` and `tests/integration/job-drain.test.ts` are related. `tests/unit/scripts/ops/reencrypt.test.ts` is also a graph neighbor.

## Notes
- The web process only publishes jobs and never calls `registerWorkers`.
- Module handlers are called as `consumer.handler(message)` rather than detached, because a module's handler may be a method.
- A module cannot call `consumeFromQueue` itself. It declares consumers in its manifest, and this file collects them. See `ModuleConsumer` in `src/kernel/registry.ts`.
- The urgent mail queue reuses the same handler on its own consumer, so ordinary mail never queues ahead of a reset link.
- `// Stryker disable` comments mark the log lines as excluded from mutation testing.
>>>>>>> core

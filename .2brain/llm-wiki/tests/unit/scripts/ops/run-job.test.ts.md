---
source: tests/unit/scripts/ops/run-job.test.ts
source_sha256: abaad2a84ef9ac98bdc3435e0d3b6e7855416c36b4d81d58d96170c7ea879ac7
context_sha256: e97c5317ec5dc785ccddfbedb658868cb16d03ed17db6e54f7045190e7d8cb1f
generated_at: 2026-12-14T16:48:02.049947+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/ops/run-job.test.ts

## Purpose
Tests `scripts/ops/run-job.ts` through its real entry point, checking only its teardown: what gets closed after the job finishes, and in what order. The job and every connection are stubbed, so the job logic itself (covered by the modules' own tests) is not exercised here.

## Key elements
- **Module mocks** – `node:util` (`parseArgs` is overridden to return `positionals: ['test:job']`, since the sandbox cannot set real process arguments), `src/modules` (`enabledModules: []`), `src/app/jobs` (one `test:job` job with a resolved `run`), `scripts/ops/prepare-job`, `@infrastructure/runtime/database`, `@infrastructure/adapters/queue`, `@infrastructure/adapters/pubsub`, `@infrastructure/persistence/lease`, `@app/config` and `@app/development-doubles`.
- **`ORIGINAL_EXIT_CODE` / `afterEach`** – restores `process.exitCode` and clears all mocks after each case.
- **Teardown test** – `stops pub/sub only after the queue has stopped, since a queued consumer may still publish`:
  - `stopQueue` is mocked to resolve after a 20 ms timer, pushing `'queue stopped'` to a `calls` array.
  - `stopPubSub` is mocked to push `'pub/sub stopped'`.
  - The script is imported inside `jest.isolateModulesAsync`. The test polls every 5 ms, up to 500 times, until both calls are recorded, and throws `the script never reached its cleanup` otherwise.
  - It asserts that `calls` equals `['queue stopped', 'pub/sub stopped']`.

## Relationships
- `src/infrastructure/adapters/queue.ts`: `stopQueue` is imported and stubbed with a delayed resolution. `boundQueueRetries` is also stubbed.
- `src/infrastructure/adapters/pubsub.ts`: `stopPubSub` is imported and stubbed to record when it is called. The test verifies it runs after the queue has stopped.

## Notes
- The script is imported for its side effects, since it runs on import. `isolateModulesAsync` gives each import a fresh module registry.
- The comments say the outcome record (`recordJobOutcome`), the environment gate and the development doubles are covered by `run-script.test.ts`, so they are only stubbed here.
- The ordering exists because a queued consumer may still publish while the queue is draining.

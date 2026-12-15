---
source: src/infrastructure/adapters/job-dispatch.ts
source_sha256: b292801868df189d0e394d992cdfe83903ae3e78bf95e28211d7d0123d3941f0
context_sha256: 2ab7730999514a942638f4aa34eb0aa4b8b6266064970eeeba6fda7c616576cb
generated_at: 2026-12-14T10:49:08.053814+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/job-dispatch.ts

## Purpose
Single entry point for producers to hand off a background job. It publishes the job to the broker; if the broker is configured but down, it stores the job in a durable fallback queue instead. This keeps a broker outage from pushing mail sending, image decoding, or account exports onto web request threads, and it never drops jobs.

## Key elements
- `DispatchOutcome`: `'published' | 'held' | 'inline'`, which says where the job went.
  - `published`: the broker confirmed it.
  - `held`: the broker is down, so the job was stored via `holdJob`. A worker drains it later from `jobs` (`job-drain.ts`, per the module header).
  - `inline`: the caller must run the work itself.
- `dispatchJob(options)`: takes `PublishOptions<TPayload>` (a queue and a JSON-serializable payload) and returns `Promise<DispatchOutcome>`. The flow is:
  1. Call `publishToQueue`. If it returns truthy, the outcome is `published`.
  2. If `isQueueEnabled()` is false, the outcome is `inline`. No broker is configured, so no queue consumer exists.
  3. Otherwise call `holdJob(queue, payload)`. On success the outcome is `held`. If the store rejects, it logs an error and returns `inline`.

## Relationships
- `queue.ts`: supplies `publishToQueue`, `isQueueEnabled` and the `PublishOptions` type that define the broker path.
- `job-store.ts` (persistence): supplies `holdJob`, the durable fallback store.
- `logger.ts`: used to log an error when holding a job fails.
- `image.worker.ts`, `mailer.ts`, `export.ts`: listed neighbors of this file. The header names mail, image decode and account export as the workloads this protects, but the visible code does not show how they call it.
- `job-dispatch.test.ts` and `image.worker.test.ts`: unit tests covering this file and its neighbor.

## Notes
- `inline` has two causes: no broker configured (development or integration tests), or the fallback store failing. The second case is logged, so it can be told apart from the first only in the logs.
- When the broker is configured but down, the job is never run inline unless the fallback store also fails.
- The `Stryker disable` comment excludes the error log call from mutation testing.
- See `docs/understand/rabbitmq.md#when-the-broker-is-down` for the broader design.

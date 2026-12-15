---
source: src/modules/observability/services/parked-jobs.ts
source_sha256: 741c046f85530145f69e78d7f6471da348a5ae9148bddcc1b4b791af29f87109
context_sha256: fbdf0fbfdd140a16fd8c44d18a68d792e5695cc068555ec5b01e0f6452d3c014
generated_at: 2026-12-14T13:15:06.565603+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/parked-jobs.ts

## Purpose
Provides the queue half of `GET /observability/health`. It reports each worker queue's current dead-letter ("parked") depth, read live from the broker. It does real I/O, because a queue's parked count isn't held in this process's memory. This is the same reasoning `job-health.ts` gives for its `leases` query. It differs from `dependency-health.ts`, which does no I/O.

## Key elements
- `queueHealth()` is the file's only export. It takes no arguments and returns `Promise<ObservabilityHealthQueue[]>`. It simply delegates to `parkedCounts()`.
  - The result is in the wire shape declared by `ObservabilityHealth.queues`.
  - For a queue `parkedCounts` can't reach, the result omits that queue rather than zero-filling it. A partial answer is preferred over a false "nothing is parked." The reasoning is documented on `parkedCounts`.

## Relationships
- `src/infrastructure/adapters/queue.ts` provides `parkedCounts`, which does the broker read. This file is a thin wrapper around it.
- `src/types/index.ts` provides the `ObservabilityHealthQueue` type (imported via the `@types` alias).
- `src/modules/observability/services/health.ts` and `src/modules/observability/services/index.ts` are graph neighbors. The file content doesn't show how they use it, but the docblock ties it to the `/observability/health` endpoint.
- `src/modules/observability/tests/unit/parked-jobs.test.ts` is the unit test for this module.

## Notes
- The module docblock points to `docs/modules/observability.md#alert-rules` for related alerting context.
- This function performs I/O on every call, so callers should expect broker latency and failures. This differs from the in-memory sibling `dependency-health.ts`.

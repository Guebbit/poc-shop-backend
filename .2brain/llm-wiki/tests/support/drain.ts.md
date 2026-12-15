---
source: tests/support/drain.ts
source_sha256: d7ba2aaae247fb02d6fbe9cbb9b7aa55dca2c567fc04b0a44cb806ae3415b829
context_sha256: d8c344ac0955edef99135281b2c24e082226d3188017a66fee3eea6c0ecbcd04
generated_at: 2026-12-14T16:00:01.385574+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/drain.ts

## Purpose
Test helper that lets the background half of a journey step finish before assertions run. Journeys assert on end states, and some of those are written after the HTTP response: outbox rows delivered to listeners, and scheduled sweeps that run on a timer in production. This file triggers both on demand.

## Key elements
- `JOBS` (module-private): a `Map` of every declared job by name, built from `appJobs` plus `resolveJobs(enabledModules)`.
- `runJob(name)`: runs one declared job once, in-process, and returns whatever the job resolves. Throws `Error("no job named <name>")` if the name is unknown. Its doc comment says it is the same function `POST /__test/jobs/:name` calls.
- `drain(...jobs)`: calls `settleOutboxNudges()`, runs each named job sequentially in the given order via `runJob`, then calls `settleOutboxNudges()` again so anything the jobs announced is delivered.

## Relationships
- `src/app/jobs.ts`: supplies `appJobs`, the app-level jobs included in `JOBS`.
- `src/modules.ts`: supplies `enabledModules`, whose jobs are collected through `resolveJobs`.
- `src/kernel/registry.ts`: provides `resolveJobs`, which turns the enabled modules into their job list.
- `src/kernel/outbox.ts`: provides `settleOutboxNudges`, used to deliver pending outbox rows before and after the jobs.
- Journey tests (`tests/integration/journeys/*`: published-note, receiver-stays-down, account security life, integrator start-to-finish, bought-returned-refunded, quiet-for-three-years, hold-never-paid, provider-disagrees) and `src/modules/returns/tests/integration/proof-of-sending.test.ts` depend on this file, so they can call `drain`/`runJob` between steps and assertions.

## Notes
- The job map is built once at module load, so only jobs declared by `appJobs` and the enabled modules are runnable.
- Job names are plain strings (e.g. `sweep:reservations`); a typo fails at call time, not compile time.
- Jobs run one at a time in argument order, not in parallel.
- Calling `drain()` with no arguments just settles the outbox (twice).

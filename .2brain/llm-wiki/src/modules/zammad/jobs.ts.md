---
source: src/modules/zammad/jobs.ts
source_sha256: 81c0f23d009a62271c55d29746dfe0b16d24525ce8b0ed64306a987f5d2a862e
context_sha256: 7739d1cf289b4d66aa5b1c54addc9aa7148d41b30f206e8dd8df9648e661e73f
generated_at: 2026-12-14T15:07:59.408672+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/jobs.ts

## Purpose
Declares the scheduled jobs owned by the `zammad` module. These are the safety-net minute pass that hands waiting messages over (the nudge after the `202` is the fast path), the pass that keeps customer profiles current, the erase sweep, and the daily retention pass. The kernel registry picks these declarations up and runs them.

## Key elements
- `zammadJobs`: a `readonly JobDeclaration[]` with four entries. Each entry spreads static job data from `zammadJobData` (`./jobs.generated`) and adds a `run` function and a `lease`.
  - `sweepZammadContacts` calls `zammadService.sweepContacts()` and logs `Zammad contact sweep done.` with the `handled` count. Lease TTL is 10 minutes.
  - `sweepZammadProfiles` calls `zammadService.sweepProfiles()` and logs `Zammad profile sweep done.` with `handled`. Lease TTL is 10 minutes.
  - `sweepZammadErasures` calls `zammadService.sweepErasures()` and logs `Zammad erase sweep done.` with `handled`. Lease TTL is 10 minutes.
  - `reapZammadRetention` calls `zammadService.reapRetention()`, discards the result and logs nothing. Lease TTL is 60 minutes.

## Relationships
- `src/kernel/registry.ts`: provides the `JobDeclaration` type that the array conforms to.
- `src/modules/zammad/services/index.ts`: provides `zammadService`, whose sweep and reap methods hold the actual work.
- `src/infrastructure/adapters/logger.ts`: provides `logger`, used to log the handled counts.
- `src/domain-primitives/time.ts`: provides `MINUTE_MS`, used for the lease TTLs.
- `src/modules/zammad/module.ts`: the module definition, which presumably consumes `zammadJobs`.
- `src/modules/zammad/tests/integration/handover.test.ts`, `erase-job.test.ts` and `retention.test.ts`: integration tests covering the handover, erase and retention jobs.

## Notes
- Job names and scheduling metadata are not defined in this file. They come from the generated `./jobs.generated` file (`zammadJobData`). See `docs/reference/ops.md#scheduled-jobs`.
- The retention job has a longer lease (60 minutes) than the three sweeps (10 minutes each).

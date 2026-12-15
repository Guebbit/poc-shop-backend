---
source: src/modules/observability/services/job-health.ts
source_sha256: 96221e9c8b7493a7fcd3a1d0ca18722d6fb56d7d25cd900890e749347ec35866
context_sha256: fa4131f51a9e128aebfd65aaa840e5762b881029bd826ddcb8390c78ccaed85d
generated_at: 2026-12-14T13:15:00.341805+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/job-health.ts

## Purpose
Provides the job half of `GET /observability/health`. It reports the last observed outcome of every crontab job by reading each job's `leases` document. The `leases` documents are written by `scripts/run-script.ts` for every job. The one job also wrapped in `withLease` has its document written by that wrapper too. Unlike `dependency-health.ts`, this module does I/O (one `leases` query). No in-process copy records when a job last finished or whether it succeeded.

## Key elements
- `jobHealth(): Promise<ObservabilityHealthJob[]>` is the only export. It calls `listLeaseSummaries()` and maps each summary to `{ name, lastSuccessAt, lastError }`.
  - `lastSuccessAt` is converted to an ISO-8601 string with `toISOString()`, using optional chaining on the summary's value.
  - `lastError` is passed through unchanged.

## Relationships
- `src/infrastructure/persistence/lease.ts` supplies `listLeaseSummaries`, the single data source.
- `src/types/index.ts` supplies the `ObservabilityHealthJob` type, which matches the wire shape the endpoint's `jobs` field declares.
- `src/modules/observability/services/health.ts` and `src/modules/observability/services/index.ts` are graph neighbors. Their interaction isn't visible in this file, so the endpoint aggregation and re-export wiring are not described here.
- `src/modules/observability/tests/unit/job-health.test.ts` is the unit test for this module.

## Notes
- Dates are serialized as ISO strings to match every other timestamp this endpoint reports.
- The file's doc comment points to `docs/reference/ops.md#scheduled-jobs` for background.

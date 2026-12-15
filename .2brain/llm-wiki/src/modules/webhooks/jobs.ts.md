---
source: src/modules/webhooks/jobs.ts
source_sha256: f6a322b41779f052072de786e733ddabe8cea0a3c8c5b2c0546d0924108a4d70
context_sha256: d72911a3b754a56d3646532084c31eb14690298f6472876d2934b287baa2b820
generated_at: 2026-12-14T14:53:05.799251+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/jobs.ts

## Purpose
Declares the scheduled jobs owned by the `webhooks` module. Currently this is a single job, the delivery retry sweep, which runs `sweepDueWebhookDeliveries()`. The file only wires job metadata to a run function so the kernel can register it. Further reference is in `docs/reference/ops.md#scheduled-jobs`.

## Key elements
- `webhooksJobs` — exported `readonly JobDeclaration[]` with one entry:
  - Spreads `webhooksJobData.sweepWebhookRetries`, imported from `./jobs.generated`. This supplies the job's declarative data.
  - Adds `run: () => sweepDueWebhookDeliveries()`.

## Relationships
- `src/kernel/registry.ts` — provides the `JobDeclaration` type (type-only import) that `webhooksJobs` conforms to.
- `src/modules/webhooks/services/sweep.ts` — provides `sweepDueWebhookDeliveries`, which the job's `run` calls.
- `src/modules/webhooks/module.ts` — a graph neighbor of this file. `webhooksJobs` is the module's job export, so the module definition presumably consumes it, but that wiring isn't visible in this file.
- `tests/integration/ops-webhook-retry-job.test.ts` and `tests/integration/ops-webhook-retry-job-shop.test.ts` — integration tests for the retry job. Their contents aren't visible here.

## Notes
- The job's metadata comes from `./jobs.generated` (`webhooksJobData`), not from this file. Check that generated file for the job's schedule and other declarative settings.
- `run` is a thin wrapper. The retry logic lives in `src/modules/webhooks/services/sweep.ts`.

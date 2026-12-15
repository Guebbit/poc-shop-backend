---
source: src/infrastructure/observability/metrics-queue.ts
source_sha256: d1094215636582fe8ccd5e220b538c79d03976a1dd490059b8eb5bde760a82c1
context_sha256: 971ce1a62849b6b2546d91b78accff4ead50b5b868f97bc6b77b1c9c7965f19b
generated_at: 2026-12-14T11:09:56.041390+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-queue.ts

## Purpose
Defines the Prometheus metrics for the job queue: a counter for jobs parked in a dead-letter queue, and two gauges over the durable fallback ("held jobs") queue. They make visible what otherwise appears only in a log line, or not at all: a held job has no TTL, so only an alert reveals that nobody is draining it. All metrics register against the shared `metricsRegistry`.

## Key elements
- `queueJobsDeadLetteredTotal`: a `Counter` for jobs parked in `<queue>.dead`. These are permanent rejections or jobs that exhausted every retry. Any nonzero rate is the alert signal. Its labels are bounded because queue names come from `WORKER_CHANNELS`, not request data.
- `HeldJobsSummary`: an interface with `channel`, `count` and `oldestCreatedAt`, holding the per-channel data the gauges need.
- `setHeldJobsReader(reader)`: registers the async function that returns `HeldJobsSummary[]`. It is meant to be called once by the owner of the `jobs` collection.
- `queueHeldJobsGauge`: the number of jobs waiting in the fallback queue, per channel. A channel with no held jobs is absent.
- `queueHeldJobsOldestAgeGauge`: the age in seconds of the oldest held job per channel, clamped to a minimum of 0. Above 15 minutes triggers the `HeldJobsStuck` alert.
- `withHeldJobs` (private): a shared helper for the gauges' `collect()` callbacks. It calls the reader and passes the result to the gauge's `apply` callback.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: supplies `metricsRegistry`, which every metric here registers against.
- `src/infrastructure/observability/metric-config.ts`: `counterConfig` and `gaugeConfig` build the metric definitions from the generated metric data.
- `src/infrastructure/adapters/logger.ts`: its logger reports a failed gauge read with a warning.
- `src/infrastructure/persistence/job-store.ts`: the owner of the `jobs` collection, which per the file's docs supplies the held-jobs reader through `setHeldJobsReader`. It does this because observability sits below persistence and cannot import it.
- `src/infrastructure/adapters/queue.ts` and `src/infrastructure/adapters/job-drain.ts`: the queue-side code that the metrics describe. This file does not import them, and the content does not show where `queueJobsDeadLetteredTotal` is incremented.
- `tests/integration/job-drain.test.ts`, `tests/integration/job-store.test.ts` and `tests/unit/infrastructure/adapters/queue.test.ts`: graph neighbors of this file. The content does not show what they assert.

## Notes
- Both gauges compute their values at scrape time in `collect()`, and each calls `reset()` first, so stale channels disappear.
- `withHeldJobs` does nothing if no reader is set or if `mongoose.connection.readyState` is not connected. The gauge is then skipped, not reported as zero, so a scrape stays fast.
- If the reader throws, the error is logged with a warning ("Metrics gauge read failed") and swallowed, so the scrape still answers.
- Until `setHeldJobsReader` is called, the held-jobs gauges stay empty.

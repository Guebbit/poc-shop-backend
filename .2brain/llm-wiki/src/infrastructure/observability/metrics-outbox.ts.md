---
source: src/infrastructure/observability/metrics-outbox.ts
source_sha256: 8bc7ed4eb2819106b0aea70143a08e5dee7a0a788495659070719d15b3113246
context_sha256: 51dfb8ba0e7cfce328a53fdaa8d4d5a0cc5613e243f52dfe1cda32ee48edf8c9
generated_at: 2026-12-14T11:09:32.619310+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/metrics-outbox.ts

## Purpose
Defines the Prometheus metrics for the transactional outbox: three counters for relay activity and one gauge for the number of events still waiting to be published. Only counters are used for relay activity because the relay can report them from any process without a database round trip. See `docs/understand/outbox.md#operating-it`.

## Key elements
- `outboxEventsPublishedTotal` (Counter): events the relay dispatched and marked published. A duplicate publish counts again.
- `outboxEventsRetriedTotal` (Counter): dispatch attempts that failed and were rescheduled with backoff.
- `outboxEventsDeadTotal` (Counter): events parked as `dead` after exhausting all attempts. A rate above zero is the basis of the `OutboxEventsDead` alert.
- `setOutboxPendingReader(reader)`: registers an async `() => Promise<number>` returning the count of `pending` rows. It stores the reader in a module-level variable.
- `_outboxPendingGauge` (Gauge, not exported): the `outbox_pending_events` gauge. Its `collect()` hook calls the registered reader at scrape time and sets the gauge to the result.

## Relationships
- `metric-config.ts` supplies `counterConfig` and `gaugeConfig`, which build each metric's options from the generated metric data.
- `metrics-registry.ts` supplies `metricsRegistry`, which all four metrics register with.
- `logger.ts` supplies `logger`, used to warn when the gauge read fails.
- `src/kernel/outbox.ts` is not imported here. Observability sits below the kernel, so the owner of the outbox model is expected to call `setOutboxPendingReader` with a reader. That wiring is outside this file.
- `tests/integration/kernel/outbox.test.ts` is a graph neighbor. This file shows no direct interaction with it.

## Notes
- Until `setOutboxPendingReader` is called, the gauge reports nothing.
- `collect()` returns without reading if the mongoose connection is not `connected`. This keeps scrapes fast while Mongo is down, as the job gauge does.
- If the reader rejects, the error is logged at `warn` level ("Metrics gauge read failed") and the gauge is left unset. The scrape itself still answers.
- The gauge reads the database at scrape time because the writer and the relay may run in a different process from the one being scraped.

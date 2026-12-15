---
source: src/modules/zammad/metrics.ts
source_sha256: a012a22657769150c92746cfd5dd528aa08b48f038b6beadc75097d124c95786
context_sha256: f08c7d8a08a1181b4a0a01f3e4c794db879bd85eb65795df666e93cb3bee44bd
generated_at: 2026-12-14T15:08:06.039912+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/metrics.ts

## Purpose
Defines four Prometheus gauges for the Zammad integration (contact hand-over and erase jobs). The gauges are computed at scrape time from the database rather than updated as counters. The sweeps run in the cron container, which Prometheus does not scrape, so a counter incremented there would never be seen. The app process serves the values whichever process did the work. They back the alerts `ZammadHandoverStuck`, `ZammadHandoverFellBack`, `ZammadEraseFailed` and `ZammadEraseStuck`. The file's `@see` points to `docs/modules/zammad.md#watching-it`.

## Key elements
All four gauges are module-private constants. They register on `metricsRegistry` and set their value in an async `collect()` hook, which runs on each scrape.

- `zammad_contacts_oldest_pending_seconds` — age in seconds of the oldest contact message not yet handed to Zammad, `0` if none. The source comment says a value past 15 minutes means the sweep is not running or Zammad is refusing. Data comes from `oldestPendingContactAgeSeconds()`.
- `zammad_handover_fallbacks` — contact messages that fell back to basic mode (a to-do and a link-only mail) and are still within the last 7 days (unexpired tombstones). Data comes from `countFallbackTombstones()`. Above zero means a technician should look at Zammad.
- `zammad_erase_jobs_failed` — erase jobs whose Zammad data-privacy task Zammad reported as failed. Data comes from `countFailedEraseJobs()`. The sweep does not retry these, so above zero means a person's data may still be in Zammad.
- `zammad_erase_oldest_pending_seconds` — age in seconds of the oldest erase job not yet completed in Zammad, `0` if none. The source comment says a value past an hour means the sweep is not running or Zammad is not working through its tasks. Data comes from `oldestPendingEraseJobAgeSeconds()`.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts` — supplies `metricsRegistry`, the registry every gauge is attached to.
- `src/modules/zammad/repository.ts` — supplies the four query functions that the `collect()` callbacks call. This file has no database logic of its own.
- `src/modules/zammad/module.ts` — a graph neighbor, but nothing in this file shows how the two interact. The module presumably imports this file so the gauges register as a side effect, but that isn't visible here.

## Notes
- The file exports nothing. The gauges exist only through the side effects of importing it, so it must be imported somewhere for them to register.
- Each scrape runs one database query per gauge.
- The thresholds (15 minutes, 1 hour, 7 days) appear only in doc comments. The code itself does not enforce them. They guide the alert rules.

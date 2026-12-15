---
source: src/modules/stock-alerts/jobs.ts
source_sha256: b32913a437ffeb2f33e0dc500cb9bb043b095ae2d75fa64302aef488c0ac673a
context_sha256: 28a6ae27a9da09f924869adc6dd98bab32fc8df58b914679ed0a487df04fefdf
generated_at: 2026-12-14T14:19:25.699967+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/jobs.ts

## Purpose
Declares the scheduled jobs owned by the `stock-alerts` module. Its one job is a five-minute pass that answers requests for products that are no longer `out_of_stock`. The module header points to `docs/reference/ops.md#scheduled-jobs` for details.

## Key elements
- `stockAlertsJobs`: a readonly array of `JobDeclaration` with a single entry.
  - Spreads `stockAlertsJobData.sweepStockAlerts`, imported from the generated `./jobs.generated`. That data presumably carries the job's identity and schedule, but its contents are not visible in this file.
  - `run`: calls `stockAlertService.sweepBuyable()`. When it resolves with `products`, it logs `'Stock alert sweep done.'` at info level with those products.
  - `lease: { ttlMs: 30 * MINUTE_MS }`: sets a 30-minute lease TTL.

## Relationships
- `src/kernel/registry.ts`: provides the `JobDeclaration` type that the exported array conforms to.
- `src/modules/stock-alerts/service.ts`: provides `stockAlertService`. The job delegates its work to `sweepBuyable()`.
- `src/infrastructure/adapters/logger.ts`: provides `logger`, used to record the result of each sweep.
- `src/domain-primitives/time.ts`: provides `MINUTE_MS`, used to compute the lease TTL.
- `src/modules/stock-alerts/module.ts`: a graph neighbor of this file. This file does not import it, so the exact link is not visible here. It likely exposes `stockAlertsJobs` to the module.

## Notes
- The schedule and job name come from generated code (`./jobs.generated`), not from this file. Change them at their source rather than here.
- The lease TTL is 30 minutes, much longer than the five-minute cadence described in the module header.
- The `run` callback has no error handling of its own. A rejection from `sweepBuyable()` propagates to whatever executes the job.

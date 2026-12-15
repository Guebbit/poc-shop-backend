---
source: src/modules/orders/jobs.ts
source_sha256: ff78be9a14329ed88cfed4bb91413aed8ab3d4dc61aeae8a5d046ec2f5cfbd42
context_sha256: 81bc3caf68432421805c14c6ed1d35e6983087497b8989ceb1136c0c2c444bc5
generated_at: 2026-12-14T13:21:14.717826+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/jobs.ts

## Purpose
Declares the scheduled jobs owned by the `orders` module: the retention scrub of orders and the nightly reduction of expired purchase holds. It exports them as a list of job declarations for the kernel registry to pick up. Operational documentation is referenced at `docs/reference/ops.md#scheduled-jobs`.

## Key elements
- `ordersJobs` — `readonly JobDeclaration[]` containing two jobs. Each job spreads its static metadata from `ordersJobData` (imported from the generated `./jobs.generated`) and adds a `run` function.
  - **`reapOrders`** — `run` calls `anonymizeDueOrders()`, then `scrubTimelineText()`. It resolves to the number of orders anonymized, not the scrub result. The code comment says the demo profile's job lever reports this number.
  - **`reapPurchaseHolds`** — `run` calls `reapExpiredPurchaseHolds()`, logs `'Purchase holds reaped.'` with `holdsReduced`, and returns `{ reduced }`. It also sets `lease: { ttlMs: 15 * MINUTE_MS }`.

## Relationships
- `src/kernel/registry.ts` — supplies the `JobDeclaration` type that `ordersJobs` conforms to.
- `src/modules/orders/services/retention.ts` — provides `anonymizeDueOrders`.
- `src/modules/orders/services/timeline.ts` — provides `scrubTimelineText`.
- `src/modules/orders/services/purchase-hold-records.ts` — provides `reapExpiredPurchaseHolds`. The integration test `src/modules/orders/tests/integration/purchase-hold-records.test.ts` covers this area.
- `src/infrastructure/adapters/logger.ts` — the `logger` used to log the purchase-hold reduction count.
- `src/domain-primitives/time.ts` — provides `MINUTE_MS` for the lease TTL.
- `src/modules/orders/module.ts` — a graph neighbor of this file. The file itself doesn't show how they interact.

## Notes
- Only `reapPurchaseHolds` declares a lease (15 minutes). `reapOrders` declares none in this file, though the generated `./jobs.generated` data may supply one.
- The two jobs return different shapes: `reapOrders` returns a bare number and `reapPurchaseHolds` returns `{ reduced }`.

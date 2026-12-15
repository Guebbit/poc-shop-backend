---
source: src/modules/invoicing/domain/retention.ts
source_sha256: 8e62aeb2099f2c7080331ff0a0114ad5301825022e34ec8f33da128dea20b6c6
context_sha256: 76d49e22a9be4c64b09b8b04531a581eeb46be0046e8d4723f1bd5434d707024
generated_at: 2026-12-14T12:45:49.207095+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/domain/retention.ts

## Purpose
Pure rule for when an invoice's buyer block stops needing to be kept. Tax record periods run to the end of the issue year plus N years, so a document is due on 1 January of (issue year + N + 1) in the zone it was issued in. This avoids the naive `issuedAt + N * 365 days`, which could fire up to a year early. The cited legal basis is IT art. 2220 c.c., DE and FR.

## Key elements
- `buyerRetentionEnd(issuedAt, timezone, years)`: returns the instant of local midnight on 1 January of `issueYear + years + 1`. The issue year is taken in the document's frozen IANA zone.
- `isBuyerRetentionOver(document, years, now)`: returns a boolean, whether `now >= buyerRetentionEnd(...)`. `document` only needs `issuedAt` and `timezone`.
- `buyerRetentionScanBound(years, now)`: returns a conservative `issuedAt` upper bound for a cheap index scan before the exact rule runs. No due document can have an `issuedAt` at or after it. It equals `Date.UTC(<UTC year of now + 1 day> - years, 0, 2)`.

## Relationships
- Imports `DAY_MS`, `yearInZone` and `zonedStartOfDay` from `src/domain-primitives/time.ts`. These supply the zone-aware calendar math.
- Sits in the invoicing domain, next to `src/modules/invoicing/domain/index.ts`. The index presumably re-exports it, but that isn't visible here.
- `src/modules/invoicing/services/retention.ts` and `src/modules/invoicing/tests/unit/retention.test.ts` are graph neighbors, probably the service-layer consumer and the unit tests. Neither is shown in this file.

## Notes
- The scan bound is deliberately loose. The shop-zone year is at most the UTC year of tomorrow, and a local 1 January falls before 2 January UTC. It can include documents that are not yet due, so apply `isBuyerRetentionOver` afterwards for the exact decision.
- The `years` argument of `isBuyerRetentionOver` and `buyerRetentionScanBound` has no JSDoc `@param` entry.
- The functions are pure. `now` is always passed in rather than read from a clock.
- The module header points to `docs/understand/data-retention-orders.md#invoices-the-tax-clock` for background.

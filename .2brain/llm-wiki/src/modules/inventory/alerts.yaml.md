---
source: src/modules/inventory/alerts.yaml
source_sha256: 206dd181f6b2f6923a955457ece06fb0a8c92420496c6fb1138f91bd1cf9c2ea
context_sha256: 1be6a552c018d412719f0359074ed7bedf057b1970cc1ebfc6d189f53450668a
generated_at: 2026-12-14T12:37:41.105469+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/alerts.yaml

## Purpose
Defines the Prometheus alert rules for the inventory module's stock holds. It holds one group, `inventory.rules`. Per the header comment, `npm run regenerate` joins this group into the root observability rules file. The file contains rules only. The root file owns the header and any other groups.

## Key elements
- **`inventory.rules`**: the only alert group.
- **`ReservationExpiryFailing`** (severity `warning`)
  - Expression: `inventory_overdue_holds > 0`, with `for: 15m`.
  - Fires when a stale hold can't be expired. The sweep logs and skips such a hold and still succeeds, so `FrequentSweepStale` stays quiet while the units stay reserved.
  - The gauge is read from Mongo at scrape time, because the sweep runs in the unscraped `cron` container. It counts holds still `held` more than 10 minutes past their deadline.
  - `15m` is three sweep ticks, so a late tick or a brief backlog doesn't page.
- **`PaidOrderWithoutHold`** (severity `critical`)
  - Expression: `sum by (stage) (increase(inventory_commit_orphaned_total[15m])) > 0`, with `for: 0m`.
  - Fires when a paid or shipping order has no stock hold to settle (see `src/modules/inventory/services/holds.ts`). The `stage` label is shown in the summary.
  - `ship` means no hold exists at all (database edited or restored). `commit` means the same, or a payment landed on a given-up hold the shelf could no longer cover.
  - A person checks the stock and decides.
- Both alerts link to runbook anchors in `docs/modules/inventory-reservations.md`: `#when-a-hold-keeps-failing-to-expire` and `#orphaned-hold`.

## Relationships
- `alerts.test.yaml` and `asyncapi.domain-events.yaml` sit next to this file in the graph. Neither's content is shown here, so no interaction with them is documented.
- Its rules are merged into the root observability rules file by `npm run regenerate`.
- Its metrics (`inventory_overdue_holds`, `inventory_commit_orphaned_total`) come from the inventory code.

## Notes
- Edit this file, not the generated root rules file, since the root file is regenerated.
- `ReservationExpiryFailing` exists to catch failures that `FrequentSweepStale` can't see.
- `PaidOrderWithoutHold` fires immediately (`for: 0m`) on any increase within 15 minutes.

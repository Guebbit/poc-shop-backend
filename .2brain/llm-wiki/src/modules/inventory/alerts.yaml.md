---
source: src/modules/inventory/alerts.yaml
generated_at: 2026-12-19T11:30:07.801625+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/alerts.yaml

## Purpose
Defines Prometheus alert rules for the inventory module's stock holds. `npm run regenerate` joins this group into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.

## Key elements
- **Group `inventory.rules`**: the single rule group in the file.
- **`ReservationExpiryFailing`** (severity `warning`): fires when `inventory_overdue_holds > 0` for 15 minutes. It catches a hold that is past its deadline but can't be expired, so its units stay reserved.
  - The gauge counts holds still `held` more than 10 minutes past their deadline.
  - The gauge is read from Mongo at scrape time, because the sweep runs in the unscraped `cron` container.
  - `for: 15m` equals three sweep ticks, so a late tick or a brief backlog doesn't page.
- **`PaidOrderWithoutHold`** (severity `critical`): fires with `for: 0m` when `sum by (stage) (increase(inventory_commit_orphaned_total[15m])) > 0`. A paid or shipping order has no stock hold to settle (`src/modules/inventory/services/holds.ts`). The summary templates `{{ $labels.stage }}`.
  - `ship`: no hold exists at all, because the database was edited or restored.
  - `commit`: the same, or a payment landed on a given-up hold that the shelf could no longer cover.

## Relationships
- `module.yaml` and `asyncapi.domain-events.yaml` are inventory module neighbors. The file's content shows no direct reference to either.
- `alerts.test.yaml` is the companion test file for these rules, going by its name.
- Both alerts point to runbook sections in `docs/modules/inventory-reservations.md`: `#when-a-hold-keeps-failing-to-expire` and `#orphaned-hold`.

## Notes
- `ReservationExpiryFailing` exists because a hold that can't expire is logged and skipped, and the sweep still succeeds. `FrequentSweepStale` therefore stays quiet while the units stay reserved.
- `PaidOrderWithoutHold` is a human-decision alert. A person checks the stock and decides what to do.
- Edit this file, not the generated `prometheus.alert-rules.yaml`. The generated file is overwritten by `npm run regenerate`.

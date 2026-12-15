---
source: src/modules/inventory/alerts.test.yaml
source_sha256: 879c6d2cd6293b1b56cbd4c1bae3616daf0a94dfa1ccbb20b4f34deb103695ef
context_sha256: 99105812d538a9e130c663735d8d8f12b6e16aea8a6867cbc2b4e3b1d62b3422
generated_at: 2026-12-14T12:37:29.608459+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/alerts.test.yaml

## Purpose
Prometheus alert-rule unit tests (promtool format) for the inventory module's rules in `src/modules/inventory/alerts.yaml`. It holds test cases only. Per its header comment, `npm run regenerate` joins it into `docker/observability/prometheus.alert-rules.test.yaml`, and `rule_files` and the evaluation interval come from that root file.

## Key elements
All cases use a `1m` interval and synthetic `input_series`.

- **PaidOrderWithoutHold, firing case:** `inventory_commit_orphaned_total{stage="commit"}` goes `0 0 0 1 1 1 1 1`. At 6m the alert fires with labels `severity: critical` and `stage: commit`. It carries a summary and a description that links to `docs/modules/inventory-reservations.md#orphaned-hold`.
- **PaidOrderWithoutHold, flat case:** the `commit` and `ship` series both stay at 0 for 9 samples (`0x8`). No alert is expected at 6m.
- **ReservationExpiryFailing, `for` boundary:** `inventory_overdue_holds` is `0x5 1x40`. At 20m, with the metric above zero for 14 minutes, no alert is expected. At 22m, at 16 minutes, it fires with `severity: warning`. The description links to `docs/modules/inventory-reservations.md#when-a-hold-keeps-failing-to-expire`.
- **ReservationExpiryFailing, cleared backlog:** `inventory_overdue_holds` is `0x5 1x9 0x30`, so it is above zero for 10 minutes and then clears. No alert is expected at 30m.

## Relationships
- Tests the `PaidOrderWithoutHold` and `ReservationExpiryFailing` alerts, which are expected to be defined in `src/modules/inventory/alerts.yaml`. The expected labels, annotations and timing here must match that file.
- The `npm run regenerate` step aggregates this file into the docker observability test file, as noted above.

## Notes
- Expected annotation text is matched exactly. Any change to the rule's summary or description in `alerts.yaml` needs a matching change here.
- The comments in the third case document the `for` window. The tests imply a 15-minute threshold, with the stuck metric starting at minute 6.
- The `\u2014` escape in the double-quoted description is an em dash.
- The `ship` stage series in the second case is evaluated, but no alert is expected for it.

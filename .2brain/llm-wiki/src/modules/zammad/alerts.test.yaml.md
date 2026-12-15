---
source: src/modules/zammad/alerts.test.yaml
source_sha256: 0e6726c22a325a1b0063848f29fd92689004610074b0dc1702c0614404752084
context_sha256: 6c19f218d5a259b5c75c5222c390568e75b9bb223354eec951f3960b4a6b85fb
generated_at: 2026-12-14T15:06:56.745018+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/alerts.test.yaml

## Purpose
Promtool-style unit tests for the Zammad alert rules defined in `src/modules/zammad/alerts.yaml`. Per the header comment, these cases are joined into `docker/observability/prometheus.alert-rules.test.yaml` by `npm run regenerate`. The file holds cases only. `rule_files` and the evaluation interval belong to the root file.

## Key elements
Each case uses a 1m interval, feeds an `input_series`, and checks `alert_rule_test` at an `eval_time`.

- **ZammadHandoverStuck** (warning): `zammad_contacts_oldest_pending_seconds` held at 1200 fires at 20m. A value of 60 gives no alert. The annotations mention a threshold of 900 seconds (15 minutes).
- **ZammadHandoverFellBack** (warning): `zammad_handover_fallbacks` at 1 fires at 2m. The annotation says the message waits as a to-do in the shop admin.
- **ZammadEraseFailed** (critical): `zammad_erase_jobs_failed` at 1 fires at 2m. The annotation says an erased person may still be in the help desk.
- **ZammadEraseStuck** (warning): `zammad_erase_oldest_pending_seconds` held at 7200 fires at 20m. A value of 60 gives no alert. The annotations mention a threshold of 3600 seconds (1 hour).

## Relationships
- Tests the rules in `src/modules/zammad/alerts.yaml`. Alert names, severity labels, and the `summary` and `description` annotation text must match that file exactly.
- It is a fragment: `npm run regenerate` merges it into the root test file in `docker/observability/`.

## Notes
- Only `ZammadHandoverStuck` and `ZammadEraseStuck` have negative (no-alert) cases. The other two have only firing cases.
- Annotation strings are compared verbatim, so any wording change in `alerts.yaml` requires updating them here.
- The root file supplies `rule_files` and the interval, so don't add them here.

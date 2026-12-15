---
source: src/modules/zammad/alerts.yaml
source_sha256: 77273cb3f5bac778399f1110ccf74b89f82cf7a07bdee8a683f2a40a868f638c
context_sha256: f352f67a1e1a0cdbe55613afdc237fc5b966ef90e5ccccf38546d374106eb986
generated_at: 2026-12-14T15:07:07.564472+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/alerts.yaml

## Purpose
Defines the Prometheus alert group `zammad.rules` for the Zammad help-desk integration. It covers two flows: handing contact messages over to Zammad, and erasing deleted accounts' customers from Zammad. `npm run regenerate` joins this group into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.

## Key elements
All four alerts use metrics from `src/modules/zammad/metrics.ts`, which reads them from the database at scrape time.

- **`ZammadHandoverStuck`** (warning): `zammad_contacts_oldest_pending_seconds > 900` for 5m. The oldest pending contact message has waited over 15 minutes. Either `sweep:zammad-contacts` is not running or Zammad is refusing the tickets.
- **`ZammadHandoverFellBack`** (warning): `zammad_handover_fallbacks > 0`, fires immediately. A message gave up on Zammad after all retries and became a to-do plus a link-only mail. The metric counts the markers of the last 7 days. The to-do is answered in the shop admin.
- **`ZammadEraseFailed`** (critical): `zammad_erase_jobs_failed > 0`, fires immediately. A Zammad data-privacy deletion task failed, so an erased person may still be in the help desk. Check Zammad (Admin, Data Privacy) and the `zammaderasejobs` collection.
- **`ZammadEraseStuck`** (warning): `zammad_erase_oldest_pending_seconds > 3600` for 5m. An erase job has been pending for over an hour. Either `sweep:zammad-erasures` is not running, Zammad is unreachable, or its Data Privacy task is not moving.

## Relationships
- `module.yaml` sits in the same module directory. This file's header says `npm run regenerate` joins the group into the root Prometheus rules file.
- `alerts.test.yaml` is the companion test file for these rules, as its name suggests. Its contents are not shown here.

## Notes
- Only `ZammadEraseFailed` is `critical`, because it may mean a privacy-related deletion did not happen.
- Alerts with `for: 0m` fire as soon as the metric is non-zero. The two "stuck" alerts wait 5 minutes.
- The comments in the file record the reasoning behind each threshold.
- Edit this file, not the generated `docker/observability/prometheus.alert-rules.yaml`.

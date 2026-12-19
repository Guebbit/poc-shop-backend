---
source: src/modules/zammad/alerts.yaml
source_sha256: 77273cb3f5bac778399f1110ccf74b89f82cf7a07bdee8a683f2a40a868f638c
context_sha256: 85387f86465f17aef3668d3420c9f1ce6f04f30269195ef692b33164cb0856dc
generated_at: 2026-12-19T12:28:45.966437+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/alerts.yaml

## Purpose
Defines the Prometheus alert group `zammad.rules` for the Zammad help-desk integration. It covers two flows: contact-message hand-over and account-erasure tasks. `npm run regenerate` joins the group into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.

## Key elements
All four alerts are in the `zammad.rules` group. The metrics are read from the database at scrape time (`src/modules/zammad/metrics.ts`).

- **`ZammadHandoverStuck`** (warning): `zammad_contacts_oldest_pending_seconds > 900` for 5m. A contact message has waited over 15 minutes. Either `sweep:zammad-contacts` is not running or Zammad refuses the tickets.
- **`ZammadHandoverFellBack`** (warning): `zammad_handover_fallbacks > 0`, firing immediately (`for: 0m`). A message gave up on Zammad after every retry and became a to-do plus a link-only mail. The metric counts the markers of the last 7 days.
- **`ZammadEraseFailed`** (critical): `zammad_erase_jobs_failed > 0`, firing immediately. A Zammad data-privacy task failed, so an erased person's data may still be in the help desk. The annotation points to Zammad (Admin, Data Privacy) and the `zammaderasejobs` collection.
- **`ZammadEraseStuck`** (warning): `zammad_erase_oldest_pending_seconds > 3600` for 5m. A job has been pending over an hour. Either `sweep:zammad-erasures` is not running, Zammad is unreachable, or its Data Privacy task is not moving.

## Relationships
- `src/modules/zammad/alerts.test.yaml`: the companion test file for these rules. Judging by the name, it is the unit-test counterpart.
- `src/modules/zammad/module.yaml`: the Zammad module's descriptor, in the same directory. The comments here mention nothing about how the two connect.
- `src/modules/tasks/module.ts`: a neighbor in the dependency graph. The alert text names the sweep tasks `sweep:zammad-contacts` and `sweep:zammad-erasures`, whose absence these alerts detect.

## Notes
- Every alert's description is written for an operator. It says what to check and whether data is at risk. For example, after the last retry a stuck contact message falls back to a to-do, so nothing is lost.
- Only the erase-failure alert is `critical`, because it signals possible leftover personal data. The other three are `warning`.
- The `for: 0m` alerts fire on any non-zero value, with no grace period.
- Edit this file, not the generated `docker/observability/prometheus.alert-rules.yaml`. The generated file is overwritten by `npm run regenerate`.

---
source: src/modules/users/alerts.test.yaml
source_sha256: 064f40a3fcdd625f27a33d353aa6a7d547333139c3f1ba629550ac270df49b69
context_sha256: d99f3cade66b5fb2218c47da40ac953e5742963fa5ea8c46e01859c49eb8a311
generated_at: 2026-12-14T14:32:06.331527+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/alerts.test.yaml

## Purpose
Promtool-style unit test cases for the alert rules in `src/modules/users/alerts.yaml`. Per the header comment, it is joined into `docker/observability/prometheus.alert-rules.test.yaml` by `npm run regenerate`. It contains cases only; `rule_files` and the evaluation interval belong to the root file.

## Key elements
- **Positive case**: with a 1m interval, `users_phone_unreadable_total` is fed `0 0 1 1 1`. At `eval_time: 4m`, `UserPhoneUnreadable` is expected to fire with label `severity: warning`.
  - The expected annotations are a summary ("A stored phone number could not be read") and a description. The description says the counter rose in the last 15 minutes, gives the likely causes (an encryption key dropped from the ring, or a value copied to another account) and the impact (account pages omit the phone, and a data export of that account fails). It points to `docs/operate/key-rotation.md`.
- **Negative case**: the series is a constant `0x30` (31 samples of 0). At `eval_time: 20m`, `UserPhoneUnreadable` must not fire (`exp_alerts: []`).

## Relationships
- Tests the `UserPhoneUnreadable` rule defined in `src/modules/users/alerts.yaml`. The alert name, labels and annotation text here must match that rule's output.

## Notes
- Edit this file rather than the generated aggregate. It holds only `tests:` entries, with no `rule_files` or global interval.
- Annotation text is compared exactly, so any wording change in `alerts.yaml` requires updating the description here.

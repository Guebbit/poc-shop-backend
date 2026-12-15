---
source: src/modules/account/alerts.test.yaml
source_sha256: d38c7552055dc4046d95c0ec4e840b27a58f80ffee5ed3bee0fefee83779dd6a
context_sha256: 6aa447bbcbbb5fec6fe6e88c24c5b886db1456cdc177906f9dee378e03622298
generated_at: 2026-12-14T11:25:36.863748+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/alerts.test.yaml

## Purpose
Prometheus unit-test cases for the alert rules defined in `src/modules/account/alerts.yaml`. According to the header comment, it is joined into `docker/observability/prometheus.alert-rules.test.yaml` by `npm run regenerate`. It holds cases only. `rule_files` and the evaluation interval belong to the root file.

## Key elements
Every case uses `interval: 1m`, feeds synthetic `input_series`, and checks `alert_rule_test` at an `eval_time`. Each expected alert has `severity: warning`.

- **AccountExportFailing**: has a firing case and a quiet case.
  - Firing: `account_export_failed_total` goes from 0 to 1, and the alert is expected at 6m.
  - Quiet: the series stays at 0 (`0x8`), so `exp_alerts` is empty.
- **LoginFailureRate**: `auth_login_total{status="failure"}` grows by 120 per step, at 15m. It expects "Failed logins above 1 per second".
- **LoginFailureShare**: failures grow by 60 per step and successes by 6 per step, at 30m. It expects "More than half of login attempts are failing".
- **TwoFactorChallengeFailures**: `auth_two_factor_challenge_total{status="failure"}` grows by 12 per step, at 25m.
- **TwoFactorDisableFailures**: `auth_two_factor_disable_total{method="totp",status="failure"}` steps from 0 to 1, at 5m.
- **TwoFactorSecretUnreadable**: has a firing case (counter steps to 1) and a quiet case (counter stays at 0). Both are evaluated at 5m.
- **OneTimeTokenGuessing**: the `flow="password_reset"` series jumps to 30. The alert is expected at 5m and carries an extra `flow: password_reset` label.
- **RefreshTokenReuse**: `auth_refresh_token_reuse_detected_total` steps to 1, at 5m.

Each firing case also asserts the exact `summary` and `description` annotation text.

## Relationships
- **`src/modules/account/alerts.yaml`**: the rule file under test. The `alertname` values here refer to alerts in that file. The expected annotations and the metric names in the descriptions must match what it defines.

## Notes
- The header comment says this file is joined into the generated root file `docker/observability/prometheus.alert-rules.test.yaml` by `npm run regenerate`. Edit this file rather than the generated root file.
- Only `AccountExportFailing` and `TwoFactorSecretUnreadable` have negative (no alert) cases. The other alerts are tested only for firing.
- Expected annotation text is matched exactly. A wording change in `alerts.yaml` needs a matching change here.

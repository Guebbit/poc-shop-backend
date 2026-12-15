---
source: src/modules/account/alerts.yaml
source_sha256: 205456023e93c9f4f0585b7472075d7c4f711660e941af3198e7152d745ff156
context_sha256: c737f55483e8039fd20f9bf25aea3f5dba4e29d0f59435a654aa58307f863fed
generated_at: 2026-12-14T11:25:44.729361+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/alerts.yaml

## Purpose
Defines the Prometheus alerting rules for the account/auth module. Per its header comment, `npm run regenerate` joins this file into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.

## Key elements
A single group, `account.rules`, with eight alerts. All use `severity: warning`.

- **LoginFailureRate**: `auth_login_total{status="failure"}` averaged over 5m is above 1/s. Fires after `for: 5m`. This is the credential-stuffing volume signal.
- **LoginFailureShare**: more than 50% of logins failed over 10m, and total login rate is above 0.05/s. The traffic floor stops one stray failure on a quiet night from reading as 100%. `for: 10m`.
- **TwoFactorChallengeFailures**: `auth_two_factor_challenge_total{status="failure"}` above 0.1/s over 10m. A failed 2FA challenge means the password already passed, so it suggests a stolen password. `for: 10m`.
- **TwoFactorDisableFailures**: any increase in `auth_two_factor_disable_total{status="failure"}` over 15m. `for: 0m`.
- **TwoFactorSecretUnreadable**: any increase in `auth_two_factor_secret_unreadable_total` over 15m. This means a TOTP secret can't be decrypted, perhaps because a key is missing or swapped. `for: 0m`.
- **OneTimeTokenGuessing**: `auth_one_time_token_rejected_total` rises by more than 20 in 15m, summed per `flow`. The description templates `{{ $labels.flow }}`. `for: 0m`.
- **RefreshTokenReuse**: any increase in `auth_refresh_token_reuse_detected_total` over 15m. `for: 0m`.
- **AccountExportFailing**: any increase in `account_export_failed_total` over 15m. This is a GDPR Art. 15 export failure, with the Art. 12(3) deadline running. `for: 0m`.

## Relationships
- `src/modules/account/alerts.test.yaml` is the companion test file for these rules. Its contents aren't visible here.
- `shared/rules/metrics.yaml` is a shared rules file in the graph. This file doesn't reference it directly, and the link between them isn't shown here.
- The metric names used here (`auth_*`, `account_export_failed_total`) are emitted by application code outside this file.

## Notes
- Comments mark the thresholds to tune to your traffic: LoginFailureRate (1/s), LoginFailureShare (50% and the 0.05/s floor), TwoFactorChallengeFailures (0.1/s) and OneTimeTokenGuessing (20 per 15m).
- Where the comments say "a rate above zero is the alert", the rule uses `increase(...) > 0` with `for: 0m`. These alerts fire immediately.
- The `LoginFailureShare` description says "traffic stayed above 3 per minute". That matches the 0.05/s floor in the expression (0.05 × 60 = 3). If you change the floor, update the description too.
- The file uses 4-space YAML indentation.

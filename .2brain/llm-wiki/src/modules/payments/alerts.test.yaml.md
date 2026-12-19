---
source: src/modules/payments/alerts.test.yaml
source_sha256: 3ea72aabedbf1c705b25274e504efe314d676ca4a3d222c03d5682d3bab74ad9
context_sha256: 0bfefc5c4dcfbf9285f18c3a7414b0e49d7529b4208f5465da829fca0b8d70a3
generated_at: 2026-12-19T11:50:21.562968+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/alerts.test.yaml

## Purpose
Prometheus alert-rule unit tests (promtool format) for the rules defined in `src/modules/payments/alerts.yaml`. The file holds test cases only. `npm run regenerate` joins them into `docker/observability/prometheus.alert-rules.test.yaml`. The root file owns `rule_files` and the interval.

## Key elements
Each case under `tests:` uses a 1m interval. It feeds `input_series` and checks `alert_rule_test` at an `eval_time`. Most alerts get a firing case and a quiet case.

- **PaymentAmountMismatch**: `payment_amount_mismatch_total{field="amount"}` rises from 0 to 1. At 6m it fires with `severity: critical` and `field: amount`. A flat series of zeros gives no alert.
- **PaymentWebhookUnreadable**: `payment_webhook_dropped_total{reason="unreadable"}` rises. At 6m it fires as critical with `reason: unreadable`. A flat series gives no alert.
- **PaymentWebhookFailing**: A `status_code="500"` POST to `/payments/webhook/:provider` fires a critical alert at 6m. A negative case has a 400 on the webhook route plus a 500 on `/orders`, and nothing fires.
- **PaymentWebhookSignatureFailures**: `security_events_total{event="security.payment_webhook.invalid_signature"}` rises. At 5m it fires as critical. This alert has no negative case.
- **PaymentSucceededForUnknownPayment**: `payment_unknown_succeeded_total` rises. At 6m it fires as critical. A flat series gives no alert.
- **PaymentsStuckInFlight**: `payments_stuck_in_flight` goes to 1 and stays there. At 20m it fires with `severity: warning`. A negative case returns to 0 after 10 minutes at 1, and nothing fires.

## Relationships
- Tests the alerts in `src/modules/payments/alerts.yaml`. Alert names, labels (`severity`, `field`, `reason`), and the `summary` and `description` annotations must match that file's rules exactly.

## Notes
- The expected annotations are literal text, so any wording change in `alerts.yaml` needs the same change here.
- The metric series and `eval_time` values (5m, 6m, 20m) set up the rise and hold conditions. The descriptions mention 15-minute and 30-minute windows.
- This is a fragment, not a standalone test file. It has no `rule_files` and no global interval, so it isn't meant to run on its own.

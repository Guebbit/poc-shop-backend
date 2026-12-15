---
source: src/modules/payments/alerts.test.yaml
source_sha256: 4cbb16467d911606cebd4bc6560cd557b371a5847d9cd7c60bb3166ea0d07505
context_sha256: 0bfefc5c4dcfbf9285f18c3a7414b0e49d7529b4208f5465da829fca0b8d70a3
generated_at: 2026-12-14T13:36:04.210541+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/alerts.test.yaml

## Purpose
Promtool-style unit test cases for the payment alert rules in `src/modules/payments/alerts.yaml`. The header says `npm run regenerate` joins these cases into `docker/observability/prometheus.alert-rules.test.yaml`. The file holds only cases. `rule_files` and the interval belong to that root file.

## Key elements
Each case feeds synthetic `input_series` (1m interval) and checks `alert_rule_test` at a given `eval_time`. Seven cases cover four alerts:

- **PaymentAmountMismatch**
  - Fires at 6m when `payment_amount_mismatch_total{field="amount"}` goes 0→1. It expects `severity: critical` and `field: amount`.
  - Stays silent when the series is flat at zero (`0x8`).
- **PaymentWebhookUnreadable**
  - Fires at 6m when `payment_webhook_dropped_total{reason="unreadable"}` rises. It expects `severity: critical` and `reason: unreadable`.
  - Stays silent when the series is flat.
- **PaymentWebhookFailing**
  - Fires at 6m on `http_requests_total` for route `/payments/webhook/:provider` with `status_code="500"` and `method="POST"`. It expects only `severity: critical`.
  - Stays silent for a 400 on the webhook route, and for a 500 on `/orders`.
- **PaymentWebhookSignatureFailures**
  - Fires at 5m when `security_events_total{event="security.payment_webhook.invalid_signature"}` rises. It expects `severity: critical`.
  - It has no negative case in this file.

## Relationships
- Tests the rules in `src/modules/payments/alerts.yaml`. The alert names, labels and annotation text here must match the rules defined there.

## Notes
- The expected `summary` and `description` strings are asserted exactly, so any wording change in the rules breaks these tests.
- The descriptions reference `docs/modules/payments-disputes-and-adapters.md#a-signed-message-the-app-could-not-read`.
- The "rose in the last 15 minutes" and "5xx in the last 30 minutes" wording in the annotations is not exercised by the series timing. The tests only check that the alert fires or stays silent at the given eval time.

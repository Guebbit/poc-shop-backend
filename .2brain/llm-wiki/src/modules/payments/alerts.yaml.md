---
source: src/modules/payments/alerts.yaml
source_sha256: 2e243b446ea8f2aff0753a7450e682d6210aa4f8a5c1950023c67bf8a634d040
context_sha256: 90100ed5fcc972d3e4b6562d1d7cbcf2b8e8a7813957aceb466f5a7b38bc277f
generated_at: 2026-12-19T11:50:35.393594+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/alerts.yaml

## Purpose
Prometheus alert rules for the payments module, in a single group, `payments.rules`. Per the header comment, `npm run regenerate` joins this file into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other group belong to the root file.

## Key elements
All alerts use `for: 0m` unless noted. Each carries a `severity` label and `summary` and `description` annotations.

- **PaymentAmountMismatch** (critical): fires when `payment_amount_mismatch_total` rises in 15m, grouped by `field`. The provider reported a success for an amount, currency or payment that differs from the one frozen for the order. The order was cancelled and the money must be reconciled by hand.
- **PaymentWebhookUnreadable** (critical): fires when `payment_webhook_dropped_total` rises in 15m, grouped by `reason`. A signed provider message was refused by the adapter or the schema check, and the provider got a 400. The provider retries for 3 days.
- **PaymentWebhookFailing** (critical): fires when `http_requests_total` for route `/payments/webhook/:provider` returns 5xx in 30m. It exists because `HighErrorRate` needs 5% of all traffic, so it would not catch a webhook-only fault.
- **PaymentWebhookSignatureFailures** (critical): fires when `security_events_total` with event `security.payment_webhook.invalid_signature` rises in 15m. The provider signs every delivery. A bad signature means someone is posting without the secret, or the secret was rotated on one side only.
- **PaymentSucceededForUnknownPayment** (critical): fires when `payment_unknown_succeeded_total` rises in 15m. A signed webhook reported a successful intent with no matching payment here. The money has no order and must be refunded by hand in the provider dashboard.
- **PaymentsStuckInFlight** (warning, `for: 15m`): fires when the `payments_stuck_in_flight` gauge stays above zero. A payment has waited at the provider for over an hour and the sweep cannot settle it. No money is lost.

## Relationships
- `module.ts`: its content is not shown here, so no interaction beyond sharing the payments module directory can be confirmed.
- `alerts.test.yaml`: its content is not shown here. It is presumably the test file for these rules, going by its name.

## Notes
- Five of the six alerts are critical and fire on any increase, with no `for` delay. Only the stuck-payment alert is a warning with a 15-minute wait.
- Most descriptions say what to do next, either a manual refund or reconciliation, or a fix to the adapter. Some descriptions link to runbook docs under `docs/modules/`.
- The comments name the payments code that emits the metrics and events: the settlement service (amount mismatch, unknown payment), the post-payment-webhook controller (unreadable webhook) and the payments metrics file (stuck in flight).
- The file is merged into a generated rules file. Edit this file and rerun `npm run regenerate` rather than editing the generated output.

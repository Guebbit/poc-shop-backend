---
source: src/modules/payments/alerts.yaml
source_sha256: 22123baf6de79ef5ded9360b67640586ca00a93f95564f642dd81515ddc31a76
context_sha256: bfc10b647d8843eef3cf7dd242a43c37e0bc42572ea88c654d1a53b3f7f1aa07
generated_at: 2026-12-14T13:36:16.603011+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/alerts.yaml

## Purpose
Prometheus alert rules for payments money and webhook problems. The header comment says `npm run regenerate` joins this file into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other group belong to the root file.

## Key elements
A single group, `payments.rules`, with four alerts. All use `for: 0m` and `severity: critical`.

- **PaymentAmountMismatch**: fires when `payment_amount_mismatch_total` rises in 15m (summed by `field`). The provider reported a success for an amount, currency or payment that isn't the one frozen for the order (`src/modules/payments/services/settlement.ts`). The order was cancelled and the money must be returned, so each increase means a manual reconciliation.
- **PaymentWebhookUnreadable**: fires when `payment_webhook_dropped_total` rises in 15m (summed by `reason`). A signed provider message could not be read: the adapter or the schema check refused it, and the provider got a 400. It comes from `src/modules/payments/controllers/post-payment-webhook.ts`. No sweep re-reads a missed dispute, so the adapter must be fixed. The provider retries for 3 days. The runbook is `docs/modules/payments-disputes-and-adapters.md#a-signed-message-the-app-could-not-read`.
- **PaymentWebhookFailing**: fires on any 5xx in 30m from `http_requests_total{route="/payments/webhook/:provider"}`. It means the adapter crashed or the database failed. It uses the same runbook anchor.
- **PaymentWebhookSignatureFailures**: fires when `security_events_total{event="security.payment_webhook.invalid_signature"}` rises in 15m. The provider signs every delivery, so a bad signature means someone is posting without the secret, or the secret was rotated on one side only.

## Relationships
- `alerts.test.yaml` is the sibling test file for these rules. The alert definitions here are presumably what it exercises. Its contents aren't shown.
- `asyncapi.webhooks.yaml` is the webhook contract for the module. The alerts watch the payment webhook route `/payments/webhook/:provider`. The files don't reference each other directly.

## Notes
- `PaymentWebhookFailing` exists because the generic `HighErrorRate` alert needs 5% of all traffic. A fault limited to the webhook route would never trip it.
- Every rule fires on any increase (`> 0`, `for: 0m`), so there is no tolerance for noise.
- Edit this file, not the generated root rules file. `npm run regenerate` would overwrite changes made in the root file.

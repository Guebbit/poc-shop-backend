---
source: src/modules/payments/audit.ts
source_sha256: 057ecd7d26f80f740dd69f4efd05bfe77cfa330bb429a524f3935bdc467f7243
context_sha256: 2c734bb13e67d45266dbea836cf4768044a8eeca18892e9275e47ed2a651fe25
generated_at: 2026-12-19T11:51:46.984493+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/audit.ts

## Purpose
Declares the audit action strings the payments module emits, and registers them with the shared audit type system. It also registers the one security-relevant action (invalid webhook signature) with the observability layer. Actions are declared here by augmentation rather than in infrastructure, so each module owns its own audit vocabulary.

## Key elements
- `paymentsAuditActions`: an `as const` map from event keys to action strings:
  - `PAYMENT_CONFIRMED` (`payment.confirmed`) and `PAYMENT_FAILED` (`payment.failed`): produced by any checkout.
  - `ADMIN_PAYMENT_REFUND_REQUESTED`: a refund record opened, audited before the provider is asked. This keeps the decision on file even if the provider refuses and a later sweep sends the money.
  - `ADMIN_PAYMENT_REFUNDED`: the settlement of a provider refund. A sweep never audits it.
  - `ADMIN_PAYMENT_REFUND_SETTLED_BY_HAND`: an operator confirmed the money went back outside the app, either afterwards (`settleRefundByHand`) or when the record opened (`paidOutside`).
  - `ADMIN_PAYMENT_REFUND_CANCELED`: staff voided a refund via `cancelRefund`. It is the only audit row for that, because nothing settled.
  - `PAYMENT_RECORDED_OFFLINE`: admin-only, but keeps the plain `payment.` prefix.
  - `PAYMENT_RECONCILED`: staff marked refunds past what was paid as understood (`markReconciled`). It moves no money.
  - `PAYMENT_REFUND_OWED_BY_HAND`: a refund record opened on a hand-paid payment and left `pending` for an operator.
  - `PAYMENT_AMOUNT_MISMATCH`: the provider reported `succeeded` for an amount, currency or payment different from the one frozen on the payment.
  - `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE`: a webhook whose signature did not verify.
- A `registerSecurityEvents([...])` call at module load, passing only the invalid-signature action.
- A `declare module '@infrastructure/observability/audit'` block that adds a `payments` entry to `AuditActionMap`. Its type is the union of the action strings.

## Relationships
- `src/infrastructure/observability/security-events.ts`: provides `registerSecurityEvents`, which this file calls so the invalid-signature action is counted as a security event.
- The payments services, `post-payment-webhook.ts` and the integration tests listed as neighbors depend on this file for the action constants. They cover offline, reconcile, refund-settlement, refunds, settlement, the webhook controller, and the refund, security-webhook, settlement-mismatch and settlement-reports tests. The file itself only declares the actions; it does not fire them.

## Notes
- The `admin.` prefix marks the refund actions as genuinely admin-only. Confirm and fail can come from any checkout.
- `PAYMENT_AMOUNT_MISMATCH` is deliberately not under `security.`. The incident view takes that whole prefix, and a mismatch is a money discrepancy to reconcile, not an attack signal.
- `refundForOrder`, the refund half of the `order.canceled` listener, logs a real-provider refund instead of auditing it, because no request is behind it. It still audits `PAYMENT_REFUND_OWED_BY_HAND` for a hand-paid refund left for an operator.
- `PAYMENT_REFUND_OWED_BY_HAND` is written for every way a record opens: a cancel, a late payment on a canceled order, an operator's refund, a received return, and a buyer's withdrawal.
- Importing this file has a side effect: it registers the security event.

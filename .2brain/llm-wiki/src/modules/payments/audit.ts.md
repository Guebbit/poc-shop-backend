---
source: src/modules/payments/audit.ts
source_sha256: 2d3baee13d511814b826a274f463ccf0db5075434d791ece446ef4cfb9230a3e
context_sha256: de4ac642aed610ffcba138222f50fbd75cb7e5d8c9a8222c39aa8fc1dc143648
generated_at: 2026-12-14T13:37:23.956252+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/audit.ts

## Purpose
Declares the audit action strings the payments module emits and plugs them into the shared audit type system. It also registers the invalid-webhook-signature action as a security event. The file contains no logic beyond this registration.

## Key elements
- `paymentsAuditActions`: a `const` map from event key to action string:
  - `PAYMENT_CONFIRMED`: `payment.confirmed`
  - `PAYMENT_FAILED`: `payment.failed`
  - `ADMIN_PAYMENT_REFUNDED`: `admin.payment.refunded`. The settlement of a provider refund.
  - `ADMIN_PAYMENT_REFUND_REQUESTED`: `admin.payment.refund_requested`. Written when a caller asks for a refund and its record opens, before the provider is asked.
  - `ADMIN_PAYMENT_REFUND_SETTLED_BY_HAND`: `admin.payment.refund_settled_by_hand`. An operator confirmed the money went back outside the application, either afterwards (`settleRefundByHand`) or when the record opened (`paidOutside`).
  - `ADMIN_PAYMENT_REFUND_CANCELED`: `admin.payment.refund_canceled`. Staff voided a refund via `cancelRefund`. Nothing settled, so `ADMIN_PAYMENT_REFUNDED` is never written.
  - `PAYMENT_RECORDED_OFFLINE`: `payment.recorded_offline`.
  - `PAYMENT_REFUND_OWED_BY_HAND`: `payment.refund_owed_by_hand`. A refund record opened on a hand-paid payment and left `pending` for an operator.
  - `PAYMENT_AMOUNT_MISMATCH`: `payment.amount_mismatch`. The provider reported `succeeded` for an amount, currency or payment other than the one frozen on the payment.
  - `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE`: `security.payment_webhook.invalid_signature`. A webhook whose signature did not verify.
- `registerSecurityEvents([...])` call: registers only `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE` as a security event, so it is also counted.
- `declare module '@infrastructure/observability/audit'`: augments `AuditActionMap` with a `payments` entry typed as the union of the action strings above.

## Relationships
- `src/infrastructure/observability/security-events.ts`: provides `registerSecurityEvents`, which this file calls at import time.
- `src/infrastructure/observability/audit`: the module being augmented. The augmentation targets it, but the file is not among the listed neighbors.
- The following files are linked to this file in the dependency graph, so they most likely consume these action strings:
  - Services: `src/modules/payments/services/offline.ts`, `src/modules/payments/services/refunds.ts`, `src/modules/payments/services/refund-settlement.ts` and `src/modules/payments/services/settlement.ts`
  - Controller: `src/modules/payments/controllers/post-payment-webhook.ts`
  - Integration tests: `refunds`, `security-webhook`, `settlement-mismatch` and `settlement-reports`

## Notes
- Prefix conventions:
  - `admin.` is used for the refund actions, since refunds are admin-only. Confirm and fail are not, because any checkout can produce them.
  - `PAYMENT_RECORDED_OFFLINE` is also admin-only but keeps the plain `payment.` prefix, because it names a kind of payment event rather than an admin override.
  - `PAYMENT_AMOUNT_MISMATCH` is deliberately not under `security.`. The incident view takes that whole prefix, and a mismatch is a money discrepancy to reconcile, not an attack signal.
- `refundForOrder` (the refund half of the `order.canceled` listener) logs a real-provider refund instead of auditing it, because no request is behind it, like a sweep. It still audits `PAYMENT_REFUND_OWED_BY_HAND` for a hand-paid refund, since that needs a human to see it.
- A sweep never audits `ADMIN_PAYMENT_REFUNDED`. `ADMIN_PAYMENT_REFUND_REQUESTED` keeps the decision on file even when the provider refuses and the sweep sends the money later.
- `PAYMENT_REFUND_OWED_BY_HAND` is written for every way a refund record opens: a cancel, a late payment on a canceled order, an operator's refund, a received return and a buyer's withdrawal.
- The file header points to `src/modules/account/audit.ts` for why the actions are declared by augmentation.

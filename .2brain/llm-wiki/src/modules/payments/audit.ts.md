---
source: src/modules/payments/audit.ts
source_sha256: 2d3baee13d511814b826a274f463ccf0db5075434d791ece446ef4cfb9230a3e
context_sha256: a50d34540144a7e26088625da43fbde97e67a73f48e3dcde9b8326f378ca482f
generated_at: 2026-12-15T06:24:25.000035+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/audit.ts

## Purpose
Declares the audit action strings the payments module emits, and plugs them into the infrastructure audit type system by module augmentation. It also registers the invalid-webhook-signature action as a security event.

## Key elements
- `paymentsAuditActions`: a `const` object mapping event keys to action strings:
  - `PAYMENT_CONFIRMED` (`payment.confirmed`) and `PAYMENT_FAILED` (`payment.failed`).
  - `ADMIN_PAYMENT_REFUNDED` (`admin.payment.refunded`): the settlement of a provider refund. A sweep never audits it.
  - `ADMIN_PAYMENT_REFUND_REQUESTED` (`admin.payment.refund_requested`): written when a refund record opens, before the provider is asked.
  - `ADMIN_PAYMENT_REFUND_SETTLED_BY_HAND` (`admin.payment.refund_settled_by_hand`): an operator confirmed the money went back outside the app. This happens through `settleRefundByHand` or `paidOutside`.
  - `ADMIN_PAYMENT_REFUND_CANCELED` (`admin.payment.refund_canceled`): staff voided a refund through `cancelRefund`. Nothing settled.
  - `PAYMENT_RECORDED_OFFLINE` (`payment.recorded_offline`).
  - `PAYMENT_REFUND_OWED_BY_HAND` (`payment.refund_owed_by_hand`): a refund record opened on a hand-paid payment and left `pending` for an operator.
  - `PAYMENT_AMOUNT_MISMATCH` (`payment.amount_mismatch`): the provider reported `succeeded` for an amount, currency or payment other than the one frozen on the payment.
  - `SECURITY_PAYMENT_WEBHOOK_INVALID_SIGNATURE` (`security.payment_webhook.invalid_signature`): a provider webhook whose signature did not verify.
- `registerSecurityEvents([...])` call: registers only the invalid-signature action as a security event.
- `declare module '@infrastructure/observability/audit'`: adds a `payments` entry to `AuditActionMap`, typed as the union of the values above.

## Relationships
- Imports `registerSecurityEvents` from `src/infrastructure/observability/security-events.ts`. It uses it to flag the forged-webhook action.
- The augmentation targets `@infrastructure/observability/audit`, the infrastructure audit module.
- The doc comments tie the actions to the payments services (`refunds.ts`, `refund-settlement.ts`, `offline.ts`) and to `src/modules/payments/controllers/post-payment-webhook.ts`. The webhook controller is where invalid signatures arise. The integration tests (refunds, security-webhook, settlement-mismatch, settlement-reports) cover these flows.

## Notes
- `admin.` marks the refund because it is genuinely admin-only. Confirm and fail can come from any checkout.
- `PAYMENT_RECORDED_OFFLINE` is also admin-only but keeps the plain `payment.` prefix, since it names a kind of payment event rather than an admin override.
- `PAYMENT_AMOUNT_MISMATCH` is deliberately not under `security.`. The incident view takes that whole prefix, and a mismatch is a money discrepancy to reconcile, not an attack signal.
- `refundForOrder`, the refund half of the `order.canceled` listener, logs a real-provider refund instead of auditing it, because no request is behind it. It still audits `PAYMENT_REFUND_OWED_BY_HAND` for hand-paid refunds, since a human needs to see those.
- The module header refers to `src/modules/account/audit.ts` for the reason actions are declared by augmentation.

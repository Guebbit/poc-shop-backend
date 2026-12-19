---
source: src/modules/payments/services/reconcile.ts
source_sha256: a81f144f975899022c6ade4d60f164d898f83a68aa1b0cf9fc811d9ab16e3d97
context_sha256: d19a61f3d51d8fa2f1090e148bd411d4644a1937a8db7d7537f114fee06b7e61
generated_at: 2026-12-19T11:58:05.270086+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/reconcile.ts

## Purpose
Implements staff "reconcile" for a payment that has been refunded past what was paid. No money moves. The payment is stamped with who reconciled it, when, and the excess it covered. That takes it off the attention list until a later refund grows the excess beyond the covered amount. It backs `POST /payments/:id/reconcile`.

## Key elements
- `markReconciled(paymentId, reason, authContext, context)` is the only export. It is marked `@internal`, because the route's `update:Payment` check has already run. It does the following:
  - Loads the payment with `paymentRepository.findByIdScoped`, using `callerScope(authContext)`. If none is found it returns `paymentNotFound()`.
  - Returns a 409 if `isReconcilable(payment)` is false.
  - Calls `paymentRepository.markReconciled(paymentId, authContext.id, new Date())`. A falsy result also returns the 409.
  - On success it records an audit entry and returns `generateSuccess(final, 200)`.
- `notReconcilable()` is a private helper. It builds a 409 reject with `ERROR_CODES.PAYMENT_NOT_RECONCILABLE` and the i18n message `payments.not-reconcilable`.

## Relationships
- **`src/modules/payments/controllers/post-payment-reconcile.ts`** is the route handler that calls `markReconciled`.
- **`src/modules/payments/repository.ts`** supplies `findByIdScoped` and the conditional `markReconciled` write.
- **`src/modules/payments/services/scope.ts`** supplies `callerScope`, which builds the scope from the auth context.
- **`src/modules/payments/services/errors.ts`** supplies `paymentNotFound`, the 404.
- **`src/modules/payments/domain/index.ts`** and **`src/modules/payments/domain/lifecycle.ts`** supply `isReconcilable` and `refundedPastPaidBy`.
- **`src/modules/payments/model.ts`** supplies the `PaymentDocument` type.
- **`src/modules/payments/audit.ts`** supplies the `PAYMENT_RECONCILED` action from `paymentsAuditActions`. **`src/infrastructure/observability/audit.ts`** supplies `recordAudit`.
- **`src/domain-primitives/money.ts`** supplies `toDecimalString`, which formats the excess for the audit metadata.
- **`src/infrastructure/http/response.ts`** supplies `generateReject` and `generateSuccess` plus the response types.
- **`src/infrastructure/i18n/index.ts`** supplies `t`. **`src/infrastructure/i18n/context.ts`** is also a neighbor.
- **`src/types/auth-context.ts`** supplies `AuthContext` and `CallerContext`.
- **`src/modules/payments/tests/integration/staff-reads.test.ts`** is a neighboring test file.

## Notes
- The conditional write in the repository is the real guard. If the payment was reconciled or its refunds changed after the read, the caller gets the same 409.
- The audit entry has `targetType: 'order'` and `targetId` set to the payment's `orderId`. The payment id, the excess as a decimal string in the payment's currency, and the `reason` go in `metadata`.
- The audit is recorded only on success, with outcome `'success'`. Rejections are not audited here.
- A reconcile covers only the excess at that moment. A later refund that grows the excess puts the payment back on the attention list.

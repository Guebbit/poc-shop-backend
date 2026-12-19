---
source: src/modules/payments/model.ts
source_sha256: a355fb33f409570d394674dad93692c1cb6decfcea30d2bbb809ba44d33cd54a
context_sha256: 8872668a2a912183d1da1100e1060bf3559fb2a5400e40198a4c6e22b3564500
generated_at: 2026-12-19T11:54:08.692438+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/model.ts

## Purpose
Mongoose model for payments: one document per order, enforced by a `unique` index on `orderId`. A retry after a decline re-confirms the same document instead of creating a second one. The status vocabulary is the provider-facing payment lifecycle, separate from the order's customer-facing status. It comes from `PaymentStatus` in the `@types` contract, so the enum and the wire format stay in sync.

## Key elements
- `PaymentDocument` is the document interface. Its fields include:
  - `orderId`, optional `userId` (unset when the account is erased), `amount`, `currency`, `status`, `provider`, `method`.
  - Optional `providerRef`, `cardLast4`, `reference`, `receivedAt`.
  - Bank-transfer fields: `transferReference` and `payBy`.
  - `amountRefunded`, plus the embedded arrays `refunds` and `disputes`.
  - `handledCancelEvents`, which holds outbox ids of `order.canceled` events already processed.
  - Reconciliation fields: `reconciledAt`, `reconciledBy` and `reconciledAmount`.
- `RefundRecord` is one embedded record per refund attempt.
  - It holds `amount`, `currency`, `status`, `reason` and `idempotencyKey`.
  - It also holds the optional `returnId`, `lines` and `shipping`.
  - Deadline fields: `dueBy` and `dueRule`.
  - Provider fields: `providerRefundRef` and `failureReason`.
  - Retry fields: `attempts`, `attemptedAt` (the fence token for the current attempt) and `nextAttemptAt`.
  - Settlement fields: `settledByHand`, `paidOutside`, `settledAgainstDispute` and `settledAt`.
  - Reversal fields: `reversedAt` and `reversedAfterSettling`.
- `RefundLine` is a returned product line (`productId`, `quantity`). It is used to find VAT rates for credit notes.
- `DisputeRecord` is an embedded bank dispute, unique per `disputeRef`.
  - It holds `kind`, `status`, `reason`, `amount`, `evidenceDueBy`, `fundsWithdrawn` and `dashboardUrl`.
  - Timestamps: `openedAt`, `closedAt` and `observedAt`. `observedAt` fences out-of-order provider reports.
- `RefundSettlement` describes what settling a refund records. It carries the provider's refund id or the hand-settle flag, the attempt fence, and the statuses a hand settle may start from.
- `PaymentModel` is the `Model<PaymentDocument>` type. Queries live in `./repository` and rules in `./services`.
- Schema definitions follow the interfaces, starting with a `refundSchema`. The visible content ends partway through it, so the rest of the schema, indexes and exports are not shown here.
- Imports: `applySerialization`, `isPlainObject`, `moneyPath` and `moneyPlugin`. The contract enums and `PaidOutside` come from `@types`.

## Relationships
- Imports `applySerialization` from `infrastructure/persistence/serialize`, `moneyPath` and `moneyPlugin` from `infrastructure/persistence/money-field`, and `isPlainObject` from `infrastructure/object-guards`.
- The file's own comments say queries live in `./repository` and rules in `./services`. The neighbors `repository.ts` and `services/*` (announce, disputes, effects, external-refunds, intent, list, notify, offline) are therefore the consumers of these types and the model.
- `presenter.ts` shapes documents for the wire. Many fields are documented as staff-only or never published (`providerRef`, `idempotencyKey`, `lines`, `shipping`, `attempts` and others).
- `index.ts` is the module entry point. `scenarios/flows/backdate.ts` also relates to this file through the dependency graph.

## Notes
- Money amounts (`amount`, `amountRefunded`, refund and dispute `amount`) are decimal strings, not numbers.
- `amountRefunded` counts a refund as soon as it is opened. This stops racing partial refunds from over-refunding.
- `providerRef` is the webhook lookup key. It is indexed and unique, absent on `manual` payments, and never published.
- `payments` deliberately holds only plain-string ids for returns and disputes (`returnId`, `settledAgainstDispute`). It knows nothing of `returns` or `invoicing`.
- `attemptedAt` fences refund attempts. A settle or failure only lands on a `pending` record that still carries the same value.
- `reversedAt` is set once and never cleared.
- A refund can be born `succeeded` with `settledByHand` and `paidOutside` when staff report the money already went back. No provider is asked in that case.
- `handledCancelEvents` makes redelivered cancel events idempotent, even after staff voided the first refund.

---
source: src/modules/returns/domain/index.ts
source_sha256: 6d7e42590fc05b4d538b5d624bece79a9cad1f22e1d48a71b413f4f5f0e12a47
context_sha256: 6ee3d07117df0525585de6acfe2e88d6676b07cc260c9ec6c0acf590bcb43df1
generated_at: 2026-12-14T14:00:08.732140+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/domain/index.ts

## Purpose
Barrel file for the returns module's domain layer. Its doc comment describes that layer as pure rules only, with lint enforcing that it has no Express, Mongoose or tier dependencies. The file contains no logic. It re-exports the public values and types of the sibling domain files from one entry point.

## Key elements
Everything is a re-export. Each group comes from one sibling file:

- **`lifecycle`**
  - Values: `RETURN_EVENTS`, `returnLifecycle`, `QUANTITY_HOLDING_RETURN_STATUSES`, `BACK_RETURN_STATUSES`, `holdsReturnedGoods`, `handsUnitsBack`, `initialStatusFor`.
  - Types: `ReturnEvent`, `ReturnStatus`, `ReturnReason`, `ReturnKind`, `ReturnRemedy`.
- **`quantities`**
  - Values: `returnableQuantities`, `quantitiesByProduct`, `returnableLinesOf`, `wireLines`, `checkRequestedLines`, `takesLastUnit`.
  - Types: `ProductQuantity`, `LinesVerdict`.
- **`reasons`**
  - Values: `CONFORMITY_REASONS`, `WITHDRAWAL_WINDOW_REASONS`, `isGuaranteeReason`, `isReasonOpen`, `policyExceptionsOf`, `reasonsOpenAt`.
  - Type: `FrozenDeadlines`.
- **`statement`**
  - Value: `checkStatement`.
  - Types: `Statement`, `StatementInput`, `StatementVerdict`.
- **`receipt`**
  - Values: `afterReceipt`, `owesMoney`.
  - Type: `ReceiptRefund`.
- **`restock`**
  - Value: `resolveRestock`.
  - Types: `RestockRequest`, `RestockVerdict`.
- **`status-projection`**
  - Value: `projectReturnStatus`.
  - Types: `ProjectedReturn`, `ProjectedReturnStatus`.
- **`refund-amount`**
  - Values: `refundAmountFor`, `cancellationRefundFor`, `shippingStillOwed`.
  - Types: `RefundInputs`, `RefundBreakdown`, `RefundVerdict`, `CancellationInputs`.
- **`accounting`**
  - Value: `accountsOf`.
  - Types: `AccountedReturn`, `OrderAccounts`.
- **`refund-due`**
  - Values: `PROOF_OPENS_REFUND_FOR`, `proofOpenedRefund`, `proofOpensRefund`, `refundDueByOf`.
  - Types: `RefundDueInput`, `ReturnRefundDue`.

## Relationships
- It re-exports from ten sibling files: `lifecycle.ts`, `quantities.ts`, `reasons.ts`, `statement.ts`, `receipt.ts`, `restock.ts`, `status-projection.ts`, `refund-amount.ts`, `accounting.ts` and `refund-due.ts`.
- The file content does not show how the other neighbors use it. These are `src/modules/returns/index.ts`, `src/modules/returns/repository.ts`, and `src/modules/returns/services/cancel.ts`, `src/modules/returns/services/cancel-right.ts` and `src/modules/returns/services/cancel-remainder.ts`. Their link to this file is a dependency-graph edge, and the content does not show its direction.

## Notes
- Types are re-exported with `export type`, separate from the value exports.
- The doc comment points to `docs/understand/domain-layer.md#_1-the-folder` for the rationale behind the folder layout.
- A symbol that a sibling file exports but this file doesn't list is not available through this barrel.

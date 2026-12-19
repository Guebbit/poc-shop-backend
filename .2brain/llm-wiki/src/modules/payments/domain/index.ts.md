---
source: src/modules/payments/domain/index.ts
source_sha256: 758ef3a633c16d2009a5fb46466e9846efe399d8012a4a0468cdffe1f2745b0c
context_sha256: 57011cdc73107407f4ce30597f898c712f928081e105225a889294c6f72f5ee2
generated_at: 2026-12-19T11:53:11.033788+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/domain/index.ts

## Purpose
Barrel file for the payments domain layer. It re-exports the pure business rules (status sets, refund and dispute predicates, reference parsing, display status) from the sibling files in `domain/`. The module doc says this layer is lint-guaranteed free of Express, Mongoose and every tier. The folder exists because the payment status vocabulary is 6 values wide, past the threshold that makes a `domain/` folder mandatory.

## Key elements
The file contains no logic of its own. It only re-exports, grouped by source file:

- **`./lifecycle`**
  - Status sets: `CONFIRMABLE_PAYMENT_STATUSES`, `IN_FLIGHT_PAYMENT_STATUSES`, `SETTLEABLE_PAYMENT_STATUSES`, `SUCCESS_SETTLEABLE_PAYMENT_STATUSES`, `REAPABLE_PAYMENT_STATUSES`, `REFUNDABLE_PAYMENT_STATUS`.
  - Amount and refusal helpers: `remainingOf`, `refundRefusalOf`, `exceedsRemaining`, `exceedsBy`, `refundedPastPaidBy`.
  - Provider and transfer predicates: `MANUAL_PROVIDER`, `isHandRecorded`, `isOpenTransfer`, `isLateTransfer`.
  - Refund state: `OPEN_REFUND_STATUSES`, `isOpenRefund`, `mayBeCanceled`, `refundDueBy`, `nextRefundAttemptAt`, `FINAL_REFUND_FAILURES`, `UNCLEAR_REFUND_FAILURES`, `MONEY_DID_NOT_MOVE_FAILURES`, `isFinalFailure`, `isReversed`, `owesBuyerAnotherWay`, `isReconcilable`, `mayBeSettledByHand`.
  - Type: `RefundDue`.
- **`./disputes`**: `OPEN_DISPUTE_STATUSES`, `openDisputeFilter`, `isOpenDispute`, `hasOpenDispute`, `hasOpenChargeback`, `lostToChargebacks`, `bankKeptMoney`, `keptInOtherCurrency`, `anyDisputeKeptMoney`, `otherCurrencyKept`. Types: `DisputeFacts`, `DisputablePayment`.
- **`./dispute-end`**: `refundsOwedAfterDispute`, `refundsOwedAfterWin`, `disputeBehindRefund`. Type: `RefundOwedAfterDispute`. These cover the refunds a dispute ending hands back to staff.
- **`./transfer-reference`**: `buildReference` and `parseReference`, for the RF creditor reference on bank-transfer payments and its admin-side parse.
- **`./display-status`**: `displayStatusOf` and `displayStatusFilter`, which give the label a payment shows and the query behind each label. Type: `DisplayStatusInput`.

## Relationships
- Re-exports from `lifecycle.ts`, `disputes.ts`, `dispute-end.ts`, `transfer-reference.ts` and `display-status.ts`. Those files hold the actual implementations.
- The other neighbors sit outside `domain/`: `src/modules/payments/repository.ts`, `src/modules/payments/presenter.ts`, `src/modules/payments/attention-queries.ts`, `src/modules/payments/services/announce.ts`, `src/modules/payments/services/deadline.ts`, `src/modules/payments/services/disputes.ts`, `src/modules/payments/services/external-refunds.ts`, `src/modules/payments/services/intent.ts`, the module's `src/modules/payments/index.ts`, and the test double `scenarios/support/doubles/payments/fake.ts`. They are linked to this file in the dependency graph, and the likely reason is that they consume the rules through this barrel. The file itself shows only the re-exports.

## Notes
- Add new domain rules to the matching sibling file and re-export them here. Keep the layer pure: no Express, Mongoose or tier imports.
- Types are re-exported with `export type`.
- Further background is in `docs/understand/domain-layer.md#_1-the-folder`.

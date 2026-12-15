---
source: src/modules/payments/domain/index.ts
source_sha256: 2d3d76ce4acbf49faf79cfd532ea7348b1e81b480c9496dda4cca80333da9d53
context_sha256: d847593ec59b8cfb1f53ff6a4020d39f707425200ea443b172a9ef496d1840a5
generated_at: 2026-12-14T13:38:28.565147+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/domain/index.ts

## Purpose
Barrel file for the payments module's domain layer. It re-exports the pure business rules (no Express, Mongoose, or tier dependencies, which lint enforces) from the `domain/` sub-files. The payment status vocabulary has six values. That is wide enough to require a `domain/` folder instead of scattering constants next to each write that uses them.

## Key elements
Everything here is a re-export. The file defines no logic of its own.

- **From `./lifecycle`**
  - Status sets: `CONFIRMABLE_PAYMENT_STATUSES`, `IN_FLIGHT_PAYMENT_STATUSES`, `SETTLEABLE_PAYMENT_STATUSES`, `SUCCESS_SETTLEABLE_PAYMENT_STATUSES`, `REAPABLE_PAYMENT_STATUSES`, `REFUNDABLE_PAYMENT_STATUS`.
  - Amount and refusal helpers: `remainingOf`, `refundRefusalOf`, `exceedsRemaining`, `exceedsBy`.
  - Manual and transfer predicates: `MANUAL_PROVIDER`, `isHandRecorded`, `isOpenTransfer`, `isLateTransfer`.
  - Refund state: `OPEN_REFUND_STATUSES`, `isOpenRefund`, `mayBeCanceled`, `refundDueBy`, `nextRefundAttemptAt`, `mayBeSettledByHand`.
  - Refund failure classification: `FINAL_REFUND_FAILURES`, `UNCLEAR_REFUND_FAILURES`, `MONEY_DID_NOT_MOVE_FAILURES`, `isFinalFailure`, `isReversed`, `owesBuyerAnotherWay`.
  - Type: `RefundDue`.
- **From `./disputes`**
  - Dispute rules: `OPEN_DISPUTE_STATUSES`, `openDisputeFilter`, `isOpenDispute`, `hasOpenDispute`, `hasOpenChargeback`.
  - Lost-money helpers: `lostToChargebacks`, `bankKeptMoney`, `keptInOtherCurrency`, `anyDisputeKeptMoney`, `otherCurrencyKept`.
  - Types: `DisputeFacts`, `DisputablePayment`.
- **From `./dispute-end`**
  - `refundsOwedAfterDispute`, `refundsOwedAfterWin`, `disputeBehindRefund`. These cover the refunds a finished dispute hands back to staff.
  - Type: `RefundOwedAfterDispute`.
- **From `./transfer-reference`**
  - `buildReference` and `parseReference`. They build the RF creditor reference for bank-transfer payments and parse it on the admin side.
- **From `./display-status`**
  - `displayStatusOf` and `displayStatusFilter`. They give the label a payment shows and the query behind each label.
  - Type: `DisplayStatusInput`.

## Relationships
- It re-exports from the five sibling files `lifecycle.ts`, `disputes.ts`, `dispute-end.ts`, `transfer-reference.ts`, and `display-status.ts`.
- Consumers elsewhere in the module import the domain rules through this barrel. The graph shows `src/modules/payments/index.ts`, `presenter.ts`, `repository.ts`, and the services `announce.ts`, `deadline.ts`, `disputes.ts`, `external-refunds.ts`, `intent.ts`, and `list.ts`.
- The test double `scenarios/support/doubles/payments/fake.ts` is also linked to this file in the graph.

## Notes
- Add new domain rules to the matching sub-file and re-export them here. This keeps the public surface of the domain layer in one place.
- The domain layer must stay pure. Lint forbids Express, Mongoose, and tier imports in it.
- More background is in `docs/understand/domain-layer.md#_1-the-folder`.

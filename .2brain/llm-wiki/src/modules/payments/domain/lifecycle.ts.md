---
source: src/modules/payments/domain/lifecycle.ts
generated_at: 2026-12-19T11:53:31.919802+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/domain/lifecycle.ts

## Purpose
Defines the payment lifecycle rules: which statuses each write going through `settlePayment` (in `src/modules/payments/services/settlement.ts`) may run *from*, plus the refund-eligibility and refund-failure rules. It answers only "may I still move this payment", never "to what". Status sets are arrays so they double as the `$in` filter of conditional repository writes (`updateStatusIfIn`/`upsertConfirmable`) and as membership tests. The set itself is the guard.

## Key elements
- **Status sets**
  - `CONFIRMABLE_PAYMENT_STATUSES`: `requires_confirmation`, `declined`.
  - `IN_FLIGHT_PAYMENT_STATUSES`: `requires_action`, `processing`. The next step is sync.
  - `SETTLEABLE_PAYMENT_STATUSES`: every non-terminal status. Excluding `succeeded` and `canceled` makes settlement at-most-once.
  - `SUCCESS_SETTLEABLE_PAYMENT_STATUSES`: the settleable set plus `canceled`, so money landing on a canceled intent is still recorded.
  - `REAPABLE_PAYMENT_STATUSES`: an allow-list of statuses the retention reaper may delete.
- **Hand-recorded payments**
  - `MANUAL_PROVIDER` (`'manual'`).
  - `isHandRecorded`: true when the provider is manual.
  - `isOpenTransfer`: a manual payment in `requires_action` with a transfer reference.
  - `isLateTransfer`: a canceled payment with a transfer reference whose order is no longer payable. The caller passes `orderPayable`, because the domain may not import `orders`.
- **Refund eligibility**
  - `REFUNDABLE_PAYMENT_STATUS` (`succeeded`).
  - `RefundEligibleFacts` (interface).
  - `remainingOf`: paid, minus refunded (pending counts), minus chargebacks lost, in minor units (`Money`).
  - `refundRefusalOf`: returns `'disputed'`, `'not_settled'`, `'nothing_left'` or `undefined`. The first match wins. It backs both the `PaymentActions.refund` flag and the refund door.
- **Refund records**
  - `OPEN_REFUND_STATUSES`: `pending` and `failed`.
  - `isOpenRefund`: open status and not a staff-canceled record (`failureReason === canceled`).
  - `isReversed`: true when `reversedAt` is set.
  - `owesBuyerAnotherWay`: an open refund that is reversed or finally refused, excluding `disputed`.
  - `RefundFacts` and `RefundablePayment` (interfaces).
- **Failure classification**
  - `FINAL_REFUND_FAILURES`: `declined`, `expired_or_canceled_card`, `lost_or_stolen_card`, `provider_removed`, `disputed`. These are never retried.
  - `UNCLEAR_REFUND_FAILURES`: `provider_unavailable`, `unknown`. The money may have moved.
  - `MONEY_DID_NOT_MOVE_FAILURES`: the final failures except `disputed`, plus `insufficient_funds`.
  - `isFinalFailure`.

The file continues past the portion shown here, with at least one more helper for comparing records by identity.

## Relationships
- Imports `addMoney`, `subtractMoney`, `toMinorUnits`, `NO_MONEY` and `Money` from `src/domain-primitives/money.ts`, and `DAY_MS` and `MINUTE_MS` from `src/domain-primitives/time.ts`.
- Imports `hasOpenChargeback`, `hasOpenDispute`, `lostToChargebacks` and `DisputablePayment` from `./disputes` (`src/modules/payments/domain/disputes.ts`). The `disputed` refusal and the remaining-amount calculation depend on them.
- Imports `RefundStatus`, `RefundFailureReason`, `PaymentStatus` and `RefundDueRule` from `@types`.
- The docs name `settlePayment` and `src/modules/payments/repository.ts` as the consumers that rely on these sets as write guards. The other neighbors, such as `services/announce.ts`, `services/deadline.ts`, `services/intent.ts`, `services/list.ts`, `services/notify.ts`, `presenter.ts`, `attention-queries.ts`, `display-status.ts`, `dispute-end.ts`, `src/modules/payments/domain/index.ts` and the scenarios fake, are linked in the graph. This excerpt does not show how they use the file.

## Notes
- Adding a status to a set changes what the database write allows, not only what a check reports.
- `REAPABLE_PAYMENT_STATUSES` is an allow-list, so a new money status is not deleted by default.
- `isLateTransfer` takes `orderPayable` from the caller because the domain layer cannot import `orders`.
- A staff-canceled refund also has status `failed` but is closed. `isOpenRefund` and `owesBuyerAnotherWay` treat it as not open.
- `MONEY_DID_NOT_MOVE_FAILURES` is deliberately not the same as `FINAL_REFUND_FAILURES`. `insufficient_funds` is still retried, but the money did not move.
- Further detail is in `docs/modules/orders-status-and-timeline.md#placement-and-permission`.

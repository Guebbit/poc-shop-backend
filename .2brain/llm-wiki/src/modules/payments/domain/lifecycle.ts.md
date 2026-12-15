---
source: src/modules/payments/domain/lifecycle.ts
source_sha256: 14b6abf989f9fb5e77bbd0db5a6362ca2b95e2c6e6b5cd1939a599741f017c43
context_sha256: 43f22df4568a04217eaeebd17fd08d48350898582b3a73e2c442b6ad7e94afa9
generated_at: 2026-12-14T13:38:50.840622+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/domain/lifecycle.ts

## Purpose
Defines the payment lifecycle rules: which statuses a payment may be moved *from* for each write that goes through `settlePayment` (in `src/modules/payments/services/settlement.ts`). It only answers "may I still move this payment", never "to what". The status sets are arrays so they can serve both as the `$in` of a conditional repository write (`updateStatusIfIn` / `upsertConfirmable`) and as membership tests. The file also holds the refund-eligibility and refund-failure classification rules.

## Key elements
- **Status sets (`PaymentStatus[]`)**
  - `CONFIRMABLE_PAYMENT_STATUSES`: `requires_confirmation` and `declined`. These are the statuses `confirmPayment` may run from.
  - `IN_FLIGHT_PAYMENT_STATUSES`: `requires_action` and `processing`. The next step for these is `sync`.
  - `SETTLEABLE_PAYMENT_STATUSES`: every non-terminal status. `succeeded` and `canceled` are excluded, which makes settlement at-most-once.
  - `SUCCESS_SETTLEABLE_PAYMENT_STATUSES`: the settleable set plus `canceled`. Money that lands on a canceled intent is recorded and then returned.
  - `REAPABLE_PAYMENT_STATUSES`: the statuses the retention reaper may delete. This is an allow-list.
- **Provider and transfer predicates**
  - `MANUAL_PROVIDER` (`'manual'`) and `isHandRecorded`: identify payments an operator recorded by hand.
  - `isOpenTransfer`: a hand-recorded payment in `requires_action` that has a `transferReference`.
  - `isLateTransfer(payment, orderPayable)`: a `canceled` payment that keeps its `transferReference`, where the order can no longer be paid. The caller supplies the order's `isPayable` answer, because the domain may not import `orders`.
- **Refund eligibility**
  - `REFUNDABLE_PAYMENT_STATUS` (`succeeded`).
  - `RefundEligibleFacts`: the slice of a payment these rules read.
  - `remainingOf`: amount, minus `amountRefunded` (pending refunds count), minus what lost chargebacks took. It returns `Money` in minor units.
  - `refundRefusalOf`: returns `'disputed'`, `'not_settled'`, `'nothing_left'` or `undefined`, checked in that order. It is the single rule behind both the `PaymentActions.refund` flag and the refund door.
- **Refund record state**
  - `OPEN_REFUND_STATUSES` (`pending`, `failed`) and `isOpenRefund`. A staff-canceled record (`failureReason === canceled`) is closed for good.
  - `FINAL_REFUND_FAILURES`: refusals that end retrying (`declined`, `expired_or_canceled_card`, `lost_or_stolen_card`, `provider_removed`, `disputed`). `isFinalFailure` tests membership.
  - `UNCLEAR_REFUND_FAILURES`: `provider_unavailable` and `unknown`. The money may have moved.
  - `MONEY_DID_NOT_MOVE_FAILURES`: the final failures except `disputed`, plus `insufficient_funds`. After these an operator may report the refund as returned by hand.
  - `owesBuyerAnotherWay`: the refund is open, is not `disputed`, and is either reversed or has a final failure.
  - `isReversed`: `reversedAt` is set.
  - `RefundFacts` and `RefundablePayment`: the slices of a refund record and of a payment that the refund rules read.

## Relationships
- Imports `addMoney`, `subtractMoney`, `toMinorUnits` and `Money` from `@domain-primitives/money` (`src/domain-primitives/money.ts`), and `DAY_MS` and `MINUTE_MS` from `@domain-primitives/time` (`src/domain-primitives/time.ts`).
- Imports `hasOpenChargeback`, `hasOpenDispute`, `lostToChargebacks` and `DisputablePayment` from `./disputes`. The chargeback and dispute facts feed `remainingOf` and `refundRefusalOf`.
- Imports `RefundFailureReason`, `RefundStatus`, `PaymentStatus` and `RefundDueRule` from `@types`.
- Its doc comments name `updateStatusIfIn` / `upsertConfirmable` in `repository.ts` as the conditional writes the status sets back.
- The other graph neighbors (`display-status.ts`, `dispute-end.ts`, `index.ts`, `presenter.ts`, the `services/*` files and the fake in `scenarios/support/doubles/payments/fake.ts`) are not referenced in the visible part of the file. Only their relation through the dependency graph is known.

## Notes
- Membership in these sets is the guard. Each backs a conditional write, so changing a set changes what the write can match.
- `REAPABLE_PAYMENT_STATUSES` is an explicit allow-list, so a money status added later is not deleted by default. Its current contents equal `SUCCESS_SETTLEABLE_PAYMENT_STATUSES`.
- The domain may not import `orders`. `isLateTransfer` takes the order's payability as a boolean for this reason.
- `FINAL_REFUND_FAILURES` and `MONEY_DID_NOT_MOVE_FAILURES` are deliberately different sets. `insufficient_funds` is retried but moved no money, and `disputed` is final but the bank already returned the money.
- Some imports (`addMoney`, `hasOpenDispute`, `DAY_MS`, `MINUTE_MS`, `RefundDueRule`) are not used in the visible part of the file. They may be used further down.

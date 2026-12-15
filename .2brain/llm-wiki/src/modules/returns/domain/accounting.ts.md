---
source: src/modules/returns/domain/accounting.ts
source_sha256: 17499a77906983e5695d700ab69b114d229262fb3231f890ac55de05e507370f
context_sha256: 493a7f688b6b5b79f18e566be6b49c6ddd2aea9e3f1556d61d4baa37c5ade519
generated_at: 2026-12-14T13:59:52.675541+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/domain/accounting.ts

## Purpose
Pure domain logic that works out which units of an order are already accounted for (canceled before shipping, or returned) and how much delivery has already been refunded. It exists so the rule "shipping is refunded by whichever cancel or return takes the LAST unit" can be tested without a database.

## Key elements
- `AccountedReturn` (interface): the minimal shape of a return the accounting reads: `kind`, `status`, `reason`, optional `proofOfSendingAt`, `refundOnProof`, `remedy`, `shippingRefund`, and `lines` (`productId` plus `quantity`).
- `OrderAccounts` (interface): the result, with `accountedFor` (a `ProductQuantity[]`) and `shippingRefunded` (a decimal string).
- `isSettled` (module-private): decides whether a return's units count as settled. A return is settled if any of these hold:
  - It is a `cancellation`.
  - Its refund opened on the proof of sending (`proofOpenedRefund`).
  - Its status is in `BACK_RETURN_STATUSES` and it does not hand units back to the buyer (`handsUnitsBack`).
- `accountsOf(returns, currency)` (exported): filters the settled returns. It flattens their lines with `wireLines` into `accountedFor`. It sums each `shippingRefund` in minor units and returns the total as a decimal string.

## Relationships
- `src/domain-primitives/money.ts`: supplies `addMoney`, `toMinorUnits`, `toDecimalString` and `NO_MONEY`. The delivery refunds are summed in minor units rather than as floats.
- `src/modules/returns/domain/lifecycle.ts`: supplies `BACK_RETURN_STATUSES`, `handsUnitsBack`, and the types `ReturnKind`, `ReturnReason`, `ReturnRemedy` and `ReturnStatus`.
- `src/modules/returns/domain/refund-due.ts`: supplies `proofOpenedRefund`, used in the settled check.
- `src/modules/returns/domain/quantities.ts`: supplies `wireLines` and the `ProductQuantity` type.
- `src/modules/returns/services/cancellation-refund.ts` and `src/modules/returns/services/receive.ts`: the return-receive and cancellation-refund flows that need to know whether the current action takes the last unit and how much delivery is still owed. Their exact use of this file isn't visible here.
- `src/modules/returns/domain/index.ts`, `src/modules/returns/tests/unit/domain.test.ts` and `tests/contract/ownership-shop.contract.test.ts` are also linked to it in the dependency graph. Their exact use isn't visible here.

## Notes
- `returns` must exclude the return being settled now. The caller is responsible for this.
- A return whose remedy is a repair or a replacement settles no units and refunds no delivery, even once its goods are `received` or `closed`.
- A return whose refund opened on proof of sending counts as settled even if the parcel hasn't arrived.
- A missing `shippingRefund` counts as 0.

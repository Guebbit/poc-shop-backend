---
source: src/modules/payments/domain/disputes.ts
source_sha256: 151acda24876fcb7253fc751206a81e4983e3c27fcc1b3950a01b529488129c3
context_sha256: 3fb73908917ea4b1e8851159f5a5b9922ce5c2bd872d6831be34b17208db8f92
generated_at: 2026-12-19T11:52:55.865702+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/domain/disputes.ts

## Purpose
Pure domain rules for payment disputes. A dispute is the buyer's bank querying a card payment: an `inquiry` takes no money, while a `chargeback` takes it back at once and opens an evidence window. The file decides what the shop may still do with a payment while a dispute stands. A chargeback is not a refund. It never raises `payment.refunded` and never issues a credit note, because Saleor lowers `charged` rather than `refunded`.

## Key elements
- `DisputeFacts`: the slice of a stored dispute the rules read (`kind`, `status`, `amount`, `currency`).
- `DisputablePayment`: a payment as the rules see it, with an optional `disputes` array.
- `OPEN_DISPUTE_STATUSES`: `needs_response` and `under_review`, the statuses where someone still has a move to make.
- `openDisputeFilter()`: returns a Mongo `$elemMatch` filter matching payments with any dispute in an open status. It backs the staff list's `disputed` filter.
- `isOpenDispute(dispute)`: whether a dispute's status is open.
- `hasOpenDispute(payment)`: whether any dispute of any kind is open.
- `hasOpenChargeback(payment)`: whether an open dispute is a chargeback. The bank holds the money, so the shop cannot refund it too. An open inquiry does not count, so refunds stay allowed and a full refund ends it.
- `bankKeptMoney(dispute)`: true for a chargeback with status `lost` or `accepted`. Inquiries and `won` or `closed` disputes give nothing up.
- `keptInOtherCurrency(dispute, currency)`: the bank kept money, in a currency different from the payment's.
- `anyDisputeKeptMoney(payment)`: whether any dispute kept money, in any currency.
- `otherCurrencyKept(payment, currency)`: the currency of the first kept dispute that is in another currency, or `undefined`.
- `lostToChargebacks(payment, currency)`: a `Money` total, in minor units, of the amounts of kept chargebacks in the payment's currency. It is built with `addMoney` and `toMinorUnits`.

## Relationships
- Imports `addMoney`, `toMinorUnits` and the `Money` type from `src/domain-primitives/money.ts`.
- Imports the `DisputeKind` and `DisputeStatus` enums from `src/types/index.ts`.
- The neighbors `dispute-end.ts`, `lifecycle.ts`, the services (`disputes.ts`, `list.ts`, `refunds.ts`) and the unit tests (`dispute-end.test.ts`, `refund-rules.test.ts`) are linked to this file in the dependency graph. The file's code does not show how each uses it. Plausibly, `list.ts` uses the `disputed` filter and `refunds.ts` the refund limits, but that is not visible here.

## Notes
- Money in a currency other than the payment's is never subtracted by `lostToChargebacks`. Its amount is not in the payment's money, so staff must check it in the provider's dashboard. `keptInOtherCurrency` and `otherCurrencyKept` exist to flag this case.
- A late `won` outcome needs no adjustment: funds are reinstated, so `lostToChargebacks` stops counting it and the room to refund returns automatically.
- `anyDisputeKeptMoney` exists because several disputes can stand on one payment. A refund held back for one of them is already paid by whichever dispute the bank kept.
- `otherCurrencyKept` returns the first match only.
- Missing `disputes` is treated as an empty list throughout.

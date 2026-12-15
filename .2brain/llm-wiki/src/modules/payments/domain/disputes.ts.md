---
source: src/modules/payments/domain/disputes.ts
source_sha256: 151acda24876fcb7253fc751206a81e4983e3c27fcc1b3950a01b529488129c3
context_sha256: 67b804ef4b3865ce5a9d9d70a57454b7bafb771f843648085820171dd1e88c47
generated_at: 2026-12-14T13:38:18.861110+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/domain/disputes.ts

## Purpose
Pure rules for card-payment disputes. An `inquiry` takes no money; a `chargeback` takes it back at once and opens an evidence window. A chargeback is not a refund: Saleor lowers `charged`, not `refunded`. It never raises `payment.refunded` and never issues a credit note. These functions only decide what the shop may still do with the payment while a dispute stands.

## Key elements
- `DisputeFacts`: the slice of a stored dispute the rules read (`kind`, `status`, `amount` as a string, `currency`).
- `DisputablePayment`: a payment as the rules see it, with an optional `disputes` list.
- `OPEN_DISPUTE_STATUSES`: `needs_response` and `under_review`, the statuses where someone still has a move to make.
- `openDisputeFilter()`: returns a Mongo `$elemMatch` filter on `disputes.status` in the open statuses. It backs the staff list's `disputed` filter.
- `isOpenDispute(dispute)`: true if the dispute's status is open.
- `hasOpenDispute(payment)`: true if any dispute is open, of any kind.
- `hasOpenChargeback(payment)`: true if an open dispute is a chargeback. An open inquiry does not count: refunds stay allowed, and a full refund ends it.
- `bankKeptMoney(dispute)`: true for a chargeback with status `lost` or `accepted`. Inquiries, `won` and `closed` never count.
- `keptInOtherCurrency(dispute, currency)`: the bank kept money, in a currency other than the payment's.
- `anyDisputeKeptMoney(payment)`: true if any dispute kept money, in any currency.
- `otherCurrencyKept(payment, currency)`: the currency of the first kept dispute in a foreign currency, or `undefined`.
- `lostToChargebacks(payment, currency)`: a `Money` total (minor units) of the amounts of kept chargebacks in the payment's currency, via `addMoney` and `toMinorUnits`. This is the amount the shop can no longer refund.

## Relationships
- Imports `addMoney`, `toMinorUnits` and the `Money` type from `src/domain-primitives/money.ts`.
- Imports `DisputeKind` and `DisputeStatus` from `src/types/index.ts`.
- `src/modules/payments/domain/dispute-end.ts` and `src/modules/payments/domain/lifecycle.ts` are sibling domain modules in the same graph neighborhood. This file's content shows no direct use of them.
- `src/modules/payments/repository.ts`, `src/modules/payments/services/list.ts`, `src/modules/payments/services/disputes.ts` and `src/modules/payments/services/refunds.ts` are its likely consumers: the filter, the open and chargeback checks, and the refund headroom. The file itself doesn't show their call sites.
- `src/modules/payments/tests/unit/dispute-end.test.ts` and `src/modules/payments/tests/unit/refund-rules.test.ts` are unit tests alongside it in the graph.

## Notes
- A `won` dispute takes nothing, so a late win restores refund room with no extra step.
- Kept amounts in another currency are not subtracted in `lostToChargebacks`. Use `keptInOtherCurrency` or `otherCurrencyKept` to flag them, since staff must check the provider's dashboard.
- `anyDisputeKeptMoney` exists because several disputes can stand on one payment, and a refund held back for one is already covered by whichever dispute the bank kept.
- `payment.disputes` may be undefined; every helper treats it as empty.
- Further background is in `docs/modules/payments.md#disputes`.

---
source: src/modules/payments/tests/unit/refund-rules.test.ts
source_sha256: 3ea8ca23fb1b76f2d04544bce61607be511833e082a1624c3cda38772ee0a1b0
context_sha256: 86038b4e9f6f2a0b25d9700cce8b13494961c44233593c0a4c9d268fe8def08e
generated_at: 2026-12-14T13:48:06.487076+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/unit/refund-rules.test.ts

## Purpose
Unit tests for the pure refund rules in the payments domain. They cover which refunds are still open, which may be voided or settled by hand, whether a refund fits the remaining amount, the legal refund deadline, how disputes affect refunds, and the single rule that decides whether a refund is refused.

## Key elements
- **Fixtures**
  - `paymentOn(provider)` builds a 100.00 EUR payment with no refunds.
  - `refundIn(facts)` builds a 30.00 EUR refund in a given state.
  - `chargeback(status, amount)` and `inquiry(status)` build dispute records.
  - `refundable` is a succeeded 100.00 EUR payment with nothing refunded.
- **`isOpenRefund`**: a table test. Pending refunds, and failed refunds with reason `unknown` or `declined`, are open. Succeeded refunds, and failed refunds with reason `canceled`, are not.
- **`mayBeCanceled`**
  - A hand-paid (`manual`) pending refund can be canceled. Succeeded and canceled ones cannot.
  - A card (`stripe`) refund can be canceled only after a `declined` or `insufficient_funds` failure. `unknown`, `provider_unavailable`, `pending` and `canceled` do not qualify.
- **"A refund the provider took back"**
  - A refund with `reversedAt` and `reversedAfterSettling` may be settled by hand, but it may not be canceled, because it already has its credit note.
  - If `reversedAfterSettling` is absent, it may be canceled.
  - If the failure reason is `disputed`, the dispute rule applies instead.
- **`exceedsRemaining`**
  - It holds an unsent refund that no longer fits.
  - It ignores refunds the provider took back.
  - It never holds a refund that already has a `providerRefundRef`.
- **`refundDueBy`**: returns the `dueBy` date stamped on the record, or `undefined` when there is none.
- **"the dispute rules"**
  - `hasOpenChargeback` is true only for open chargebacks (`needs_response`, `under_review`), not for inquiries.
  - `hasOpenDispute` also counts open inquiries.
  - `lostToChargebacks` sums only `lost` or `accepted` chargebacks in the payment's currency, in minor units (for example `4000`).
  - A refund refused as `disputed` can be settled or canceled once no dispute is open. That includes the cases of a lost chargeback, a won one, no disputes, and a closed inquiry. It is blocked while any dispute is open.
- **`refundRefusalOf`**
  - Returns `undefined` for a settled payment with money left and no open chargeback.
  - Returns `'disputed'` while a chargeback is open, ahead of other reasons.
  - Further cases are not visible in the provided content.

## Relationships
- Imports the rule functions under test (`exceedsRemaining`, `hasOpenChargeback`, `hasOpenDispute`, `isOpenRefund`, `lostToChargebacks`, `mayBeCanceled`, `mayBeSettledByHand`, `refundDueBy`, `refundRefusalOf` and `remainingOf`) from `@modules/payments/domain`. The dispute-related ones (`hasOpenChargeback`, `hasOpenDispute`, `lostToChargebacks`) likely live in `disputes.ts` and the refund-state ones in `lifecycle.ts`, but the test does not show where each one is defined.
- Imports the `DisputeKind`, `DisputeStatus`, `RefundFailureReason` and `RefundStatus` enums from `@types` (`src/types/index.ts`).

## Notes
- The tests are pure: they build plain objects and use no database, provider or mocks.
- Provider choice matters. `manual` refunds are cancelable while pending, but `stripe` refunds are cancelable only after a refusal that shows the money did not move.
- An open inquiry does not block refunds. An open chargeback does.
- A lost chargeback in another currency than the payment is not subtracted.
- `remainingOf` is imported, but its use is not visible in the provided portion.

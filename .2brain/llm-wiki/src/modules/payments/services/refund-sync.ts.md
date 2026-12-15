---
source: src/modules/payments/services/refund-sync.ts
source_sha256: d20aaee5467d212b9cf0fe0a28026495987013667e7f31e365beba445f1b2278
context_sha256: 76c3bf38e855ae5362c4fb484de46bd3dd8eefa72297bc5c01f2ca7ddc027c04
generated_at: 2026-12-14T13:42:50.660960+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/refund-sync.ts

## Purpose
Handles refunds from the provider's side. A refund the provider accepted but hasn't settled gets re-read until it ends. A provider's report on a refund, whether from a re-read or from the webhook's listing, is turned into the record's next state. The provider's own word is the only authority, and a delivery's body decides nothing. All writes are conditional, so redeliveries and races change nothing.

## Key elements
- **`applyRefundState(payment, refund, state, refundRef)`** maps a `ProviderRefundState` onto a refund record. It returns the updated payment, or `null` if nothing changed.
  - `succeeded` on an open refund calls `settleRefund`. It passes `providerRefundRef` and `from: OPEN_REFUND_STATUSES`.
  - `failed` on a refund that is open or settled (and not already reversed) calls `reverseRefund`. The reason is `state.failureReason`, falling back to `RefundFailureReason.declined`.
  - Anything else resolves to `null`.
- **`rereadRefund(payment, refund)`** asks the provider how an accepted refund ended, then applies the answer through `applyRefundState`. It returns `null` without calling the provider if the refund has no `providerRefundRef`, the provider can't be resolved, or the status isn't `pending`. A provider error is logged as a warning and yields `null`, so the next sweep asks again.
- **`isOpenOrSettled`** is a private helper. It is true when the refund is not reversed and is either `succeeded` or open.

## Relationships
- **`src/modules/payments/services/refund-settlement.ts`**: supplies `settleRefund` and `reverseRefund`, which perform the conditional writes.
- **`src/modules/payments/services/external-refunds.ts`**: the module doc names it as the source of the webhook listing whose reports are applied here.
- **`src/modules/payments/providers/registry.ts`**: `paymentProviderRegistry` resolves the provider, whose `retrieveRefund` is called.
- **`src/modules/payments/providers/index.ts`**: the source of the `ProviderRefundState` type.
- **`src/modules/payments/domain/index.ts`**: supplies `OPEN_REFUND_STATUSES`, `isOpenRefund` and `isReversed`.
- **`src/modules/payments/model.ts`**: supplies the `PaymentDocument` and `RefundRecord` types.
- **`src/types/index.ts`**: supplies the `RefundStatus` and `RefundFailureReason` enums.
- **`src/infrastructure/adapters/logger.ts`**: used to warn when a re-read fails.

## Notes
- A provider-reported failure never produces `canceled`. That status is staff's void and is closed for good.
- The re-read sweep only asks about records that already hold a provider refund id. It never resends a refund.
- A settled refund is not settled again. A `succeeded` report only settles open records.

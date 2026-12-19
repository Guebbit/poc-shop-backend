---
source: src/modules/payments/services/index.ts
source_sha256: d2d8c4709bf6338f408b8d4a0e77840438dee51d1f36353aa7c5576df0275690
context_sha256: f9b18b4e06435ff280457f5ddde9559fcb4dac479eba899db42ffeeb7762a577
generated_at: 2026-12-19T11:57:34.973983+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/index.ts

## Purpose
Barrel and public entry point of the payments service layer. It gathers the per-flow service files (intent, settlement, refunds, offline, transfer and others) into one `paymentService` object. It also re-exports a few errors, types and config values. The module doc says the design is "one file per flow, not one big file", with the provider behind a port.

## Key elements
- **`paymentService`**: the single service handle, named like `paymentRepository`. It groups these areas:
  - **Intent and settlement:** `createIntent`, `confirmPayment`, `syncPayment`, `receiveWebhook`, `applyWebhookSettlement`.
  - **Reads:** `getById`, `orderIdOf`, `getForOrder`, `listForOrder`, `getRefund`, `refundOf`, `withActions`, `presentWithActions`.
  - **Refunds:** `refundPayment`, `openReturnRefund`, `returnRefundState`, `sendOpenedRefund`, `settleRefundByHand`, `cancelRefund`, `refundableOnOrder`, `syncRefunds`, `settledRefundPayloads`, `refundLegalDue`.
  - **Disputes:** `disputeStanding`, `keptInOtherCurrencyOn`.
  - **Background jobs:** `retryOpenRefunds`, `reconcileStalePayments`.
  - **Offline and transfer payments:** `recordOfflinePayment`, `openTransferPayment`.
  - **Listing and stats:** `listPayments`, `listRefunds`, `listAttention`, `attentionCounts`, `methodMix`, `listPaymentMethods`.
  - **Retention and user data:** `detachUserId`, `findOwnPayments`, `findOwnPaymentsForExport`, `reapAbandonedPayments`.
  - **Mail:** `mailPaymentReceived`, `mailRefundIssued`, `mailRefundUndeliverable`.
  - **Scope helpers:** `callerScope`, `payerScope`, `buyerOrderScope`, `readsAllPayments`.
- **Re-exports:** `RefundLeftOpenError` and `WebhookProviderUnknownError` (from `./errors`), the types `OfflinePaymentInput`, `OpenedReturnRefund`, `MixRow` and `PaymentMethodInfo`, and `paymentAttentionMinutes` from `../config`.

## Relationships
- **Config:** `../config` (`src/modules/payments/config.ts`) supplies `listPaymentMethods`, `PaymentMethodInfo` and `paymentAttentionMinutes`, which are re-exported through this file.
- **Controllers:** the `get-payment`, `get-payments`, `get-order-payments`, `get-refund`, `get-payment-attention` and `get-payment-attention-counts` controllers sit next to this module. They presumably call `paymentService` for reads and listings.
- **Other modules:** `src/modules/cart/services/checkout.ts` and `src/modules/invoicing/services/issue-credit-note.ts` are neighbors that likely call `paymentService` for payment and refund data. Their integration tests (checkout interleavings, product-removal-protects-orders, credit-note tests) and the account shop contract test sit in the same dependency neighborhood.
- **Test doubles:** `scenarios/support/doubles/payments/levers.ts` is the payments test double, which stands in for the provider port.

## Notes
- Some functions are deliberately **not** published: `settlePayment`, `applyWebhookDelivery` and `performRefund`. They are the choreography beneath the guarded entry points, so calling them directly would skip the scope, own-money and order-gate checks.
- `refundForOrder` and `cancelOpenIntentForOrder` are also left off the object. They serve the `order.canceled` listener only.
- Guarantees stated in the module doc:
  - Only a `pending` order's owner can start paying.
  - The gate is the order's move to `paid`, not the charge. A slipped-away order is refunded immediately, so money moves only if the order says `paid`.
  - Refunds are at-most-once through `addRefund`'s conditional write on `amountRefunded`. This covers the `order.canceled` listener, `refundPayment` and `openReturnRefund`.
  - The provider's webhook is the authority. The browser's confirmation is only a hint.
- The module doc points to a `@see` anchor, `#the-story`, in a payments doc file under `docs/modules/`.

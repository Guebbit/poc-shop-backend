---
source: src/modules/payments/config.ts
source_sha256: 7c403ab5f76a1e94c74c682bf3050ad856f7b7302621ed8a25ff2496d5a072df
context_sha256: 8829bbf88ebcf67ce19eb7f689155cfd23780c73f7476f3e04e574c28a90e1fc
generated_at: 2026-12-15T06:24:45.884479+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/config.ts

## Purpose
Single place where the payments module reads deployment-tunable settings. It declares the `payments` config via `defineConfig`, validates it at boot, and exposes per-call getters. Reading per call lets tests vary values and keeps other readers from duplicating fallbacks. It follows the same arrangement as `@modules/inventory`'s `config.ts`. It also owns the bank-transfer method details (beneficiary, IBAN, BIC, hold window) and the list of payment methods offered.

## Key elements
- **`paymentsConfig`**: the `defineConfig` instance named `payments`. Its shape covers:
  - `NODE_BANK_TRANSFER_BENEFICIARY`, `NODE_BANK_TRANSFER_IBAN` and `NODE_BANK_TRANSFER_BIC` (all `text()`), and `NODE_BANK_TRANSFER_HOLD_HOURS` (int, default 168, min 1).
  - `NODE_PAYMENT_PROVIDER` (lower-cased text, no default).
  - `NODE_PAYMENT_WEBHOOK_SECRET` (`secret`, `minLength: 0`, production-only, with a `.env-example` placeholder).
  - `NODE_PAYMENT_REFUND_RETRY_MINUTES` (default 1), `NODE_PAYMENT_RECONCILE_MINUTES` (default 15), `NODE_PAYMENT_ATTENTION_MINUTES` (default 60, min 1), and `NODE_PAYMENT_ABANDONED_RETENTION_DAYS` (default 30, min 1).
  - Its `check` fails boot if any webhook secret ring entry is under 16 characters, and also runs `validateBankTransferConfig`.
- **Bank-transfer getters**: `bankTransferBeneficiary`, `bankTransferIban` (raw, as configured), `bankTransferIbanFriendly` (spaces stripped, grouped in 4-character blocks), `bankTransferBic`, `bankTransferHoldHours`.
- **`bankTransferEnabled()`**: true only when both beneficiary and IBAN are set.
- **`validateBankTransferConfig()`**: uses `ibantools` and returns the names of the offending variables. It flags an IBAN set without a beneficiary, an IBAN that fails `isValidIBAN` after `electronicFormatIBAN`, and a BIC that fails `isValidBIC`.
- **`PaymentMethodInfo`** and **`listPaymentMethods()`**: `card` is listed when `NODE_PAYMENT_PROVIDER` is set. `bank_transfer` is listed, with `holdHours`, when transfer is enabled. With neither, the list is empty.
- **Sweep and threshold getters**:
  - `paymentEffectRetryMinutes`: grace window before `effects.ts#retryOpenRefunds` finishes an open refund.
  - `paymentReconcileMinutes`: grace window before `effects.ts#reconcileStalePayments` asks the provider about an unsettled payment.
  - `paymentAttentionMinutes`: how long a refund may stay open before the payments page lists it under "needs attention".
  - `abandonedPaymentRetentionDays`: retention before `reapAbandonedPayments` deletes an abandoned attempt.
- **`paymentWebhookSecrets()`**: the webhook secret ring (comma-separated, trimmed; empty array when unset). The first entry signs and any entry verifies.
- **`TRANSFER_PAYMENT_RETENTION_DAYS`**: constant of 365 days. It keeps unpaid or canceled bank-transfer payments so a late transfer can still be matched by reference.

## Relationships
- **`src/infrastructure/config/define.ts` and `fields.ts`**: supply `defineConfig` and the `int`, `secret` and `text` field builders used to declare the shape.
- **`@types`**: supplies `PaymentMethodId`.
- **Consumers in the dependency graph**: the neighbors under `services/` (`effects`, `refunds`, `refund-settlement`, `retention`, `transfer`, `notify`, `list`, `index`), `src/modules/payments/providers/webhook-signature.ts`, `src/modules/payments/controllers/get-payment-methods.ts`, `presenter.ts`, `module.ts` and `src/modules/cart/services/checkout.ts`. Which getter each one uses is not visible in this file. The docblocks say that:
  - `GET /payments/methods` and checkout both defer to `bankTransferEnabled`/`listPaymentMethods`.
  - The sweeps in `effects.ts` use the retry and reconcile windows.
  - The transfer hold window governs the reservation sweep that releases stock.

## Notes
- `NODE_PAYMENT_PROVIDER` has no default, so unset means card payments are off. The webhook secret is therefore not required.
- The provider's own probe lives in `./providers`, not here, because the resolver imports this file.
- Empty webhook secret entries (such as a trailing comma) are kept so they fail the 16-character check instead of silently shrinking the ring.
- Rotating the webhook secret means putting the new secret first and the old one after it, then removing the old one once the provider signs with the new.
- The IBAN is validated after `electronicFormatIBAN` but is returned unnormalised by `bankTransferIban`.
- The BIC is optional even when transfer is enabled. `isValidBIC` checks only the ISO 9362 shape, with no registry lookup.
- `abandonedPaymentRetentionDays` applies to other abandoned attempts. Unpaid or canceled bank-transfer payments use `TRANSFER_PAYMENT_RETENTION_DAYS` instead.

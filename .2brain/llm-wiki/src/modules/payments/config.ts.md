---
source: src/modules/payments/config.ts
source_sha256: 7c403ab5f76a1e94c74c682bf3050ad856f7b7302621ed8a25ff2496d5a072df
context_sha256: 0551283aa2ce24c4b260eabd75f893b41997a0f90dca4ae3428ce7050b482ae9
generated_at: 2026-12-19T11:52:17.336767+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/config.ts

## Purpose
Single place where a deployment's payment settings are declared, validated at boot, and read. It covers the bank-transfer method (beneficiary, IBAN, BIC, hold window), the card provider and webhook signing secrets, the payment-effect sweep windows, and retention periods. Getters read config on every call, so tests can vary values and no other reader needs its own copy of a fallback. It follows the same pattern as `@modules/inventory`'s `config.ts`.

## Key elements
- `paymentsConfig` is the `defineConfig` instance named `payments`. It declares these variables:
  - `NODE_BANK_TRANSFER_BENEFICIARY`, `NODE_BANK_TRANSFER_IBAN` and `NODE_BANK_TRANSFER_BIC`.
  - `NODE_BANK_TRANSFER_HOLD_HOURS`, default 168, min 1.
  - `NODE_PAYMENT_PROVIDER`, lowercased, with no default.
  - `NODE_PAYMENT_WEBHOOK_SECRET`, a production-only secret with a placeholder.
  - `NODE_PAYMENT_REFUND_RETRY_MINUTES`, default 1.
  - `NODE_PAYMENT_RECONCILE_MINUTES`, default 15.
  - `NODE_PAYMENT_ATTENTION_MINUTES`, default 60.
  - `NODE_PAYMENT_ABANDONED_RETENTION_DAYS`, default 30.
- Its `check` hook fails boot if any webhook secret entry is shorter than 16 characters. It also runs `validateBankTransferConfig`.
- `validateBankTransferConfig()` returns the names of invalid variables. An IBAN without a beneficiary is flagged. The IBAN is checked with `isValidIBAN` after `electronicFormatIBAN`. The BIC is checked with `isValidBIC` when set.
- Bank-transfer getters:
  - `bankTransferBeneficiary`, `bankTransferIban`, `bankTransferBic`, `bankTransferHoldHours`.
  - `bankTransferIbanFriendly` returns the IBAN in 4-character groups.
  - `bankTransferEnabled` is true only when both beneficiary and IBAN are set.
- `listPaymentMethods()` returns `PaymentMethodInfo[]`. `card` is included when `NODE_PAYMENT_PROVIDER` is set. `bank_transfer` is included, with `holdHours`, when it is enabled.
- Sweep and retention getters:
  - `paymentEffectRetryMinutes`, `paymentReconcileMinutes`, `paymentAttentionMinutes`.
  - `abandonedPaymentRetentionDays`.
  - `TRANSFER_PAYMENT_RETENTION_DAYS`, a constant of 365.
- `paymentWebhookSecrets()` returns the secret ring, newest first. It returns `[]` when unset.

## Relationships
- `src/infrastructure/config/define.ts` supplies `defineConfig`, and `src/infrastructure/config/fields.ts` supplies `int`, `secret` and `text`.
- The `ibantools` package supplies the IBAN and BIC validation.
- `@types` supplies `PaymentMethodId`.
- Per the docblocks, `GET /payments/methods` and checkout both rely on `bankTransferEnabled` and `listPaymentMethods`, so they cannot disagree. The controller `src/modules/payments/controllers/get-payment-methods.ts` and `src/modules/cart/services/checkout.ts` are the matching neighbors.
- The docblocks name `src/modules/payments/services/effects.ts` as the user of the refund-retry window (`retryOpenRefunds`) and the reconcile window (`reconcileStalePayments`).
- The payments page's "needs attention" threshold is `paymentAttentionMinutes`.
- `reapAbandonedPayments` uses `abandonedPaymentRetentionDays`. `TRANSFER_PAYMENT_RETENTION_DAYS` is the exception for bank-transfer payments.
- The webhook secrets are read by the named provider when it verifies a delivery. `src/modules/payments/providers/webhook-signature.ts` is a neighbor.
- `NODE_PAYMENT_PROVIDER` is probed in `./providers`, not here, because the resolver imports this file.

## Notes
- With no provider and no complete bank-transfer config, `listPaymentMethods()` is empty and checkout is off.
- `NODE_PAYMENT_WEBHOOK_SECRET` is not required, since with no provider there is nothing to sign. When set, each comma-separated entry needs at least 16 characters. Empty entries such as a trailing comma are kept so they fail that check.
- To rotate a secret, put the new one first and the old one after it. The first entry signs, and any entry verifies.
- `bankTransferIban()` returns the raw configured value. Normalizing happens only inside the boot check.
- The BIC is optional even when transfer is offered. `isValidBIC` checks the ISO 9362 shape only, with no registry lookup.

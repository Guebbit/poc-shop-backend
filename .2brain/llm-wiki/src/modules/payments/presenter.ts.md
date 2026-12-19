---
source: src/modules/payments/presenter.ts
generated_at: 2026-12-19T11:55:02.132510+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/presenter.ts

## Purpose
Single place where a stored payment document becomes the `Payment` wire contract. Every write endpoint (confirm, offline, refund, sync, intent) answers with this output alone. A `withActions` function in a `services/view.ts` builds on it for reads that also need `actions`. It serves two audiences: the payer (default) and staff, who additionally see provider ids and a failed refund's `failureReason`.

## Key elements
- **`presentPayment(document, staff = false)`** is the only export. It calls `document.toJSON()` (cast to the wire type), removes `disputes`, then adds:
  - `displayStatus`, from `displayStatusOf`.
  - `nextAction`, when `nextActionOf` returns one.
  - `owedAnotherWay: true` on each refund for which `owesBuyerAnotherWay` holds.
  - For staff, it merges in the staff fields and the `disputes` (only when non-empty).
- **`nextActionOf(document)`** returns bank-transfer instructions (`type`, `beneficiary`, `iban`, optional `bic`, `reference`, `payBy` as ISO string). It returns one only when the method is `bank_transfer`, the status is `requires_action`, and the transfer reference, `payBy`, beneficiary and IBAN are all present. Otherwise it returns `undefined`.
- **`staffFieldsOf(raw)`** extracts the staff-only slice: `providerRef`, the reconciliation trio, and per-refund `providerRefundRef`, `failureReason` and `paidOutside`.
- **`withStaffFields(wire, staff)`** overlays those fields onto the wire payment, merging refunds by index.

## Relationships
- `./config`: `bankTransferBeneficiary`, `bankTransferIbanFriendly` and `bankTransferBic` supply the transfer instructions.
- `./domain` (`index.ts`): `displayStatusOf` and `owesBuyerAnotherWay` derive the status and the owed-another-way flag. The domain files `display-status.ts` and `lifecycle.ts` sit behind this barrel.
- `./model`: provides the `PaymentDocument` and `RefundRecord` types.
- `@domain-primitives/money`: `padDecimal` formats `reconciledAmount` for the payment's currency.
- `@types` (`src/types/index.ts`): provides the `Payment`, `PaymentNextAction` and `Refund` contract types.
- The integration tests (`canceled`, `refunds`, `transfer`) are neighbors in the graph. The file doesn't show how they use it.

## Notes
- Beneficiary, IBAN and BIC are read live from config, not stored on the payment. A config change therefore shows on every open transfer. If the deployment no longer offers transfers, no `nextAction` is returned.
- `reconciledAt`, `reconciledBy` and `reconciledAmount` are set together by `markReconciled`, so one truthiness check covers all three.
- `paidOutside` is copied field by field (`method`, plus `reference` if present). Spreading the stored subdocument would carry its internals.
- `disputes` are the shop's own file, so payers never see them. They are stripped from the serialized output and re-added only for staff.
- `withStaffFields` pairs refunds by array index, so it assumes the wire and stored refund arrays stay aligned.
- The `toJSON()` cast is the file's single type narrowing. The model's serializer handles the `_id` → `id` and date-to-ISO-string conversion.

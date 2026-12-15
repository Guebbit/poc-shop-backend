---
source: src/modules/payments/presenter.ts
generated_at: 2026-12-14T13:40:30.974745+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/presenter.ts

## Purpose
Turns a stored payment document into the `Payment` wire contract. It is the single place this conversion happens. A `withActions` helper in `services/view.ts` builds on it for reads that also need `actions`. Every write endpoint (confirm, offline, refund, sync, intent) answers with its output alone, since `actions` is optional on the wire. It serves two audiences: the payer (default) and staff, who also get the provider's own ids and a failed refund's `failureReason`.

## Key elements
- **`presentPayment(document, staff = false)`** is the only export. It does the following:
  - Calls `document.toJSON()`, cast to `Omit<Payment, 'displayStatus' | 'nextAction'>`.
  - Removes `disputes` from the serialized payment.
  - Adds `displayStatus` from `displayStatusOf`.
  - Adds `nextAction` when there is one.
  - Marks each refund `owedAnotherWay: true` when `owesBuyerAnotherWay` says so for the matching stored refund.
  - For staff, merges in the staff-only fields and includes `disputes` only when non-empty.
- **`nextActionOf(document)`** (internal) returns a `bank_transfer` next action. This happens only when all of these hold:
  - the method is `bank_transfer`;
  - the status is `requires_action`;
  - `transferReference` and `payBy` are set;
  - the beneficiary and IBAN are configured.

  The result carries the beneficiary, IBAN, optional BIC, the reference and `payBy` as an ISO string. Otherwise it returns `undefined`.
- **`staffFieldsOf(raw)`** (internal) extracts `providerRef` and, per refund, `providerRefundRef`, `failureReason` and `paidOutside` (`method`, plus `reference` if present).
- **`withStaffFields(wire, staff)`** (internal) overlays those fields onto the payer wire. It merges refunds by index.

## Relationships
- **`./config`** (`config.ts`): `bankTransferBeneficiary`, `bankTransferIbanFriendly` and `bankTransferBic` are read live for the next action.
- **`./domain`**: supplies `displayStatusOf` and `owesBuyerAnotherWay`. The neighbor files `domain/display-status.ts` and `domain/lifecycle.ts` belong to that domain module.
- **`./model`** (`model.ts`): supplies the `PaymentDocument` and `RefundRecord` types.
- **`@types`** (`src/types/index.ts`): supplies the `Payment`, `PaymentNextAction` and `Refund` contract types.
- **Integration tests** (`canceled`, `refunds`, `transfer`): sit in the neighbor list. The file itself says the contract tests check the serialized output.

## Notes
- Bank transfer details are not stored on the payment. Beneficiary, IBAN and BIC come from deployment config at read time, so a config change shows on every open transfer. If the deployment no longer offers transfers, no `nextAction` is produced.
- The payer's refund view only gets `owedAnotherWay: true`, with no reason. Staff additionally get `failureReason`, `providerRefundRef` and the full `paidOutside` (including `reference`).
- `paidOutside` is copied field by field because the stored value is a subdocument and spreading it would carry its internals.
- `disputes` is always stripped from the payer view and added back only for staff, and only when non-empty.
- Staff refund fields are merged by array index, so the serialized and stored refunds must stay in the same order.

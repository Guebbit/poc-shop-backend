---
source: src/modules/payments/presenter.ts
generated_at: 2026-12-15T06:25:41.138108+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/presenter.ts

## Purpose
Single place where a stored payment document becomes the `Payment` wire contract. It serves two audiences: the payer's view (default) and a staff view that adds the provider's own ids and failed-refund `failureReason`, which the serializer always strips. Every write endpoint (confirm, offline, refund, sync, intent) answers with this output alone. A `withActions` helper in the payments `services/view.ts` builds on it for reads that also need `actions`.

## Key elements
- **`presentPayment(document, staff = false)`** (exported): Calls `document.toJSON()` (cast to the wire type) and then:
  - marks refunds that `owesBuyerAnotherWay` with `owedAnotherWay: true`;
  - adds `displayStatus` from `displayStatusOf`;
  - adds `nextAction` when there is one;
  - for staff, adds `disputes` (only if non-empty) and the staff-only fields.
- **`nextActionOf(document)`** (internal): Returns bank-transfer instructions (`type: 'bank_transfer'`, beneficiary, IBAN, optional BIC, reference, ISO `payBy`). It returns them only when the method is `bank_transfer`, the status is `requires_action`, and the payment has `transferReference` and `payBy`. The deployment config must also supply a beneficiary and IBAN. Otherwise it returns `undefined`.
- **`staffFieldsOf(raw)`** (internal): Reads `providerRef` and, per refund, `providerRefundRef`, `failureReason` and `paidOutside` (`method` plus optional `reference`) off the stored row. `paidOutside` is copied field by field, not spread.
- **`withStaffFields(wire, staff)`** (internal): Merges `providerRef` into the wire payment and merges each staff refund entry into the wire refund at the same index.

## Relationships
- **`src/modules/payments/config.ts`**: `bankTransferBeneficiary`, `bankTransferBic` and `bankTransferIbanFriendly` are read live when building `nextAction`.
- **`src/modules/payments/domain/index.ts`**: Supplies `displayStatusOf` and `owesBuyerAnotherWay`. `src/modules/payments/domain/display-status.ts` and `src/modules/payments/domain/lifecycle.ts` are neighbors in the same domain area.
- **`src/modules/payments/model.ts`**: Supplies the `PaymentDocument` and `RefundRecord` types.
- **`src/types/index.ts`** (imported as `@types`): Supplies the `Payment`, `PaymentNextAction` and `Refund` contract types.
- **`src/modules/payments/services/view.ts`**: Its `withActions` builds on this output to add `actions`.
- The integration tests (`src/modules/payments/tests/integration/canceled.test.ts`, `refunds.test.ts`, `transfer.test.ts`) are neighbors in the graph. This file's content does not show how they use it.

## Notes
- Refund staff data is matched to wire refunds **by array index**, so the serialized and stored `refunds` arrays must stay in the same order. `presentPayment` also indexes `document.refunds` by position.
- Bank-transfer beneficiary, IBAN and BIC are not stored on the payment. A config change shows on every open transfer. If the deployment stops offering transfers, no `nextAction` is produced.
- `disputes` are removed from the serialized payload for payers and re-added only for staff.
- The `toJSON()` result is cast rather than checked by the compiler. The source comment says the contract tests cover the rest.

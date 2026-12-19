---
source: src/modules/shop-tasks/domain/openings.ts
source_sha256: b9bc36b293e296a029b8eb6fb10866f3ca79b97d9bd949076322c33d6dcf491a
context_sha256: b157da8a41efdce1d14a3c655c34878324373274cdcb7f62d52c47d5b9b5198d
generated_at: 2026-12-19T12:08:57.680383+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/domain/openings.ts

## Purpose
Pure data module that maps shop situations (payment, stock, refund, return and tax events) to the first facts of a staff task. Each builder takes event facts and returns a `ShopOpening`: the task kind, the record it links to, the permission set that works it, the inbox subject and message, and the due date. The dedup key and the write belong to `tasks`, not this file. Texts are English and carry ids only, never names or addresses, because they sit in the inbox of every holder of the set.

## Key elements
- `ShopOpening` (interface): the task's first facts. Fields are `kind`, `routeSet`, `link`, optional `subjectId`, `subject`, `message`, `dueAt` and optional `noDueSoon`. It is `tasks`' `SystemOpening` without `work`, redeclared structurally because a domain file may not import a sibling module.
- `FTC_JURISDICTIONS` (const): `['US', 'PR', 'GU', 'VI', 'AS', 'MP']`, the places where 16 CFR 435 binds a seller.
- `AmountMismatchFacts` (interface): a structural copy of the `payment.amount_mismatch` event payload.
- `LegalDeadline` (interface): `{ rule: RefundDueRule; day: string }`, with the day as `YYYY-MM-DD` in the shop's zone.
- Opening builders, each returning a `ShopOpening`:
  - `refundOwedOpening(refund, dueAt)`: a hand-recorded payment refund (`manual_refund_owed`, routed to `PaymentRefunding`).
  - `amountMismatchOpening(payment, dueAt)`: a provider success that differs from the frozen payment (`amount_mismatch`, routed to `AuditDisplay`, so administrators only). The message lists the fields that differed and the endpoints to follow up. It changes wording when the provider reported no amount.
  - `refundUnrecordedOpening(refund, dueAt)`: a refund made in the provider's dashboard that the import could not record (`refund_unrecorded`, routed to `PaymentRefunding`). The text depends on whether the reason is `lost_race` or `other_currency`.
  - `returnRefundShortOpening(short, dueAt)`: a return refund smaller than owed (`return_refund_short`, routed to `ReturnReceiving`). The text depends on whether the cause is `no_payment` or `used_up`.
  - `paidWithoutHoldOpening(orderId, now)`: a paid order with no stock set aside (`paid_without_hold`, routed to `InventoryManagement`).
  - `taxRateMissingOpening(taxClass, now)`: a tax class with no VAT rate in force (`tax_rate_missing`, routed to `TaxRuleManagement`).
- Private window constants: `REVIEW_WINDOW_MS` (72h), `ORPHAN_WINDOW_MS` (4h), `TAX_RATE_WINDOW_MS` (4h), `AWAITING_BANK_MS` (75 days) and `FTC_GRACE_MS` (30 days).
- `reported()` (private): renders a missing provider figure as `'not reported'`.
- `legalDeadlineNote()` (private): builds the sentence that puts the refund rule beside its date. Its body is cut off in the source I was given.

## Relationships
- `@domain-primitives/time` (`src/domain-primitives/time.ts`): supplies `DAY_MS` and `HOUR_MS` for the window constants.
- `@types` (`src/types/index.ts`): supplies the `TaskKind`, `TaskLinkType`, `RefundDueRule` and `RefundFailureReason` enums.
- `@api/permission-vocabulary`: supplies the `PermissionSetName` type used for `routeSet`.
- `src/modules/shop-tasks/services/tasks.ts`: the service hands in the real event payloads, adds the staff screen (`work`) and passes the result to `tasks`. The compiler checks that `ShopOpening` matches `SystemOpening` there.
- `src/modules/shop-tasks/domain/index.ts`: the domain barrel for the module.
- `src/modules/shop-tasks/tests/unit/openings.test.ts`: the unit tests for these builders.

## Notes
- Builders that take `dueAt` leave the deadline to the caller. `paidWithoutHoldOpening` and `taxRateMissingOpening` compute it from `now` plus a fixed window.
- `ShopOpening` and `AmountMismatchFacts` are structural copies, because domain files may not import sibling modules or the kernel's event map. Keep them in step with their sources.
- Messages avoid names and addresses on purpose.

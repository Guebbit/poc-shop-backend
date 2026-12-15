---
source: src/modules/shop-tasks/domain/openings.ts
source_sha256: 473d0c7691593dce28f9305d9075e497221dec6ea224947e46896fe04dc2e58d
context_sha256: b157da8a41efdce1d14a3c655c34878324373274cdcb7f62d52c47d5b9b5198d
generated_at: 2026-12-14T14:08:50.355811+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/domain/openings.ts

## Purpose
Pure data builders that turn a shop situation (payment, stock, refund or return event) into a task's first facts, a `ShopOpening`: the task kind, the record it concerns, the permission set that works it, the inbox subject and message, and the due date. Deduplication and persistence are left to the `tasks` service. Texts are English and carry ids only, never names or addresses, because they land in the inbox of every holder of the set.

## Key elements
- **`ShopOpening`**: interface for the first facts of a task (`kind`, `routeSet`, `link`, optional `subjectId`, `subject`, `message`, `dueAt`, optional `noDueSoon`). It is declared structurally and mirrors `tasks`' `SystemOpening` without `work`.
- **`FTC_JURISDICTIONS`**: exported const tuple of country codes where FTC 16 CFR 435 binds a seller (`US`, `PR`, `GU`, `VI`, `AS`, `MP`).
- **`refundOwedOpening(refund, dueAt)`**: a refund of a hand-recorded payment. Kind is `manual_refund_owed`, routed to `PaymentRefunding`, linked to the refund.
- **`AmountMismatchFacts`**: structural restatement of the `payment.amount_mismatch` event payload.
- **`amountMismatchOpening(payment, dueAt)`**: kind `amount_mismatch`, routed to `AuditDisplay` (administrators only) and linked to the payment. The message lists the fields that disagreed, the expected and received figures (a missing figure reads "not reported"), and next-step endpoints. The wording changes when the provider reported no amount.
- **`refundUnrecordedOpening(refund, dueAt)`**: a refund made in the provider's dashboard that the import could not record. Kind is `refund_unrecorded`, routed to `PaymentRefunding`. The advice depends on `reason` (`lost_race` or `other_currency`).
- **`returnRefundShortOpening(short, dueAt)`**: kind `return_refund_short`, routed to `ReturnReceiving`, linked to the return. It is used when the payment could not cover the amount a return owes. The wording depends on `cause` (`no_payment` or `used_up`).
- **`paidWithoutHoldOpening(orderId, now)`**: kind `paid_without_hold`, routed to `InventoryManagement`, linked to the order. It computes `dueAt` as `now` plus the 4-hour `ORPHAN_WINDOW_MS`.
- **`LegalDeadline`**: `{ rule: RefundDueRule; day: string }`, the legal refund deadline (`YYYY-MM-DD` in the shop's zone).
- Private helpers: `legalDeadlineNote` (withdrawal date, or "refund now" for a faulty item) and `disputeAdvice` (extra text when a refund failed with `RefundFailureReason.disputed`). The visible part of the file only declares these.
- Private constants: `REVIEW_WINDOW_MS` (72h), `ORPHAN_WINDOW_MS` (4h), `AWAITING_BANK_MS` (75 days), `FTC_GRACE_MS` (30 days). Only `ORPHAN_WINDOW_MS` is used in the visible part.

## Relationships
- Imports `DAY_MS` and `HOUR_MS` from `src/domain-primitives/time.ts` for the window constants.
- Imports `RefundDueRule`, `RefundFailureReason`, `TaskKind` and `TaskLinkType` from `@types` (`src/types/index.ts`), and the `PermissionSetName` type from `@api/permission-vocabulary`.
- Consumed by `src/modules/shop-tasks/services/tasks.ts`. The service adds the staff screen (`work`) and passes the result to `tasks`, where the compiler checks it against `SystemOpening`. It also passes the real event payload to `amountMismatchOpening`.
- Likely re-exported through `src/modules/shop-tasks/domain/index.ts` and covered by `src/modules/shop-tasks/tests/unit/openings.test.ts`.

## Notes
- Types are restated structurally instead of imported, because a domain file may not import a sibling module or the kernel's event map. The compiler checks the match at the service boundary.
- Dates are passed in (`dueAt`, `now`), which keeps the builders pure.
- Messages deliberately contain only ids, so they can sit in a shared inbox.
- `noDueSoon` is for tasks that wait on someone else, such as a bank, and suppresses the "due soon" reminder.

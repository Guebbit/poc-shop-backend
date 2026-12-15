---
source: src/modules/returns/services/digest.ts
source_sha256: 6f21ca166f2adc93a6b148d6ce18873da78aa9580ac5612b7b5c7aeebd8b3a55
context_sha256: fc0f77b671b0e858c312794e3198ce65b7537038efbf19ea7af244ba7e5c5447
generated_at: 2026-12-14T14:03:57.659734+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/digest.ts

## Purpose
Computes the returns-side figures for the daily staff digest: how many return requests are undecided, how many approved returns are overdue with no goods and no proof of sending, and how many approved returns have a proof of sending on file but whose goods are late. It returns counts only. The module doc points to `docs/modules/shop-tasks-todos.md#the-staff-digest`.

## Key elements
- `ReturnsDigest` – result shape: `undecided`, `returnsAwaitingGoods`, `returnsProofGoodsLate` (all numbers).
- `ReturnsDigestAllowances` – input thresholds in days: `decisionDays`, `sendBackOverdueDays`, `transitDays`.
- `returnsDigest(now, allowances)` – runs three `returnRepository.count` queries in parallel with `Promise.all` and resolves to a `ReturnsDigest`.
  - **undecided**: `status = requested` and `createdAt` at least `decisionDays` before `now`.
  - **returnsAwaitingGoods**: `status = approved`, `kind = return`, no `proofOfSendingAt`, and either:
    - reason `withdrawal` with `requestedAt` at least `sendBackOverdueDays` before `now`, or
    - reason `defective` or `wrong_item` with `decidedAt` at least `sendBackOverdueDays` before `now`.
  - **returnsProofGoodsLate**: `status = approved`, `kind = return`, `proofOfSendingAt` at least `transitDays` before `now`, and reason `withdrawal`, `defective` or `wrong_item`.

## Relationships
- `@domain-primitives/time` (`src/domain-primitives/time.ts`): supplies `DAY_MS`, used to turn day allowances into cutoff dates.
- `../repository` (`src/modules/returns/repository.ts`): supplies `returnRepository`, whose `count` method runs all three queries (Mongo-style filters such as `$lte`, `$exists`, `$or`, `$in`).
- `@types` (`src/types/index.ts`): supplies the `ReturnKind`, `ReturnReason` and `ReturnStatus` enums used in the filters.
- `src/modules/returns/services/index.ts`: a sibling in the services graph. This file does not import it, and its use of this module is not visible here.

## Notes
- The overdue clock starts at different points by reason. For `withdrawal` it starts at `requestedAt`, the day the buyer stated the withdrawal. For `defective` and `wrong_item` it starts at `decidedAt`, the day staff approved. The proof-of-sending clock starts at `proofOfSendingAt`.
- Goodwill returns (reason `other`) have no deadline and are never counted in either approved-return figure.
- Cutoffs are inclusive (`$lte`).
- `now` is passed in rather than read from the clock, so results depend only on the arguments and the stored data.

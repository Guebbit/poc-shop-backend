---
source: src/modules/returns/tests/unit/refund-due.test.ts
source_sha256: 9c051e5b841d4e8ceb95094602eed6875b7d6508c6f2cc1068b7bda49997fef1
context_sha256: 3f7db2c4b12ad01e1a0454176c75a98e26a3cbcf5ee6d89e0d3d9a73c1f7c2d4
generated_at: 2026-12-14T14:08:31.944325+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/unit/refund-due.test.ts

## Purpose
Unit tests for the legal refund-deadline logic of a return. They cover the withdrawal rule (Directive 2011/83/EU Art. 13(1) and (3)) and the faulty-item rule (Directive 2019/771 Art. 16(3)(b)), with days counted on the shop's calendar (`Europe/Rome`).

## Key elements
- `ROME` – the time zone constant (`'Europe/Rome'`) used to compute the withdrawal deadline.
- `END_OF_DAY_15_WINTER` – the expected deadline for a withdrawal told on 2026-03-01. It is `2026-03-15T22:59:59.999Z`, the end of Rome day 15 in winter (UTC+1).
- `describe('refundDueByOf')` – checks the `{ dueBy, dueRule }` result, or that the result is `toBeUndefined`:
  - **Withdrawal, goods received before the date:** `dueBy` is the end of day 15, with rule `'withdrawal'`.
  - **Withdrawal, goods received after the date:** `dueBy` is the received moment.
  - **Withdrawal, proof of sending only:** `dueBy` stays the end of day 15.
  - **Withdrawal, both proof and goods:** the earlier of the two is counted against the date.
  - **Withdrawal, nothing back yet:** `dueBy` is the withdrawal date alone.
  - **`defective`, goods received:** due on receipt, with rule `'faulty'`.
  - **`wrong_item`, proof before goods:** due at the proof date, with rule `'faulty'`.
  - **`defective`, nothing back:** no date (`toBeUndefined`).
  - **`other` (goodwill):** no date (`toBeUndefined`), whatever came back.
- `describe('proofOpensRefund')` – table test: only the `withdrawal` reason returns `true`. `defective`, `wrong_item` and `other` return `false`.
- `describe('proofOpenedRefund')` – checks whether a proof of sending has actually opened the refund:
  - **Withdrawal with a proof:** true.
  - **Withdrawal without a proof:** false.
  - **`defective` with a proof only:** false, because the proof only records.
  - **`defective` or `wrong_item` with proof and `refundOnProof: true`:** true.
  - **`refundOnProof` without a proof:** false.

## Relationships
- `src/modules/returns/domain/index.ts` – the barrel the test imports from (`../../domain`). It exposes `refundDueByOf`, `proofOpensRefund` and `proofOpenedRefund`.
- `src/modules/returns/domain/refund-due.ts` – the code under test, reached through that barrel.
- `src/modules/orders/index.ts` – supplies `withdrawalRefundDueBy(told, ROME)`, which builds the `withdrawalDueBy` input for the withdrawal cases. It is imported through the `@modules/orders` alias.
- `src/modules/orders/domain/withdrawal.ts` – presumably where `withdrawalRefundDueBy` is defined, behind the orders barrel. The test does not import it directly.

## Notes
- The expected deadline is hard-coded for a winter date (UTC+1). The tests do not cover DST transitions.
- The `END_OF_DAY_15_WINTER` doc comment mentions "the 14th", while the constant is the end of day 15, March 15. The tests use day 15.

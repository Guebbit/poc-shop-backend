---
source: src/modules/returns/domain/refund-due.ts
source_sha256: 1604ed34dfd245165895b7028bc321827ba5f5b531d216da83588712f207a864
context_sha256: 2a57f7238aa60f98d6346d5927cb04f7a5744a52087679eae5aca5af8363d4a4
generated_at: 2026-12-14T14:00:45.859445+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/domain/refund-due.ts

## Purpose
Pure domain logic that determines when the refund of a return is legally due and under which rule. It implements the EU withdrawal rule (Directive 2011/83/EU Art. 13) and the defective or wrong item rule (Directive 2019/771 Art. 16(3)(b)). The shop may wait for the goods or the buyer's proof of sending, whichever comes first. Waiting never moves the last date: if the goods or proof arrive later than the deadline, the refund is due the moment they arrive.

## Key elements
- `RefundDueInput` – input shape: `reason`, optional `withdrawalDueBy` (14-day end, computed by the caller), `receivedAt`, `proofOfSendingAt`.
- `ReturnRefundDue` – result shape: `dueBy` (Date) and `dueRule` (`RefundDueRule`, either `withdrawal` or `faulty`). `payments` stamps this on the record.
- `PROOF_OPENS_REFUND_FOR` – the list of reasons whose proof of sending opens the refund. It currently holds only `'withdrawal'`.
- `proofOpensRefund(reason)` – true if a proof of sending opens the refund for that reason (withdrawal only).
- `proofOpenedRefund(returned)` – true if a proof of sending is present and either the reason is one a proof opens, or staff set `refundOnProof`. In that case receiving the goods neither quotes nor opens a refund again. It accepts `proofOfSendingAt` as a `Date` or an ISO string, because only its presence is checked.
- `refundDueByOf(input)` – the main function. It returns a `ReturnRefundDue` or `undefined`:
  - **withdrawal:** `undefined` if there is no `withdrawalDueBy`. Otherwise `dueBy` is the later of `withdrawalDueBy` and the earliest of `receivedAt` and `proofOfSendingAt`. The rule is `withdrawal`.
  - **guarantee reasons** (per `isGuaranteeReason`, i.e. defective or wrong item): `dueBy` is the earliest of goods or proof, with rule `faulty`. It is `undefined` if neither exists yet.
  - **anything else (goodwill):** `undefined`, so there is no deadline.
- `earliestOf` – private helper that returns the earliest defined date.

## Relationships
- `src/modules/returns/domain/reasons.ts` – supplies `isGuaranteeReason`, which decides the `faulty` branch.
- `src/types/index.ts` (imported as `@types`) – supplies the `RefundDueRule` and `ReturnReason` types.
- `src/modules/returns/services/refund-due.ts` and the `cancel`, `proof`, `read` and `receive` services (`src/modules/returns/services/`) are neighbors in the dependency graph. The visible code does not show how each one uses this file. The file's own comments say `payments` stamps the `ReturnRefundDue` result, and that the caller supplies `withdrawalDueBy` from `orders`.
- `src/modules/returns/tests/unit/refund-due.test.ts` – unit tests for this file.
- `src/modules/returns/domain/index.ts` and `src/modules/returns/domain/accounting.ts` are also neighbors. This file does not show how they relate to it.

## Notes
- The file is pure and reaches no other module. That is why `withdrawalDueBy` is passed in rather than computed here.
- A buyer who sends nothing and shows no proof leaves the refund undefined, so the shop holds it with no time limit. This happens when a withdrawal has no arrival date, since `withdrawalDueBy` still applies, and when a faulty item has no goods or proof.
- For a withdrawal, `dueBy` can never be earlier than `withdrawalDueBy`. Late goods or proof push it later. Early arrival does not pull it forward.
- For faulty items, a proof of sending does not open the refund through `proofOpensRefund`. The comments say repair or replacement is decided when the goods are received. `refundDueByOf` still counts proof as an arrival for them, though.
- See `docs/modules/returns.md#the-refund-deadline`.

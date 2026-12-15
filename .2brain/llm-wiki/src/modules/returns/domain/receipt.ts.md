---
source: src/modules/returns/domain/receipt.ts
source_sha256: 0cbf1f02e483fe89d4c15a9a20e5b8fb17d0df2146d8ea9238f0abf33ff5ceb3
context_sha256: d55a75a32287c9b4dae8ad16b11d69fcc128a5e8d8ee209c1d71d4c586565a62
generated_at: 2026-12-14T14:00:25.723619+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/domain/receipt.ts

## Purpose
Holds the single rule for what a received return does to its money: whether any refund is owed, and whether the return closes now or waits. Both receipt paths use it (the normal one, and the one where the proof of sending already opened the refund), so the two cannot drift.

## Key elements
- `owesMoney(amount, currency)`: returns a boolean that is positive when the quoted refund, a decimal string, converts to more than `NO_MONEY` in minor units. Nothing is owed when a deduction ate it all or the lines were zero-priced. In that case no refund record opens and the return has nothing to wait for.
- `ReceiptRefund`: type `'none' | 'open' | 'settled'`. It says where the refund record stands: no record, a record whose money hasn't gone back yet, or money returned.
- `afterReceipt({ owed, refund })`: returns `'close'` or `'wait'`.
  - `settled` returns `close`.
  - `open` returns `wait`. The refund's listener closes the return.
  - `none` returns `wait` if money is owed, otherwise `close`.

## Relationships
- Imports `NO_MONEY` and `toMinorUnits` from `src/domain-primitives/money.ts` for the amount comparison.
- The doc comment describes it as the shared rule for the two receipt paths. `src/modules/returns/services/receive.ts` and `src/modules/returns/services/proof.ts` are its neighbors in the graph.
- `src/modules/returns/domain/index.ts` is a graph neighbor of this file.
- Covered by `src/modules/returns/tests/unit/receipt.test.ts`.

## Notes
- The `none` + owed case must `wait`. Closing it would mail the buyer "refunded" for money that never moved. This happens when there is no paid payment, or nothing left on it. Staff get a to-do and close the return by hand.
- `afterReceipt` expects `owed` to be the result of `owesMoney` on the quote.

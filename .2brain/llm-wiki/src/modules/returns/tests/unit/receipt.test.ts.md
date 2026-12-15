---
source: src/modules/returns/tests/unit/receipt.test.ts
source_sha256: 38a7769a39c621bee240a6e6ae47bdc7ad06f2f3aaa5954e9d2ca1e15f2586f8
context_sha256: 5034a45defc640cdb4ad548530fbda5944466f5828059caaec1fa9ee29b04195
generated_at: 2026-12-14T14:08:17.423695+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/unit/receipt.test.ts

## Purpose
Unit tests for the receipt rule shared by both receipt paths in the returns module. The rule decides what is owed and whether the return closes immediately or waits. The tests pin down that behavior, including edge cases around refunds and currency units.

## Key elements
- **`describe('afterReceipt')`**: a table-driven (`it.each`) test over `{ owed, refund }`, where `owed` is a boolean and `refund` is `'settled' | 'open' | 'none'`. It expects `'close'` or `'wait'`:
  - `settled` refund: `close`, whether or not money was owed.
  - `open` refund: `wait`, because the refund's listener closes the return.
  - `none` with money owed: `wait`. There is no paid payment and nothing left, so staff close it by hand.
  - `none` with nothing owed: `close`.
- **`describe('owesMoney')`**: checks that `owesMoney(quote, currency)` is true for any positive quote (`'0.01'` EUR, `'1'` JPY) and false for zero (`'0.00'`, `'0'` EUR). The JPY case covers a currency with no hundredth, where 1 is the smallest unit.

## Relationships
- Imports `afterReceipt` and `owesMoney` from `@modules/returns/domain`, the barrel at `src/modules/returns/domain/index.ts`.
- Those functions belong to the receipt domain logic in `src/modules/returns/domain/receipt.ts`, which is the code under test.

## Notes
- The tests are pure and call the domain functions directly. No mocks or fixtures are involved.
- Quotes are passed as decimal strings, not numbers.

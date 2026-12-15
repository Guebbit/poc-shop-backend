---
source: tests/unit/infrastructure/persistence/yearly-counter.test.ts
source_sha256: 99dff3f2178815f63584bc15654979e8ecb6c6f21ca718e190c488bf9328747a
context_sha256: 783e0d9b71f5ce76bc5425f30c483b83bbb1d7ce79fb47840b2395d130b751ba
generated_at: 2026-12-14T16:29:30.245202+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/yearly-counter.test.ts

## Purpose
Unit tests for `formatYearlySequence`, which produces the printed form of a yearly number (e.g. for order and invoice numbering). Only the formatting is tested here. The file's header comment says the atomic increment is proven against a real database by the order and invoice numbering suites.

## Key elements
- `describe('formatYearlySequence')` contains two cases:
  - Pads the sequence to six digits and joins it to the year with a dash: `formatYearlySequence(2026, 41)` returns `'2026-000041'`.
  - Does not truncate a sequence wider than the padding: `formatYearlySequence(2026, 1_234_567)` returns `'2026-1234567'`.

## Relationships
- Imports `formatYearlySequence` from `@infrastructure/persistence/yearly-counter` (`src/infrastructure/persistence/yearly-counter.ts`), the only unit under test.

## Notes
- The tests are pure and need no database. Counter increment behavior is covered elsewhere, in the order and invoice numbering suites.

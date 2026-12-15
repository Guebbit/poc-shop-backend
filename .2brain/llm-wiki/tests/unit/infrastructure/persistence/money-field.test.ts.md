---
source: tests/unit/infrastructure/persistence/money-field.test.ts
source_sha256: 0e9ccb6eb7ab8534eaff5ec40077385af02ea7d86c161d0e4d9a1975ddbaec25
context_sha256: 6c037b2720091ddafe5caf1724f3c174bd37d87c8efef63e06cdfe047f8d1224
generated_at: 2026-12-14T16:28:40.571027+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/money-field.test.ts

## Purpose
Unit tests for the pure (database-free) half of money storage: converting stored `Decimal128` values back into decimal text, including inside nested documents, and padding stored amounts to a currency's decimal places. The database-backed counterpart is a separate integration test of the same name.

## Key elements
- **`decimalToString` tests** — a `Decimal128` is returned as its text, with trailing zeros preserved (`'0.30'`). A number becomes its text (`4` → `'4'`), a string passes through, and `undefined`/`null` give `undefined`.
- **`stringifyDecimals` tests** — replaces every `Decimal128` in a nested document (objects and arrays) with text, mutating in place and returning the same object. A bare `Decimal128` returns as text. `ObjectId`, `Date`, numbers, `null` and strings are left untouched.
- **`padMoneyPaths` tests** — a table-driven (`it.each`) check that named paths (`'total'`, `'items.price'`, where the path walks into array elements) are rewritten to the currency's own decimal places:
  - EUR `19.9` → `19.90`
  - JPY `1000` and `1000.00` → `1000`
  - KWD `1.5` → `1.500`

  Fields not in the path list (e.g. `note`) are left as stored. A missing amount stays missing, with no key added.

## Relationships
Imports `decimalToString`, `padMoneyPaths` and `stringifyDecimals` from `@infrastructure/persistence/money-field` (`src/infrastructure/persistence/money-field.ts`), the module under test. It also uses mongoose's `Types` (`Decimal128`, `ObjectId`) to build inputs.

## Notes
- `padMoneyPaths(row, paths, currency)` mutates `row` and has no return value that the tests use.
- Per-currency precision (0 decimals for JPY, 3 for KWD, 2 for EUR) is the behaviour under test, not just fixed two-place padding.

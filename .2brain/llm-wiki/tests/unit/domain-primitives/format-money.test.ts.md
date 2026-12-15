---
source: tests/unit/domain-primitives/format-money.test.ts
source_sha256: ecf3a281ee239e0787e725f41d69f1936a2dcc17246f7937643705ecab47066e
context_sha256: e9576d90be1b25d5be9c6079d20170cb5eaf3ba5b7d5e60e3a595751a8a0e009
generated_at: 2026-12-14T16:10:30.822225+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/format-money.test.ts

## Purpose
Unit tests for `formatMoney`, which formats a monetary amount for a locale and currency. The file header states that the number of decimal places comes from a pinned ISO 4217 table, not from the runtime's CLDR data. The tests check that rule.

## Key elements
- `describe('formatMoney')` is the only suite. Each case calls `formatMoney(locale, amount, currencyCode)` and asserts the exact output string.
- Two-place currency: `formatMoney('en', 19.9, 'EUR')` gives `€19.90`.
- Zero-place currency: `formatMoney('en', 1500, 'JPY')` gives `¥1,500`.
- Three-place currency: `formatMoney('en', 1.5, 'KWD')` gives `KWD\u00A01.500`.
- Table versus CLDR: `formatMoney('en', 1000, 'IQD')` gives `IQD\u00A01,000.000`. IQD keeps its three places, and the test name says this is a case where CLDR disagrees with the pinned table.
- Locale formatting: `formatMoney('it', 12_345.5, 'EUR')` gives `12.345,50\u00A0€`. The symbol comes after the amount, with `.` as the thousands separator and `,` as the decimal separator.

## Relationships
- Imports `formatMoney` from `@domain-primitives/money`, which resolves to `src/domain-primitives/money.ts`. That function is the only code under test.

## Notes
- Expected strings use a non-breaking space (`\u00A0`) where the currency code or symbol is separated from the digits. A plain space would fail the assertion.
- Exact output depends on the runtime's locale data (for example the `€` placement for `it`). Only the decimal-place count is meant to come from the pinned table.

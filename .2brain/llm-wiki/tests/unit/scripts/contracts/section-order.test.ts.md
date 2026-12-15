---
source: tests/unit/scripts/contracts/section-order.test.ts
source_sha256: 088f53d5b17d09bf4bba326cc20bd995397585431c6c534aeec25504b3370957
context_sha256: d59765ef6a35e96603b4a12a3a8be322fa350a623fbfed1bcd21ef66773e48d3
generated_at: 2026-12-14T16:41:48.400118+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/section-order.test.ts

## Purpose
Unit tests for `orderSections` from `scripts/contracts/section-order`. They pin down how a preferred section ordering is reconciled with the sections that actually exist.

## Key elements
- `orderSections` test suite, using `preferred = ['products', 'cart', 'users']`. It has four cases:
  - **Preferred order kept:** existing sections come back in preferred order regardless of input order.
  - **Deleted modules dropped:** a preferred section missing from the existing list is omitted (`['users', 'cart']` gives `['cart', 'users']`).
  - **Unknown modules appended:** sections not in the preference go after the preferred ones, sorted alphabetically (`['zeta', 'users', 'alpha']` gives `['users', 'alpha', 'zeta']`).
  - **Empty input:** no existing sections gives `[]`.

## Relationships
- Imports and tests `orderSections` from `scripts/contracts/section-order.ts`. That is the only dependency.
- The call signature seen here is `orderSections(preferred, existing)`, and it returns a string array.

## Notes
- The tests use Jest-style globals (`describe`, `it`, `expect`) with no explicit imports.
- Duplicate entries and case sensitivity are not covered.

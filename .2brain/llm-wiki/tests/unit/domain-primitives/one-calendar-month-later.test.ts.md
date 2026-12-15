---
source: tests/unit/domain-primitives/one-calendar-month-later.test.ts
source_sha256: f9439fbf4e9079b82cc5bcea4374970be870b4127ed680fdd43db4fd895dd761
context_sha256: 4fac000b488aba9611c7b9b2cff0e1dc8f4795a9c8e9e6ab7f085d854bf2f43e
generated_at: 2026-12-14T16:11:07.484660+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/one-calendar-month-later.test.ts

## Purpose
Unit tests for `oneCalendarMonthLaterUtc`, which implements the EDPB method of counting a month (Guidelines 01/2022 v2 ¶160, Examples 32–33). The tests focus on clamping to the end of a short month and on year rollover.

## Key elements
- `describe('oneCalendarMonthLaterUtc')`: the single test suite.
- `it.each` table of `[name, from, expected]` cases. Each case builds `new Date(from)`, calls `oneCalendarMonthLaterUtc`, and compares `.toISOString()` to the expected string.
- Covered cases:
  - 5 March → 5 April (EDPB Ex. 32).
  - 31 August → 30 September (EDPB Ex. 33).
  - 31 January → 28 February (non-leap year, 2026).
  - 31 January → 29 February (leap year, 2028).
  - 15 December → 15 January, with the input time `23:59:59.999Z`.
  - 31 December → 31 January.

## Relationships
- Imports `oneCalendarMonthLaterUtc` from `@domain-primitives/time` (`src/domain-primitives/time.ts`), the only unit under test.

## Notes
- Every expected value is at `T00:00:00.000Z`, whatever the time of day in the input. The tests therefore show the function returning midnight UTC of the target day, not preserving the time of day.
- Inputs and expected values are ISO strings in UTC.
- `describe` and `it.each` are used without imports, so they come from the test runner's globals.

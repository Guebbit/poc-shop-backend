---
source: tests/unit/domain-primitives/day-in-zone.test.ts
source_sha256: 90506cc41515c76cf7fd4f02ff1bb07649a0666aef2aeecd6690dd50446e8a15
context_sha256: 4fac000b488aba9611c7b9b2cff0e1dc8f4795a9c8e9e6ab7f085d854bf2f43e
generated_at: 2026-12-14T16:10:21.731192+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/day-in-zone.test.ts

## Purpose
Unit tests for `dayInZone`, which returns the calendar day (as a `YYYY-MM-DD` string) that an instant falls on in a given IANA time zone. The tests focus on the day boundary: the same instant can be one day in UTC and a different day in the site's zone, which matters for calendar rules that group by day.

## Key elements
- `describe('dayInZone')` with three cases:
  - **Europe/Rome, ahead of UTC:** `2026-01-04T23:30:00Z` is still the 4th in UTC (asserted via `toISOString`), but `dayInZone` returns `'2026-01-05'`.
  - **America/New_York, behind UTC:** `2026-01-05T04:30:00Z` returns `'2026-01-04'`, though UTC has already moved to the 5th.
  - **UTC:** `2026-03-07T12:00:00Z` returns `'2026-03-07'`, which checks that single-digit months and days are zero-padded.

## Relationships
- Imports `dayInZone` from `src/domain-primitives/time.ts` through the `@domain-primitives/time` path alias. That function is the only code under test.

## Notes
- All inputs are fixed UTC `Date` instants, so the tests don't depend on the machine's local zone.
- All three cases fall in January or March before any daylight-saving change, so DST transitions are not covered.
- `describe` and `it` are used without imports, so they come from the test runner's globals.

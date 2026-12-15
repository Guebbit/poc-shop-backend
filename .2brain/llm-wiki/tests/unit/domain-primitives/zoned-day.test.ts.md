---
source: tests/unit/domain-primitives/zoned-day.test.ts
source_sha256: 4c45410fbdf43d16dc65bd75e98854a37ab3d4e01b058b79ce893370dee98efa
context_sha256: 4fac000b488aba9611c7b9b2cff0e1dc8f4795a9c8e9e6ab7f085d854bf2f43e
generated_at: 2026-12-14T16:11:20.784352+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/zoned-day.test.ts

## Purpose
Unit tests for the day-boundary helpers in `@domain-primitives/time`. They check that the site's wall-clock "start of day" is computed correctly per time zone. The same instant can fall on different days in different zones, and DST days of 23 or 25 hours must not shift the edge.

## Key elements
- **`zonedStartOfDay` suite**: tests the numeric form `(year, month, day, zone)`, which returns a value whose `toISOString()` is compared.
  - Rome midnight is 23:00Z in winter and 22:00Z in summer.
  - Rome's 2026-03-29 spring-forward and 2026-10-25 fall-back days land on the correct edges.
  - `America/New_York`, `Asia/Kolkata` (half-hour offset) and `UTC` are covered.
- **Nonexistent-midnight suite**: `America/Santiago` skips 00:00–00:59 on 2026-09-06. The result is the first instant after the gap (`2026-09-06T04:00:00.000Z`), and `dayInZone` still reports `2026-09-06`. The neighbouring days (09-05 and 09-07) keep their ordinary midnights.
- **`startOfDayInZone` suite**: tests the string form (`'YYYY-MM-DD'`, zone).
  - A plain day resolves to the zone's start of that day.
  - It matches the numeric form on both Rome DST edges.
  - It round-trips through `dayInZone` for the days either side of each Rome DST change.

## Relationships
- Imports `dayInZone`, `startOfDayInZone` and `zonedStartOfDay` from `src/domain-primitives/time.ts`, which is the only code under test.
- `dayInZone` is used as the inverse check for the round-trip and gap assertions.

## Notes
- All assertions compare `toISOString()` output against hard-coded UTC instants, so the tests depend on the runtime's time zone database for 2026 rules.
- The DST dates in the tests are Rome 2026-03-29 and 2026-10-25 (both at 01:00 UTC) and Santiago 2026-09-06.

---
source: src/domain-primitives/time.ts
source_sha256: 17bc14bbf90cd5d9d560845383694839674e2a0148d1090da4b414ac00e9334b
context_sha256: cab3417d4988d0c7864d36602ef9d2322951454bbdcfecdb9c7b52c74400a34b
generated_at: 2026-12-19T10:54:16.593982+00:00
model: claude-code:claude-sonnet-5-5
---

# src/domain-primitives/time.ts

## Purpose
The single place where minute, hour and day durations are defined (in milliseconds and seconds), along with a small set of zone-aware calendar helpers. It sits below every tier, so `domain/` code can use it without importing a module. Retention windows, cooldowns, lifetimes and TTLs are written in terms of these constants (e.g. `7 * DAY_MS`, `days * DAY_SECONDS`).

## Key elements
- `MINUTE_MS`, `HOUR_MS`, `DAY_MS`: durations in milliseconds.
- `HOUR_SECONDS`, `DAY_SECONDS`: durations in seconds, for Mongo `expireAfterSeconds` and HTTP cache TTLs.
- `endOfUtcDay(instant)`: the last millisecond (`23:59:59.999` UTC) of the UTC day the instant falls in. A deadline printed as a date then doesn't expire early.
- `oneCalendarMonthLaterUtc(instant)`: midnight UTC of the same day next month. It clamps to the last day when that day doesn't exist (31 Aug becomes 30 Sep). It follows the EDPB "within one month" counting.
- `dayInZone(instant, timeZone)`: the `YYYY-MM-DD` day on the wall clock of an IANA zone. The result sorts as text.
- `yearInZone(instant, timeZone)`: the four-digit year in that zone, taken from `dayInZone`.
- `zonedStartOfDay(year, month, day, timeZone)`: the instant of local midnight for a calendar day, with `month` from 1 to 12.
- `startOfDayInZone(day, timeZone)`: parses a `YYYY-MM-DD` string and calls `zonedStartOfDay`. It is the reverse of `dayInZone` and is how a typed day is stored.
- `wallClockAsUtc` (not exported): reads a zone's wall-clock digits as if they were UTC. Subtracting the real instant gives the zone's offset, DST included.

## Relationships
The neighbor list is dependency-graph data. The file content itself shows no imports and no references to other files. It is a leaf module that the neighbors (app config and jobs, HTTP config and idempotency middlewares, persistence and queue adapters, the outbox, account config and account-tasks openings, i18n config, and the payments test doubles) can draw on for durations and zone-day logic. The file does not say which helper each one uses.

## Notes
- Prefer `dayInZone` and `yearInZone` over `toISOString().slice(0, 10)` and `getUTCFullYear()`. Around midnight, the zone's calendar and UTC's can differ by a day or a year.
- `Intl.DateTimeFormat` is pinned to the `en` locale with the `gregory` calendar and `latn` digits. Parts are read by type because their order follows the host locale. `wallClockAsUtc` also sets `hourCycle: 'h23'` so midnight reads as `00`, not `24`.
- `zonedStartOfDay` reads the zone offset twice, once at the UTC guess and once at the corrected instant, to handle DST changes. If midnight doesn't exist (the zone springs forward at midnight), it returns the first instant after the gap.
- `startOfDayInZone` does no validation. It assumes the day was already checked as `format: date` by the request schema.
- `oneCalendarMonthLaterUtc` and `endOfUtcDay` work in UTC only, with no zone parameter.

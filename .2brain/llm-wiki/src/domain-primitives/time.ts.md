---
source: src/domain-primitives/time.ts
source_sha256: 17bc14bbf90cd5d9d560845383694839674e2a0148d1090da4b414ac00e9334b
context_sha256: a6801d73da2bf320a2925ea46b0a72041493e29a3c6ba9c0804066a158155690
generated_at: 2026-12-14T10:45:26.777483+00:00
model: claude-code:claude-sonnet-5-5
---

# src/domain-primitives/time.ts

## Purpose
The single place where minute, hour and day durations are defined (in milliseconds and seconds), alongside a small set of zone-aware calendar helpers. It sits below every tier so `domain/` code can use it without importing a module. Retention windows, cooldowns and TTLs are written in terms of these constants (e.g. `7 * DAY_MS`, `days * DAY_SECONDS`).

## Key elements
- `MINUTE_MS`, `HOUR_MS`, `DAY_MS`: durations in milliseconds.
- `HOUR_SECONDS`, `DAY_SECONDS`: durations in seconds, for Mongo `expireAfterSeconds` and HTTP cache TTLs.
- `endOfUtcDay(instant)`: the last millisecond (`23:59:59.999` UTC) of the instant's UTC day. Used so a deadline printed as a date isn't cut off early.
- `oneCalendarMonthLaterUtc(instant)`: same day next month at 00:00 UTC, clamped to the last day of that month (5 Mar → 5 Apr, 31 Aug → 30 Sep). Follows the EDPB "within one month" counting.
- `dayInZone(instant, timeZone)`: `YYYY-MM-DD` of the instant on that zone's wall clock. The result sorts as text.
- `yearInZone(instant, timeZone)`: the zone's calendar year, derived from `dayInZone`.
- `zonedStartOfDay(year, month, day, timeZone)`: the instant of local midnight for that day, with `month` 1–12.
- `startOfDayInZone(day, timeZone)`: parses a `YYYY-MM-DD` string and delegates to `zonedStartOfDay`. It is the reverse of `dayInZone`.
- `wallClockAsUtc` (not exported): reads an instant's wall-clock fields in a zone as if they were UTC. The difference from the real instant is the zone's offset, DST included.

## Relationships
The file has no imports and is a leaf dependency. The neighbor files listed in the graph depend on it, mainly for the duration constants and possibly the zone helpers. They include app/job config, the queue and job store, the idempotency middleware, the outbox, the account module, and the payment test doubles. The code visible here doesn't show which neighbor uses which export.

## Notes
- `dayInZone` and `wallClockAsUtc` use `Intl.DateTimeFormat` with `en`, `gregory` and `latn` pinned. Parts are read by type because their order follows the host locale. `h23` keeps midnight as `00` rather than `24`.
- `zonedStartOfDay` reads the zone offset twice (at the UTC guess and at the corrected instant) to handle DST boundaries. When a spring-forward skips midnight, it returns the first instant after the gap.
- `startOfDayInZone` assumes the string was already validated as `format: date` by the request schema. It slices fixed positions and does no validation itself.
- Time zones are expected as canonical IANA names, such as `Europe/Rome`.
- `endOfUtcDay` and `oneCalendarMonthLaterUtc` work in UTC. `dayInZone`, `yearInZone` and the start-of-day helpers use the supplied zone.

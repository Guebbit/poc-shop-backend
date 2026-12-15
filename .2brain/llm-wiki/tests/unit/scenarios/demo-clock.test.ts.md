---
source: tests/unit/scenarios/demo-clock.test.ts
source_sha256: 33c44d6179d3c3524ce4a72c388d719d61abd61ebc9aef2211088623cef5b272
context_sha256: 5f214228ece847ef3c905ce831339dd806f335c0bab94d1c9104452305c44696
generated_at: 2026-12-14T16:34:39.882500+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/demo-clock.test.ts

## Purpose
Unit tests for the demo profile's clock, as installed by `installDemoClock()`. They check that the clock moves `Date` forward on request, rejects invalid or backward jumps, returns to real time on reset, and leaves real timers (`setTimeout`) running on wall time.

## Key elements
- `HOUR_MS` (3,600,000): the jump size used in tests. It is large enough to tell apart from real-time drift.
- `DRIFT_MS` (2000): slack for real time that passes between two reads.
- `clock`: the handle returned by `installDemoClock()`. It is installed in `beforeEach` and `uninstall()`ed in `afterEach`, so each test starts clean.
- Tests cover these behaviours:
  - **Start:** `offsetMs()` is under `DRIFT_MS`, so the clock starts on real time.
  - **`Date.now()`:** `advance(HOUR_MS)` moves it forward by at least an hour, and by less than an hour plus drift. `offsetMs()` reflects the jump.
  - **`new Date()`:** the `Date` constructor moves too, not only `Date.now()`. Two `eslint-disable` comments cover the `unicorn/prefer-date-now` rule for this case.
  - **Accumulation:** two `advance(HOUR_MS)` calls add up to about two hours.
  - **Invalid input:** `advance(-1)`, `advance(NaN)` and `advance(Infinity)` throw `RangeError` and leave the offset unchanged.
  - **Reset:** `reset()` brings the offset back to under `DRIFT_MS`.
  - **Real timers:** after an advance, a 30 ms `setTimeout` still takes at least 20 ms of `performance.now()` time.

## Relationships
- Imports `installDemoClock` from `@scenarios/support/demo-clock` (`scenarios/support/demo-clock.ts`), which is the only code under test. The tests use its `advance`, `offsetMs`, `reset` and `uninstall` methods.

## Notes
- The assertions are tolerance-based (`DRIFT_MS` and the 20 ms floor on the timer test) because they compare against real wall time. Lower bounds are strict, and upper bounds allow for drift.
- The clock patches `Date` only. The timer test confirms `setTimeout` and `performance.now()` are not shifted.
- `uninstall()` in `afterEach` matters. Without it, a patched `Date` would leak into other tests.

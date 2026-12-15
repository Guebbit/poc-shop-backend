---
source: tests/unit/infrastructure/http/middlewares/store-breaker.test.ts
source_sha256: 5ff51c1caf89c0044d01ef20248901e26132220f8aaa9169d1127118cac2aa6f
context_sha256: 33e419ad5ac77c90a8635f1970584cdc9f1b0cf0f7ef4f6e38ecdf57baca1a50
generated_at: 2026-12-14T16:23:53.312121+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/store-breaker.test.ts

## Purpose
Unit tests for `createBreaker`, the circuit breaker that sits in front of the limits Redis. The clock is injected, so tests move a number instead of waiting out the 30 s window.

## Key elements
- `breakerWithClock()` — test helper. Returns a breaker built with `createBreaker(30_000, () => time)` and an `advance(ms)` function that moves the fake clock (starts at `1_000_000`).
- `describe('createBreaker')` — cases covering the breaker's state machine through `admit()`, `failed()` and `succeeded()`:
  - **Closed:** every `admit()` returns `true`.
  - **Open:** after `failed()`, `admit()` returns `false` for the whole window (still `false` at 29,999 ms).
  - **Half-open:** once 30,000 ms have passed, exactly one `admit()` returns `true` (the probe). The following calls return `false`.
  - **Probe succeeds:** `succeeded()` closes the breaker, so `admit()` returns `true` again.
  - **Probe fails:** `failed()` re-opens it for a full new window. It is refused at +29,999 ms and admitted at +30,000 ms.
  - **Opening report:** `failed()` returns `true` only for the failure that opens the breaker. A second consecutive failure returns `false`, and so does a failed probe. After the breaker closes, the next `failed()` returns `true` again.

## Relationships
- Tests `createBreaker` from `src/infrastructure/http/middlewares/store-breaker.ts` (imported via the `@infrastructure/...` alias). It uses only the factory's two-argument form (window in ms, clock function) and the `admit`, `failed` and `succeeded` methods.

## Notes
- Window boundaries are tested exactly: the breaker is still closed to traffic at 29,999 ms and lets the probe through at 30,000 ms.
- Only one probe is admitted per window. A failed probe does not count as a new "opening", so `failed()` returns `false` for it.

---
source: tests/unit/infrastructure/http/middlewares/rate-limit-escalation.test.ts
source_sha256: a6461cf1c50678c1c85f4921a5c077cd3bb1b74443156825268821c9ca0d4f48
context_sha256: c1d43c39dfefb3533cacab7d399e803a75e13acaead50e6a70069a6c094a15f9
generated_at: 2026-12-14T16:22:35.174153+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit-escalation.test.ts

## Purpose
Unit tests for the escalating behavior of `rateLimitStore`. After a key exceeds the cap, each repeated lockout lasts twice as long as the previous one, up to a ceiling, and a key that stays quiet is forgotten. The tests run against the in-process store (the suite blanks the `limits` Redis URL) on Jest fake timers, because the behavior under test is duration.

## Key elements
- `WINDOW_MS` — 1000 ms base window. The stores are built with `limit: 2, doublings: 3`, giving lockouts of 1s, 2s, 4s and 8s.
- `freshStore()` — builds `rateLimitStore('test-escalation', { limit: 2, doublings: 3 })` and calls `init` with `windowMs: WINDOW_MS`. The init argument is typed through `asStub`.
- `refused(store, key)` — counts one hit via `increment` and returns whether `totalHits > 2`.
- `tripCap(store, key)` — makes three hits and asserts the third is refused.
- `beforeEach` / `afterEach` — switch Jest fake timers on and off.
- Test cases in `describe('an escalating store')`:
  - Refuses past the cap and lifts when the base window ends.
  - Doubles each lockout across consecutive trips (1s, 2s, 4s, 8s, 8s again), capped at the ceiling.
  - Lengthens the lockout across consecutive trips with no reset in between.
  - Forgets a quiet key, so the next trip is a first trip again. The strike memory is base × 2^(doublings + 1) = 16s.
  - Keeps keys independent.
  - `decrement` gives hits back at the level they were counted at, both at the base level and at the escalated level once the key has a strike.
  - `resetKey` clears every level and the strike count together.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit-store.ts` — the module under test. Only its `rateLimitStore` factory is imported. The tests use the `Store` interface (`init`, `increment`, `decrement`, `resetKey`) from `express-rate-limit`.
- `tests/support/stub.ts` — supplies `asStub`, which casts the partial `{ windowMs }` object to the `init` options type.

## Notes
- Several tests assert at `WINDOW_MS - 1` or at lockout − 1 followed by +2 ms. The file says these "ends exactly when its window does" checks exist because `MemoryStore#get` still returns an entry whose window has ended until its sweep runs.
- The doubling test deliberately does not reset between trips. The next trip starts as soon as the previous lock lapses.

---
source: src/infrastructure/http/middlewares/store-breaker.ts
source_sha256: 4167bd2cfee8268a99d1510d2dcc025cf295f78cddfe6d3a11c92e739d51830c
context_sha256: 7f5bfaf70a19fd8dff94a084dc66ec29e25b042f71b93215680a1f39d868bc60
generated_at: 2026-12-14T11:03:58.307716+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/store-breaker.ts

## Purpose
A hand-rolled circuit breaker for the single shared Redis behind every rate-limit budget. Without it, a dead Redis makes every request wait the full connect timeout (1 s) before the store error, on every budget, for the whole outage. It is written by hand because breaker libraries wrap a function call, while `express-rate-limit`'s `Store` is a four-method interface that needs one state shared across all of its methods. See `docs/understand/security.md#when-the-limits-redis-is-down`.

## Key elements
- **`Breaker`** (interface): the state machine, driven by whoever calls Redis.
  - `admit()`: whether this call may try Redis. When closed it always returns `true`. When open it returns `false` until the window passes. After that, exactly one caller gets `true` (the probe) and the rest get `false` until the probe reports back.
  - `succeeded()`: the Redis call worked, so the breaker closes.
  - `failed()`: the Redis call or the probe failed, so the breaker opens for a full window. It returns `true` only when this call moved the breaker from closed to open. A failed probe or a second failure inside the window returns `false`.
- **`createBreaker(windowMs, now = Date.now)`**: builds one breaker. `windowMs` is how long it stays open before one probe is allowed. `now` is an injectable clock so tests don't have to wait out the window.

## Relationships
- `rate-limit-store.ts` is the neighbor that the breaker is built for. The breaker's own comments describe its caller as the rate-limit `Store`, which calls `admit`/`succeeded`/`failed` around its Redis calls. This file imports nothing itself.
- `tests/unit/infrastructure/http/middlewares/store-breaker.test.ts` is the unit test. The injectable `now` clock exists so it can control time.

## Notes
- State is two closure variables: `openUntil` (`0` means closed) and `probing`.
- `failed()` always resets `probing` and restarts the full window from `now()`, so a failed probe re-opens the breaker for another whole window.
- Because `failed()` reports only the closed-to-open transition, a caller can use its return value to act once per outage, for example to log it, rather than once per failure.
- `succeeded()` closes the breaker from any state.
- Each `createBreaker` call has its own state. Sharing one breaker across budgets means passing the same instance.

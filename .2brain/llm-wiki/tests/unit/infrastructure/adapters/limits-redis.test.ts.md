---
source: tests/unit/infrastructure/adapters/limits-redis.test.ts
source_sha256: 5f8419dc174681914814eabc651564bccdbcdf272d34101f9a2bc3f4851c5645
context_sha256: f7fc64e5a0fd000c06ee300b86a8c107b715907b657729601ba417aca47e802f
generated_at: 2026-12-14T16:14:47.236953+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/limits-redis.test.ts

## Purpose
Unit tests for the `limits` Redis adapter (`@infrastructure/adapters/limits-redis`), which stores rate-limit counters and single-use claims on a dedicated Redis instance. The tests assert three properties: the URL comes only from `NODE_RATE_LIMIT_REDIS_URL` (never the cache Redis), a claim is exactly one `SET NX EX` under the limits prefix, and failures never reject but return the caller's safe fallback.

## Key elements
- **Mocked `redis` module**: `createClient` is mocked to return `mockClient`. Its `connect`, `sendCommand`, `destroy` and `close` are `jest.fn`s, and `isReady` is `false`.
- **Mocked logger**: `@infrastructure/adapters/logger` is replaced with no-op `info`/`warn`/`error`/`debug`.
- **`freshLimits()`**: calls `jest.resetModules()` and then `require`s the adapter. This discards the adapter's module-scope memoised client, so every case re-imports it.
- **`beforeEach`**: `connect` and `close` resolve, `sendCommand` resolves `'OK'`. It sets `NODE_RATE_LIMIT_REDIS_URL=redis://limits:6379` and `NODE_RATE_LIMIT_REDIS_PREFIX=rate-limit`.
- **`limitsRedisUrl` tests**:
  - It returns the limits URL.
  - It returns `undefined` when the limits URL is unset, even if `NODE_REDIS_URL` and `NODE_REDIS_PORT` are set.
- **`claimLimitsKey` tests**:
  - A claim sends `['SET', 'rate-limit:claim:<key>', '1', 'NX', 'EX', '<ttl>']` and resolves `'claimed'`.
  - A `null` reply resolves `'taken'`.
  - With no URL it resolves `'unavailable'` and `createClient` is never called.
  - A `sendCommand` rejection resolves `'unavailable'` and calls `destroy`.
- **`isLimitsKeyClaimed` tests**:
  - It sends a single `['EXISTS', 'rate-limit:claim:<key>']` and never writes.
  - A reply of `1` gives `true` and `0` gives `false`.
  - It gives `false` on a Redis failure or when no URL is set.

## Relationships
- Tests `src/infrastructure/adapters/limits-redis.ts` (`limitsRedisUrl`, `claimLimitsKey`, `isLimitsKeyClaimed`), loaded through the `@infrastructure/...` alias.
- Uses `setEnvironment` from `tests/support/environment.ts` (imported as `@tests/environment`) to set or unset the `NODE_RATE_LIMIT_REDIS_*` and cache Redis env vars per case.

## Notes
- The Redis client and logger are fully mocked, so no real Redis connection is made.
- The adapter is re-required in every test because it memoises its client. Use `freshLimits()` rather than a top-level import.
- Claim keys are namespaced as `<prefix>:claim:<key>`, with the prefix coming from `NODE_RATE_LIMIT_REDIS_PREFIX`.

---
source: tests/unit/infrastructure/http/middlewares/rate-limit-store-selection.test.ts
source_sha256: d5bd99327f832244c0f230ce4faf4295162b03a2831bf5735d19a96e97bbec63
context_sha256: bbe8c74dba047a0a22fcc064ae653193acd15c51ddc2dc2e085de69cf6aaf928
generated_at: 2026-12-14T16:22:58.869715+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit-store-selection.test.ts

## Purpose
Unit tests for `rateLimitStore`: which store a limiter counts in, and how that behaves given that Redis is lazy, shared and allowed to fail. It mocks `RedisStore` itself (plus the `redis` client factory) so the tests can control `init`/`increment` directly. It is kept separate from the sibling `rate-limit-store.test.ts`, which runs the real `RedisStore` against a fake low-level client, because only one `jest.mock('rate-limit-redis')` can exist per file.

## Key elements
- **`mockCreateClient` / `mockSelectionClient`**: mocked `redis.createClient` and its client (`on`, `connect`, `sendCommand`, `destroy`, `close`, `isReady`).
- **`MockRedisStore`**: stand-in for `rate-limit-redis`'s `RedisStore`. It records constructor options in `mockConstruct`, exposes `mockInit`, and its `increment` calls `mockIncrement` and then `this.sendCommand('INCR', key)`. That keeps the `send()`/`build()`/`createClient` chain exercised.
- **`freshStore()`**: calls `jest.resetModules()` and re-requires the `rate-limit-store` module, which discards its module-scope state.
- **`freshLimits()`, `freshLogger()`, `freshMemoryStore()`**: re-require the limits adapter, the logger and `express-rate-limit`'s `MemoryStore` from the same module epoch. This keeps `instanceof` checks and mock assertions comparing the same copy.
- **`urlUsedFor()`**: builds a store, increments once, and returns the `url` passed to the last `createClient` call.
- **`beforeEach`**: gives `connect`, `init` and `sendCommand` resolving defaults.
- **Test groups** (the visible part of the file):
  - *Which store gets built*:
    - `MemoryStore` is used when only the cache Redis (`NODE_REDIS_*`) is configured or when no limits URL is set.
    - No client or `init` happens until the first increment.
    - The store is built once and memoised.
    - The prefix is `rate-limit:<limiter>:`.
  - *Which URL is dialled*:
    - It uses `NODE_RATE_LIMIT_REDIS_URL`.
    - It never falls back to `NODE_REDIS_URL`.
    - An empty value is treated as unset.
  - *Init failure fails open (regression)*: a rejecting `RedisStore.init` must be caught and logged ("failed to initialise"), and `increment` must still resolve rather than cause an unhandled rejection.

## Relationships
- Tests `src/infrastructure/http/middlewares/rate-limit-store.ts` (`rateLimitStore`), re-required fresh for each case.
- Reaches `src/infrastructure/adapters/limits-redis.ts` through the `redis` mock, and re-requires it via `freshLimits()`.
- Mocks `src/infrastructure/adapters/logger.ts` and, through `freshLogger()`, asserts on the mocked logger's error calls.
- Uses `setEnvironment` from `tests/support/environment.ts` to set `NODE_RATE_LIMIT_REDIS_URL` and the related env vars.
- Uses `asStub` from `tests/support/stub.ts` to build a partial `Options` object for the store's `init` call.
- `src/infrastructure/observability/metrics-rate-limit.ts` is not referenced in the visible portion of the file.

## Notes
- Module-scope state (`client`, `connecting`, `degraded`) is why every case re-imports the module, as `cache.test.ts` does.
- `NODE_RATE_LIMIT_REDIS_URL` is unset by default because no `.env` is loaded (`jest.config.js`), so Redis-path cases set it explicitly.
- `express-rate-limit` is not mocked, so `MemoryStore` must be re-required after each reset, or `instanceof` would compare two different class copies.
- The regression test calls the store's `init(...)` first. That mirrors `express-rate-limit`, which calls it before any increment and is what makes `inner.init(options)` run.
- `import type` lines force module scope, which avoids top-level `const` collisions with `cache.test.ts`.

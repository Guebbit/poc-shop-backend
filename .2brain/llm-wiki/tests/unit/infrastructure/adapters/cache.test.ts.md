---
source: tests/unit/infrastructure/adapters/cache.test.ts
source_sha256: 30efaca206ccb15b34a20f839ac34daf67f04ea81c95913ceed5f03453a4e7e2
context_sha256: 6c67ef80c334a496e7f0a8e555f30e47640fc7776f860559e01427a35e9b5b10
generated_at: 2026-12-14T16:12:37.234659+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/cache.test.ts

## Purpose
Unit tests for the cache adapter (`src/infrastructure/adapters/cache.ts`), the byte store the caching middleware is built on. The suite pins two properties: the adapter **fails open** (every path resolves, never rejects, when Redis is unreachable, slow or returns garbage) and **prefixes** every key so deployments sharing a Redis cannot read each other's entries. It runs without a real Redis by mocking the `redis` client.

## Key elements
- **`mockClient` and `mock*` fns**: a fake node-redis client with `on`, `connect`, `scanIterator`, `del`, `set`, `zAdd`, `zRemRangeByScore`, `expire`, `get`, `mGet`, `zRange`, `close` (as `mockQuit`) and `destroy`. `isReady` and `isOpen` are fixed at `false` so the connect path always runs.
- **`mockCreateClient`**: wired in through `jest.mock('redis', ...)` as `createClient`.
- **Logger mock**: `@infrastructure/adapters/logger` is replaced with no-op `info`/`warn`/`error`/`debug`, so passing runs stay quiet.
- **`freshCache()`**: calls `jest.resetModules()` and re-requires the adapter. The adapter memoises `client` and `connectPromise` at module scope, so each case needs a fresh module.
- **`freshObservability()`**: re-requires the logger and `cacheInvalidationFailuresTotal` from the same module epoch as `freshCache()`. It is used to assert on `invalidateCacheTagsLogged`'s logging and metric.
- **`scanBatches(batches)`**: turns arrays of keys into the async iterable that `scanIterator` returns.
- **`describe('clearCache')`**: the only function that separates "nothing to clear" from "could not clear".
  - It returns `{ deleted, reachable: true }` on success, summing across scan batches.
  - It returns `{ deleted: 0, reachable: true }` without connecting when caching is off (no `NODE_REDIS_URL`/`NODE_REDIS_PORT`, or `NODE_REDIS_CACHE_ENABLED=0`).
  - It returns `reachable: false` when the connect is refused or the scan throws.
  - It never rejects.
- **`describe('getCacheValue')`**:
  - It returns stored bytes verbatim on a hit.
  - It reads a key containing `:key:<name>`, never the bare `key:<name>`.
  - It resolves `undefined` on a miss (`null`), on a Redis error, and when caching is off (no connect attempted).
- **`describe('getCacheValues')`**: a single `mGet` round trip with one slot per key. Misses come back as `undefined`, and an empty key list returns `[]`. The visible content ends partway through this block.

## Relationships
- **`src/infrastructure/adapters/cache.ts`**: the module under test. It is re-required through `freshCache()` and exercised through `clearCache`, `getCacheValue` and `getCacheValues`. The file header also mentions `invalidateCacheTagsLogged`.
- **`src/infrastructure/adapters/logger.ts`**: replaced by a mock whose `info`/`warn`/`error`/`debug` are no-ops. `freshObservability()` re-requires it to inspect the mock.
- **`src/infrastructure/observability/metrics-cache.ts`**: `cacheInvalidationFailuresTotal` is re-required from it to assert on invalidation-failure counting.
- **`tests/support/environment.ts`**: provides `setEnvironment`, imported as `@tests/environment`. It sets or unsets `NODE_REDIS_URL`, `NODE_REDIS_PORT` and `NODE_REDIS_CACHE_ENABLED` per case.

## Notes
- Jest config has `clearMocks: true`, which wipes mock implementations between cases. Each `beforeEach` re-arms `connect`, `del`, `scanIterator` and the like.
- To simulate caching being off, unset both `NODE_REDIS_URL` and `NODE_REDIS_PORT`. Unsetting only the URL can still resolve a Redis URL from a loaded `.env`, as it did under the mutation runner.
- `getClient()` reports both "caching off" and "connect failed" as void. This is why `clearCache` needs its own tests for the distinction: otherwise `db:cache:clear` would print "0 keys removed" and exit 0 against a full cache.
- The TTL clamp, the per-entry byte limit and the response envelope are deliberately not tested here. They live in `tests/unit/infrastructure/http/middlewares/cache.test.ts`.
- The `require` calls in the helpers carry `no-require-imports` eslint disables, because `jest.resetModules` needs fresh synchronous requires.

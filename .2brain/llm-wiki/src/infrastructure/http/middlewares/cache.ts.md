---
source: src/infrastructure/http/middlewares/cache.ts
source_sha256: 70b39f01329779018bc5f643be4134c2c8701bb6f02b23644823f1cae1b16e9a
context_sha256: 897ffc647d2ff4a82821f1aa588ddcf0e0a9af893a0d1935463f76c65f8d3794
generated_at: 2026-12-19T11:00:27.226470+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/cache.ts

## Purpose
HTTP response caching for the Express API. The cache adapter only stores opaque bytes under a key. This file adds what is specific to caching a response: the JSON envelope, the development TTL clamp, the per-entry byte limit and the cache-key rules. It is the only consumer of all four.

## Key elements
- **`CachedResponse`** (internal interface): the stored envelope. It holds `status`, `body`, `staleAt` (soft expiry for refresh-ahead), `savedAt` (used for the `Age` header), and optional `etag` and `contentLanguage`, which are replayed on a hit.
- **`resolveCacheTtl(seconds)`** (exported): caps a route's TTL at `NODE_REDIS_CACHE_DEV_TTL_MAX` when `isRelaxedEnvironment()` is true. It never clamps in production, and a max of `0` opts out of the clamp. The cap is applied where the TTL enters the system, so `Cache-Control: max-age` matches the real lifetime.
- **`serializeCachedResponse(key, value)`**: stringifies the envelope once and compares `Buffer.byteLength` against `NODE_REDIS_CACHE_MAX_BYTES`. It returns `undefined` and logs a warning when the payload is too large. The caller still responds normally; the response just isn't cached.
- **`isCachedResponse` / `parseCachedResponse`**: check the stored shape field by field. Corrupt or old-shape entries become a cache miss instead of a 500.
- **`CacheTags`** (exported type): invalidation tags, given as a fixed list or as a function of the request. `resolveTags` turns either form into a concrete array.
- **`CacheOptions`** (internal interface): per-route settings:
  - `keyParameters` (required): the query/body parameters that decide which requests share an entry.
  - `keyValues`: parsed values for the key. Returning `undefined` skips the cache.
  - `orderedKeyParameters`: array parameters where order matters. Other arrays are sorted into the key.
  - `keyAs`: a shared key identity, so two spellings of one question (e.g. GET and POST search) share one entry.
  - `languageNeutral`: uses `-` as the language segment in the key and sets no `Vary: Accept-Language`.
  - `browserRevalidate`: the server holds the answer for the full TTL, but the browser must revalidate. This applies to GET only.
  - `tags`: invalidation tags for the route.
- **Constants**:
  - `CACHE_STATUS_NAME = 'api-redis'`, used in the RFC 9211 `Cache-Status` header (debug only).
  - `STALE_WHILE_REVALIDATE_SECONDS = 60`.
  - `STALE_IF_ERROR_SECONDS = 300`, advertised only.
  - `ENVIRONMENT_CACHE_SECONDS = 60`, used by `environmentCache`.
- **`secondsBetween`**: whole seconds between two instants, minimum 1.

The imports and doc comments also reference `setCache`, `invalidateCache`, `getCacheKey`, `armCacheWrite` and `environmentCache`. Their bodies are outside the visible portion of the file.

## Relationships
- **`adapters/cache`**: provides `getCacheValue`, `setCacheValue`, `claimCacheRefresh` (refresh-ahead) and `invalidateCacheTagsLogged`.
- **`adapters/logger`**: used to warn when a write is skipped for size.
- **`http/config`**: `responseCacheConfig()` supplies `NODE_REDIS_CACHE_DEV_TTL_MAX` and `NODE_REDIS_CACHE_MAX_BYTES`.
- **`runtime/config`**: `isRelaxedEnvironment()` decides whether the TTL clamp applies.
- **`http/request`**: `bodyRecordOf` is imported, presumably to read body parameters for the key.
- **`observability/metrics-cache`**: `cacheRequestsTotal` is imported for cache request metrics.
- **`@guebbit/js-toolkit`**: `getJson` does the safe parse.
- **Route modules** (`account`, `addresses`, `audit-logs/account-routes`, `delivery`, `inventory/availability-routes`, `locales`, `notes`): these are graph neighbors that apply the cache middleware to their routes.
- **`kernel/middlewares/locale-preview`**: a graph neighbor. This file doesn't show how it relates.
- **`scripts/docs/generate-role-matrix.ts`**: a graph neighbor. This file doesn't show how it relates.

## Notes
- `languageNeutral` routes must also be registered in the global `attachLocale` registry (`isLanguageNeutral`). A test keeps the two lists equal.
- Error responses are never cached. They are translated per visitor and are still labelled by `rejectResponse`.
- `keyParameters` is required. A wrong list is a correctness bug, because it decides which requests share a response.
- Only scalar values, or arrays of scalars, can feed the key. Anything else skips the cache.
- The Redis TTL is `ttl + grace`, longer than the `staleAt` soft expiry, so stale bytes are still available to serve during the grace window.
- The warning log inside `serializeCachedResponse` is wrapped in Stryker mutation-testing disable markers.
- Further detail is in `docs/understand/redis-cache.md` and `docs/understand/redis-cache-keys.md`.

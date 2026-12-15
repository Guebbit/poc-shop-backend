---
source: src/infrastructure/http/middlewares/cache.ts
source_sha256: 70b39f01329779018bc5f643be4134c2c8701bb6f02b23644823f1cae1b16e9a
context_sha256: 5f4ba5df5ec4170c5e3492e7e113016470838c59fcd489c56f71ecc736014966
generated_at: 2026-12-14T10:57:53.345715+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/cache.ts

## Purpose
HTTP response caching for the Express API: the stored envelope, the TTL policy, and the per-entry size gate. The Redis adapter only stores opaque bytes under a key. This file holds everything specific to caching a *response*, so a project caching something else inherits none of it.

## Key elements
- **`CachedResponse`** (internal interface): the stored envelope. Fields are `status`, `body`, `staleAt` (soft expiry, epoch ms), `savedAt` (becomes the `Age` header), and optional `etag` and `contentLanguage`, which are replayed on a hit.
- **`resolveCacheTtl(seconds)`** (exported): returns the route's declared TTL unchanged in production. In relaxed (non-production) environments it caps the TTL at `NODE_REDIS_CACHE_DEV_TTL_MAX`. A value of `0` or less opts out of the cap.
- **`serializeCachedResponse(key, value)`**: `JSON.stringify`s the envelope once and checks its byte length against `NODE_REDIS_CACHE_MAX_BYTES`. If the payload is too large it logs a warning and returns `undefined`, so the response is served but not cached.
- **`isCachedResponse` / `parseCachedResponse`**: field-by-field validation of a stored value, parsed with `getJson`. A corrupt or old-shaped entry is treated as a cache miss instead of throwing.
- **`CacheTags`** (exported type): a fixed `readonly string[]`, or a function of the request that returns tags. `resolveTags` turns it into a concrete list.
- **`CacheOptions`** (internal interface): per-route options.
  - `keyParameters` is required and decides which requests share an entry.
  - Optional fields: `tags`, `keyValues`, `orderedKeyParameters`, `keyAs`, `languageNeutral` and `browserRevalidate`.
  - The remaining members of this interface are cut off in the source I was given.
- **Constants**:
  - `CACHE_STATUS_NAME` is `api-redis`, used in the RFC 9211 `Cache-Status` header.
  - `STALE_WHILE_REVALIDATE_SECONDS` is 60.
  - `STALE_IF_ERROR_SECONDS` is 300. It is advertised only; nothing server-side reads it.
  - `ENVIRONMENT_CACHE_SECONDS` is 60, used by `environmentCache`.
- **`secondsBetween`**: whole seconds between two instants, minimum 1.

The file also references `setCache`, `invalidateCache`, `getCacheKey`, `armCacheWrite`, `environmentCache` and `rejectResponse`. Their definitions are not in the visible portion.

## Relationships
- **`src/infrastructure/adapters/cache.ts`**: supplies `getCacheValue`, `setCacheValue`, `claimCacheRefresh` and `invalidateCacheTagsLogged`, the byte-level storage and refresh-claim primitives.
- **`src/infrastructure/adapters/logger.ts`**: its `logger` reports skipped oversized writes via a warning.
- **`src/infrastructure/http/config.ts`**: `responseCacheConfig()` provides `NODE_REDIS_CACHE_DEV_TTL_MAX` and `NODE_REDIS_CACHE_MAX_BYTES`.
- **`src/infrastructure/runtime/config.ts`**: `isRelaxedEnvironment()` decides whether the dev TTL clamp applies.
- **`src/infrastructure/http/request.ts`**: `bodyRecordOf` is imported, presumably for reading body values for keys.
- **`src/infrastructure/observability/metrics-cache.ts`**: `cacheRequestsTotal` is imported for cache metrics.
- **`src/kernel/middlewares/locale-preview.ts`**: a graph neighbor. The visible code shows no direct interaction with it.
- **Route files** (`src/modules/account/routes.ts`, `src/modules/addresses/routes.ts`, `src/modules/audit-logs/account-routes.ts`, `src/modules/delivery/routes.ts`, `src/modules/inventory/availability-routes.ts`): graph neighbors, presumably the consumers that declare cache options.
- **Docs**: `docs/understand/defences/http-and-caches.md` and `docs/understand/defences/disclosure.md` cover related design. `scripts/docs/generate-role-matrix.ts` is also a neighbor.

## Notes
- `keyParameters` is a correctness decision. A wrong list makes requests that should differ share a cached response.
- `languageNeutral` routes must also be registered in the global `attachLocale` registry (`isLanguageNeutral`). A test keeps the two lists equal.
- The TTL clamp runs when the TTL enters via `setCache`, so `Cache-Control: max-age` matches what the server actually honours.
- The Redis TTL is `ttl + grace`, while `staleAt` falls before it. This lets stale bytes still be served during the grace window (refresh-ahead).
- `browserRevalidate` keeps Redis serving for the full TTL while the browser revalidates via ETag and `304`. It applies to GET only, and POST answers are `no-store`.
- Oversized entries are bounded to stop unauthenticated callers from creating unbounded cache state.
- Keys accept only scalar values or arrays of scalars. Array parameters are sorted into the key as sets unless they are listed in `orderedKeyParameters`.

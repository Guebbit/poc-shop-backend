---
source: tests/unit/infrastructure/http/middlewares/cache.test.ts
source_sha256: 22d53c2fc50ac7ba8b502e7c7c44fc27495f9c85eac7ee9be9fc2c5aaadf581e
context_sha256: ab08c5b2242d5a9911b67ecbce4d7a8a9fec18df8230de9a7c10a86b93abacbd
generated_at: 2026-12-14T16:20:29.022948+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/cache.test.ts

## Purpose
Unit tests for the HTTP response cache middleware. They cover what the storage adapter does not decide: cache key construction, response headers, the stored envelope, the TTL policy (including the dev-environment clamp) and the byte-size gate. Only the Redis round-trip is mocked. The TTL clamp and size limit run against their real implementations.

## Key elements
- **Module mocks**
  - `@infrastructure/adapters/cache` is replaced with `getCacheValue`, `setCacheValue`, `invalidateCacheTagsLogged` and `claimCacheRefresh`. They are exposed as `mockedCache`.
  - `@infrastructure/adapters/logger` is silenced because the size gate logs refused entries.
- **Imports under test** from `@infrastructure/http/middlewares/cache`: `setCache`, `resolveCacheTtl`, `environmentCache`, `invalidateCache`, `markDraftPreview`, `noStore`, `privateNoCache` and `publicNoCache`. The visible part of the file exercises `setCache`. `cacheRequestsTotal` is also imported from the metrics module.
- **`createResponse()`** builds an Express `Response` stub. It records headers, status and `on` listeners. Its `vary` appends rather than replaces, which matches Express and the existing `Vary: Origin` from CORS.
- **`GUEST_SCOPE`** is the default `scopeKey` (`() => true`) for every case that isn't testing `scopeKey` itself.
- **Request and key helpers**
  - `keyFor` returns the key looked up for a GET.
  - `bodyKeyFor` returns the key for a POST body with `keyAs`.
  - `sharedQueryKeyFor` returns the key for a GET with `keyAs`.
  - `parsedKeyFor` returns the key for a request using `keyValues` and `orderedKeyParameters`.
- **Behaviour helpers**
  - `runWithCookie` checks headers when the response already carries a dead-session `Set-Cookie` clear.
  - `storeThrough` drives a MISS and lets the controller answer with a body.
  - `neutralGet` runs a `languageNeutral` GET.
- **Fixtures**
  - `freshEnvelope` is an entry inside its soft TTL.
  - `staleEnvelope` is past its soft TTL but inside the Redis grace window.
  - `staleGetRequest` is a plain `GET /products`.
  - `parseNumber` is a `keyValues` that parses `minPrice`.
  - `sortedBy` is a `keyValues` that returns a fixed `sort` list.
- **`describe('setCache')`** is the visible test block. A HIT returns the stored body with status 200 and a `cache-status` header matching `; hit; ttl=N`, and `next` is not called. A stored `etag` is replayed.

## Relationships
- `src/infrastructure/http/middlewares/cache.ts` is the unit under test.
- `src/infrastructure/adapters/cache.ts` is fully mocked. Tests assert the keys passed to `getCacheValue` and drive hit, miss and stale paths through its return values.
- `src/infrastructure/observability/metrics-cache.ts` supplies `cacheRequestsTotal`, imported for metric assertions.
- `tests/support/stub.ts` provides `asStub`, used to build partial `Request` and `Response` objects.
- `tests/support/environment.ts` provides `setEnvironment`, used to set `NODE_REDIS_CACHE_DEV_TTL_MAX`.

## Notes
- Under jest `NODE_ENV` is `'test'`, so the development TTL ceiling applies by default (the header comment says declared TTLs would arrive as 30). Non-clamping blocks set `NODE_REDIS_CACHE_DEV_TTL_MAX` to `'0'`, which means no cap.
- Expected keys have the shape `GET:/products?<sha256 of 'page="1"'>:guest:en`. This is method, path, hashed key parameters, scope and locale.
- Comparisons between the body (POST) and query (GET) spellings pass the same `keyAs` on both sides. This tests that transport and method stop mattering.
- `jest.clearAllMocks()` runs in `beforeEach`. `parsedKeyFor` also calls `mockReset()` on `getCacheValue`.

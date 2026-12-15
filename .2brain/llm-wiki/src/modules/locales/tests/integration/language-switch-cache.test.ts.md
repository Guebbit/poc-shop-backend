---
source: src/modules/locales/tests/integration/language-switch-cache.test.ts
source_sha256: ab3c3f9e677c5486c654c783384342ab09b4da15f257561f30c06cfe0f4b70a2
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T12:55:19.115039+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/language-switch-cache.test.ts

## Purpose
Integration test proving that deactivating or reactivating a language reaches the next anonymous reader of the cached language manifest (`GET /locales`) and the cached dictionary (`GET /locales/:tag/messages`). It is the core-module twin of `tests/integration/translation-cache-invalidation.test.ts`, which checks the same rule on the shop's cached product read. The note entity is read uncached, so it has no stored response to go stale. It follows the double and shape used in `locale-cache-invalidation.test.ts`. The assertion is that the cached response disappears, not that an invalidation function was called.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', ...)`** replaces the cache adapter with an in-memory double that spreads the real module's exports and overrides these:
  - `getCacheValue` and `setCacheValue` read and write a `Map` of responses. `setCacheValue` also records each key under its tags. A TTL of 0 or less means nothing is cached, matching the real adapter's guard.
  - `invalidateCacheTags` deletes every key stored under the given tags. It returns `{ deleted, reachable: true }`, so the fake always reports the cache as reachable.
  - `invalidateCacheTagsLogged` is redeclared against the same double and delegates to `invalidateCacheTags`.
- **`cacheOf(response)`** reads the `cache-status` header and returns `'MISS'` if it contains `fwd=miss`, otherwise `'HIT'` (RFC 9211).
- **The single test** ("drops a switched-off language from the cached manifest and dictionary, and brings it back on"):
  1. Authenticates as `admin`, creates locale `pt` (Portuguese) and adds the entry `cart.title` = "Carrinho" under app `demo-fe`.
  2. Warms `/locales/pt/messages` and `/locales`, then asserts both are `HIT` on the second read and that `pt` is in the manifest.
  3. Calls `POST /locales/pt/deactivate`. The dictionary read must be a `MISS` with status 404, and `pt` must be gone from the manifest.
  4. Calls `POST /locales/pt/activate`. The dictionary read must be a `MISS` again with `messages` equal to `{ cart: { title: 'Carrinho' } }`, and `pt` must be back in the manifest.

## Relationships
- **`tests/support/setup-test-db.ts`**: `setupTestDb()` is called at module level to prepare the test database for the suite.
- **`tests/support/http.ts`**: supplies `authenticateAs('admin')`, which returns the `bearer` token for the admin writes, and `api()`, the HTTP client for every request.
- **`tests/support/api.ts`**: nothing in the file imports it directly. It is a graph neighbor, and any link would come through the `@tests/http` helpers.

## Notes
- The mock must be declared before the imports it affects.
- The real `invalidateCacheTagsLogged` calls `invalidateCacheTags` through a module-local binding that `jest.requireActual` captures before the factory runs. Overriding only `invalidateCacheTags` would therefore not reach it, and writes would go to the real, unreachable Redis. This is why the test redeclares `invalidateCacheTagsLogged`.
- The test checks that the second read is a `HIT` before the write. Without that, a later `MISS` would prove nothing.
- The test also covers the reverse direction: reactivating must clear the cached absence (the 404) rather than keep serving it.

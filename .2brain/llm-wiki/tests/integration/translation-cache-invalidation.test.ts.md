---
source: tests/integration/translation-cache-invalidation.test.ts
generated_at: 2026-12-15T06:40:28.322678+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/translation-cache-invalidation.test.ts

## Purpose
End-to-end integration test that a translation write (or a language being switched on or off) reaches the next anonymous reader of the affected product. `GET /products/:id` is cached under the `products` tag, while the locales module clears that tag through a registry-declared `cacheTag` without importing `products`. Nothing type-checks the two tags against each other. The test therefore drives the real app and asserts that the cached response disappears. A unit test asserting `invalidateCacheTags` was called with a string would pass even if the tag were a typo.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', ...)`**: replaces the Redis-backed cache with an in-memory double. The double has two maps: one for responses and one for tag-to-key sets.
  - `getCacheValue` and `setCacheValue` read and write the response map. `setCacheValue` registers the key under each tag and skips entries with `ttlSeconds <= 0`.
  - `invalidateCacheTags` deletes every key registered under the given tags and resolves `{ deleted, reachable: true }`.
  - `invalidateCacheTagsLogged` is redeclared against the same double. See Notes.
- **`FALLBACK`** (`'en'`): the default language, per `.env-example`.
- **`beforeEach`**: calls `resetServedLanguages()` so a language switched off in one case doesn't leak into the next.
- **Test 1, "a translation write invalidates the cached product it translated"**:
  1. Creates the `en` and `it` locales and a product, then PATCHes an Italian title via `/locales/translations/product/:id` as admin.
  2. The first Italian read is `fwd=miss` and returns the translated title.
  3. The second read is a cache hit (`; hit; ttl=N`).
  4. After a second PATCH, the next read is a miss again and returns the new title.
- **`readInItalian(id)`**: helper that GETs the product with `Accept-Language: it` and returns `{ title, cache: 'MISS' | 'HIT' }`. It reads the RFC 9211 `cache-status` header.
- **Test 2, "switching a language off or on re-renders the cached products"**:
  1. Creates `it` as inactive and PATCHes a draft Italian translation through `/products/:id`.
  2. While `it` is off, reads return the fallback title `Old title`, a MISS and then a HIT.
  3. `POST /locales/it/activate` makes the next read return the draft `Cuccia` as a MISS, then a HIT.
  4. `POST /locales/it/deactivate` makes the next read return `Old title` as a MISS.

## Relationships
- `src/infrastructure/i18n/index.ts`: supplies `resetServedLanguages`, called in `beforeEach`.
- `src/infrastructure/i18n/served.ts`: the served-language list is held in process memory, so it has to be reset between cases. The test doesn't import this file directly.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds the product.
- `src/modules/locales/tests/factories.ts`: `givenLocale(code, { active? })` seeds locales.
- `tests/support/setup-test-db.ts`: `setupTestDb()` provides the test database lifecycle.
- `tests/support/http.ts`: `api()` and `authenticateAs('admin')` supply the HTTP client and the bearer token. The test imports them as `@tests/http`.
- `tests/support/api.ts`: a neighbor in the graph. The test file doesn't import it directly.

## Notes
- The real `invalidateCacheTagsLogged` calls `invalidateCacheTags` through a module-local binding that `jest.requireActual` captures before the factory runs, so overriding the export alone doesn't reach it. Without the redeclaration, writes would "succeed" against the real, unreachable Redis.
- The `jest.mock` call appears above the imports in the source. Jest hoists it regardless, so the order is deliberate but not load-bearing.
- A draft translation in an inactive language is accepted (HTTP 200) but not served. Activating or deactivating the language must also invalidate cached product responses.
- The header comment says the test follows the same shape as `locales/tests/integration/locale-cache-invalidation.test.ts`, which covers the tier-1 dictionary.

---
source: tests/integration/translation-cache-invalidation.test.ts
generated_at: 2026-12-14T15:51:57.191622+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/translation-cache-invalidation.test.ts

## Purpose
End-to-end integration test that a translation write reaches the next anonymous reader. `GET /products/:id` is cached under the `products` tag, while `PATCH /locales/translations/product/:id` (in the locales module, which doesn't import `products`) clears that tag via the registry-declared `cacheTag`. Nothing type-checks the two tags against each other, so the test drives the real app and asserts the cached response actually disappears, rather than asserting a mock was called with a string.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', …)`**: replaces the cache with an in-memory double. It keeps `responses` (key → value) and `tagged` (tag → keys). It overrides `getCacheValue`, `setCacheValue` (skips TTL <= 0, records tags), `invalidateCacheTags` (deletes tagged keys and returns `{ deleted, reachable: true }`), and `invalidateCacheTagsLogged`.
- **`FALLBACK`**: `'en'`, the default language in the suite's environments (per `.env-example`).
- **`readInItalian(id)`**: sends an anonymous `GET /products/:id` with `Accept-Language: it`. Returns `{ title, cache: 'MISS' | 'HIT' }`, derived from the `cache-status` header (`fwd=miss` means a miss).
- **Test 1, "a translation write invalidates the cached product it translated"**:
  - Seeds the `en` and `it` locales and a product, then PATCHes an Italian title as admin.
  - The first read is a miss with the Italian title, and the second is a hit.
  - After a second PATCH, the read is a miss again and returns the new title.
- **Test 2, "switching a language off or on re-renders the cached products"**:
  - Starts with `it` inactive.
  - A draft Italian translation saved via `PATCH /products/:id` returns 200, but readers still get the fallback title, which is cached (MISS then HIT).
  - `POST /locales/it/activate` makes the next read a MISS with the Italian title, then a HIT.
  - `POST /locales/it/deactivate` makes the next read a MISS with the fallback title again.
- **`beforeEach`**: calls `resetServedLanguages()`.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` sets up the test database.
- `@tests/http` (`tests/support/http.ts`) and `tests/support/api.ts`: provide `api()` for requests against the real app and `authenticateAs('admin')` for a bearer token. The import comes from `@tests/http`; `api.ts` is a graph neighbor.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds the product.
- `src/modules/locales/tests/factories.ts`: `givenLocale` seeds locales, optionally with `{ active: false }`.
- `src/infrastructure/i18n/index.ts`: `resetServedLanguages` is imported from here.
- `src/infrastructure/i18n/served.ts`: the process-memory served-language list that the reset clears. The test names no export from it directly.

## Notes
- The mock redeclares `invalidateCacheTagsLogged` on purpose. The real one calls `invalidateCacheTags` through a module-local binding captured by `jest.requireActual`, so overriding only `invalidateCacheTags` would not reach it. Without the redeclaration, writes would go to the real, unreachable Redis.
- The served-language list is process memory, so `resetServedLanguages()` runs before each test. Otherwise a test that switched `it` off would leak into the next.
- Test 2 asserts that a language switch invalidates cached products for up to an hour of TTL. It checks both the on and the off direction.
- The header comment says the test follows the same shape as `locales/tests/integration/locale-cache-invalidation.test.ts` (tier-1 dictionary), which is a sibling test and not a dependency of this file.

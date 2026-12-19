---
source: tests/integration/translation-cache-invalidation.test.ts
generated_at: 2026-12-19T12:38:26.722627+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/translation-cache-invalidation.test.ts

## Purpose
End-to-end integration test checking that translation writes and language activation changes reach the next anonymous reader of a product. `GET /products/:id` is cached under the `products` tag, and the locales module clears that tag through its registry-declared `cacheTag` without importing `products`. Nothing type-checks the two tags against each other. The test therefore asserts that the cached response actually disappears, which a unit test on `invalidateCacheTags` could not do because it would pass against a typo'd tag.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', ...)`**: replaces the cache adapter with an in-memory double. It keeps a `responses` map and a tag-to-keys `tagged` map. The double overrides `getCacheValue`, `setCacheValue` (which skips entries with `ttlSeconds <= 0`), `invalidateCacheTags`, and `invalidateCacheTagsLogged`. Everything else is spread from the real module.
- **`FALLBACK`**: the `'en'` default language.
- **`readInItalian(id)`**: helper that does `GET /products/:id` with `Accept-Language: it`. It returns `{ title, cache }`, where `cache` is `'MISS'` if the `cache-status` header contains `fwd=miss` and `'HIT'` otherwise (RFC 9211).
- **Test 1, "a translation write invalidates the cached product it translated"**:
  - An admin PATCHes `/locales/translations/product/:id` with an Italian title.
  - The first read is a miss, and the second read is a hit (`; hit; ttl=N`).
  - After a second PATCH, the read is a miss and returns the new title.
- **Test 2, "switching a language off or on re-renders the cached products"**:
  - It starts with `it` inactive and PATCHes a draft `translations.it` onto the product through `/products/:id`.
  - Italian reads return the fallback title `Old title`, first as a miss and then as a hit.
  - `POST /locales/it/activate` makes the next read a miss that returns the draft title `Cuccia`, followed by a hit.
  - `POST /locales/it/deactivate` makes the next read a miss that returns `Old title` again.
- **`beforeEach`**: calls `resetServedLanguages()`.

## Relationships
- `src/infrastructure/i18n/index.ts`: supplies `resetServedLanguages`.
- `src/infrastructure/i18n/served.ts`: the neighbor most likely to hold the in-process served-language state that `resetServedLanguages` clears. This is inferred from the comment saying the list is process memory, and the file itself does not show it.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds the product.
- `src/modules/locales/tests/factories.ts`: `givenLocale` creates locales, including inactive ones (`{ active: false }`).
- `tests/support/http.ts`: provides `api()` and `authenticateAs('admin')` (the `@tests/http` alias), used to drive the real app and get a bearer token.
- `tests/support/setup-test-db.ts`: `setupTestDb()` (the `@tests/setup-test-db` alias) sets up the test database.
- `tests/support/api.ts`: a graph neighbor, but not referenced directly in this file.

## Notes
- `invalidateCacheTagsLogged` is redeclared in the mock on purpose. The real one calls `invalidateCacheTags` through its own module-local binding, which `jest.requireActual` captured before the factory ran. Overriding only `invalidateCacheTags` would therefore not reach it, and writes would hit the real, unreachable Redis.
- The mock is declared before the imports so the cache adapter is replaced before the app loads.
- `resetServedLanguages()` runs before each test because the served-language list is process memory, and a test that switched `it` off would otherwise leak into the next.
- The tests assume `en` is the default language, as set in `.env-example`.
- The doc comment points to `locales/tests/integration/locale-cache-invalidation.test.ts`, a sibling test for the tier-1 dictionary that uses the same approach. It is referenced only in a comment and is not a graph neighbor.

---
source: tests/integration/draft-language-preview.test.ts
source_sha256: 4cd1e90a6aa0a023e6533666f4de54dc78f7794a16996baf0c6ff44ddaaf9381
context_sha256: 213f90541235e81c75697832b5644b1ebbb9ed69a32aae8c6a1933de269ebcaf
generated_at: 2026-12-14T15:37:14.045142+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/draft-language-preview.test.ts

## Purpose
Integration test suite verifying that staff can preview a draft (inactive) language's product text while no one else ever sees it. It guards a specific trap: a credential holding `display:Locale` without `display:Product` resolves to the anonymous catalogue scope, so `scopeKey` suggests it could share the visitors' Redis cache entry. The preview must bypass the cache on its own flag, in both directions (never read the shared entry, never write to it). Tests drive the real routes against an in-memory cache double.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', ...)`**: replaces the cache with an in-memory double. It keeps the real module's other exports and fakes `getCacheValue`, `setCacheValue` (TTL ≤ 0 stores nothing; entries are tagged), `invalidateCacheTags` and `invalidateCacheTagsLogged`. It also adds test-only `storedValues()` and `clearStored()`.
- **`cacheDouble`**: `jest.requireMock` handle to `storedValues`/`clearStored`. Used to assert the draft title never lands in the cache, and to empty the cache in `beforeEach`.
- **Lifecycle hooks**: `beforeAll` registers a locale-override provider backed by `localeService.readLocaleOverlay()`. `afterEach` calls `resetLocaleOverrides()`. `afterAll` unregisters the provider.
- **`givenDraftGerman(fields?)`**: seeds an active `en` locale, an inactive `de` locale, and a product titled `Dog basket` with a draft German translation (`Hundekorb` by default). It then calls `refreshLocaleOverrides()` and returns the product id.
- **`asking(language, bearer?)`**: builds `Accept-Language` and optional `Authorization` headers.
- **`READS`**: three catalogue reads (`GET /products`, `POST /products/search`, `GET /products/:id`), each with a `titleOf` extractor for its body shape. Used with `it.each`.
- **`DRAFT_TITLE` / `LIVE_TITLE`**: `Hundekorb` (preview only) and `Dog basket` (what visitors read).

## Test groups
- **Staff credential with only `display:Locale`**:
  - A canary shows that in a live language (`en`) the credential does share the visitors' cache entry (`cache-status` hit), so the suite isn't vacuous.
  - For each read, the preview returns the draft, is uncached (`Cache-Control: private, no-store`, no `cache-status`, `Content-Language: de`), and leaves the visitors' entry intact.
  - A cold cache previewed first stores nothing, so the first visitor still gets a miss.
  - Fields missing from the draft fall back to the live chain field by field.
  - A preview answers its own ETag with an empty 304 that keeps the ETag and `no-store`.
  - A visitor's ETag does not match the preview, which returns 200 with the draft body.
  - Text search (`?text=Zauberwort`) finds the product for staff but not for visitors.
  - With `Accept-Language: en, de;q=0.5` the response is the live language and not `no-store`.
- **Everyone else**: anonymous visitors and `customer` role users get the live title, a 200 and `Content-Language: en` for a `de` request. The anonymous case also uses the shared cache (`fwd=miss`).
- **The oracle**: after an admin calls `POST /locales/de/activate`, a visitor's `de` response body equals the earlier preview body, with `Content-Language: de`.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` provides the test database.
- `@tests/http` (`tests/support/http.ts`) provides `api()`, `authenticateAs` and `authenticateAsRole` for requests and logins. `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.
- `@tests/credentials` (`tests/support/credentials.ts`): `credentialHolding([...])` mints a bearer credential with specific permissions.
- `@modules/products/tests/factories`: `createProduct` builds the product.
- `@modules/locales/tests/factories`: `givenLocale` creates locales.
- `@modules/locales/repository`: used to write the draft German translation row for the product.
- `@modules/locales/services`: supplies the locale overlay data that the registered override provider reads.
- `@infrastructure/i18n` (`index.ts`, with `overrides.ts` as a graph neighbor): `registerLocaleOverrideProvider`, `refreshLocaleOverrides` and `resetLocaleOverrides` control the in-process locale overlay.

## Notes
- The `jest.mock` call precedes the imports, and its factory keeps the real cache module's other exports via `jest.requireActual`.
- The cache assertions rely on the `cache-status` header format (`fwd=miss`, `; hit; ttl=N`). The `private, no-store` assertion tells you a response bypassed the cache.
- `afterEach` resets the overrides, so each test must call `givenDraftGerman` (which refreshes them) itself.

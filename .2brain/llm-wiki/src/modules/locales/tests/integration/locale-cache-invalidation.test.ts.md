---
source: src/modules/locales/tests/integration/locale-cache-invalidation.test.ts
source_sha256: ef7a1a08896898e227d4322eec564e72da2fe50fa7274c1dd02b3d1f69bb2b93
context_sha256: 6371cfce6a5cdee6a558d6a92acfcbfa80a2ebf59d4a0e2f2c080e887e735baa
generated_at: 2026-12-14T12:55:35.776792+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/locale-cache-invalidation.test.ts

## Purpose
End-to-end integration test that an admin write in the locales module reaches the next anonymous reader. The public dictionary and manifest are cached for an hour, and the cache tag a read stores under and the tag a write clears (`locale:<code>`, `locales:manifest`) are declared separately with no type-check linking them. The test asserts that the cached response actually disappears after a write, not merely that an invalidation function was called.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', …)`**: replaces the cache adapter with an in-memory double. It keeps the Redis adapter's two-family shape (a `Map` of response keys, and a `Map` of tag → set of keys). Everything else comes from `jest.requireActual`.
  - `getCacheValue` and `setCacheValue` read and write the map. `setCacheValue` skips caching when the TTL is `<= 0`, as the real adapter does.
  - `invalidateCacheTags` deletes every key filed under the given tags and resolves `{ deleted, reachable: true }`.
  - `invalidateCacheTagsLogged` is redeclared against the double.
- **`givenPublishedLanguage(bearer)`**: registers language `pt` via `POST /locales`, then adds the entry `cart.title = "Carrinho"` to app `demo-fe` through the real admin routes.
- **`cacheStatusOf(path)`**: anonymous GET that returns the `cache-status` header.
- **Test groups:**
  - *An admin write invalidates the cached public dictionary*:
    - Reads `pt` messages (miss), reads again (hit), edits the entry, then reads again (miss with the new value).
    - Creating a language clears the cached `/locales` manifest.
  - *An edit clears only its own language*:
    - Writing to `pt` leaves the cached `es` messages and `es` row as hits. It clears the `pt` row and the manifest.
    - A path in another case (`/locales/PT/messages`) is invalidated by a write to `pt`.
  - *The cached dictionary is per app*: after a warm `?app=demo-fe` read, `?app=kiosk` is a miss and returns the kiosk dictionary.
  - *A body on a GET never reaches the cache key*: a GET with `{ app: 'kiosk' }` in its body but `?app=demo-fe` in the query returns the demo-fe dictionary. A later `?app=kiosk` read is a miss with kiosk's own content.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at module level to provide the database for the real app.
- `@tests/http` (`tests/support/http.ts`): provides `api()`, used for every request, and `authenticateAs('admin')`, which returns the `bearer` token.
- `@tests/environment` (`tests/support/environment.ts`): `setEnvironment({ NODE_LOCALE_APPS_EXTRA: 'kiosk=Kiosk' })` registers a second frontend app for the per-app tests.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.
- Exercises the real write routes in `src/modules/locales` through the app, with only the cache adapter replaced.

## Notes
- The cache is mocked rather than run against live Redis. The real `getCacheValue` resolves `undefined` on any failure, so without Redis every request would miss and the test would pass while proving nothing.
- `invalidateCacheTagsLogged` must be redeclared in the mock. The real one calls `invalidateCacheTags` through its own module-local binding, which overriding the export does not reach.
- The tests assert a proven HIT before each edit. Without it, a later MISS would prove nothing.
- Cache state is read from the `Cache-Status` header (`fwd=miss`, or `; hit; ttl=N`).
- The TTL clamp and stored envelope in the cache middleware are deliberately not stubbed. The clamp decides whether anything is cached outside production.

---
source: tests/integration/language-neutral-routes.test.ts
source_sha256: 4bba4f1259b62a16669867acb95fb7bcf499869c4b78ffb606c9e94dbb283e8f
context_sha256: 1cd73b25d4a3ca464f4601497e7675a87f98295bd0d21deb9794fc4cb6e131b6
generated_at: 2026-12-14T15:42:40.115451+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/language-neutral-routes.test.ts

## Purpose
Integration test that checks that "language-neutral" read routes answer every caller identically. `attachLocale` runs before routing and keeps its own list of paths that skip `Vary: Accept-Language` and `Content-Language`. That list must match the routes that declare `languageNeutral`. If the two disagree, a route either splits its cache by a language its body never uses, or shares an answer whose words differ.

## Key elements
- **Cache adapter mock**: replaces `getCacheValue` and `setCacheValue` from `@infrastructure/adapters/cache` with a `Map`-backed store that keeps the key-per-response contract. Entries with `ttlSeconds <= 0` are not stored. It also adds a `clearResponses` helper, which exists only on this double.
- **`LANGUAGE_NEUTRAL_READS`**: `'/config'` plus `resolveLanguageNeutralReads(enabledModules)`. This is the list the loops iterate over.
- **`asked(template)`**: maps a route template to a concrete request path and the language the answer labels itself with. `/messages` maps to `/locales/pt/messages` (labelled `pt`), `/dictionary` maps to `/locales/it/dictionary` (labelled `it`), and any other template has `{locale}` replaced with `it` and no label.
- **`HIT`**: a regex matching a `; hit; ttl=N` cache-status value.
- **"the registry and the routes agree"**:
  - Per module, compares the routes found by `languageNeutralReads(mounts)` with the module's declared `languageNeutralReads`.
  - Includes a canary that the list has more than one entry, so the loops can't pass by checking only `/config`.
  - Checks that `configRoutes.stack` has a GET `/config` route.
- **`GET %s`** (`describe.each`): after `givenLocale('pt')`, requests the path with `Accept-Language` `en` and `it`. Expects a 200, equal bodies, `content-language` equal to the label, and no `accept-language` in `Vary`.
- **`GET %s through the cache`** (`describe.each`, excluding `/config`): clears the store, makes an `en` request and then an `it` request. The first must show `fwd=miss` and the second a cache hit, and the second must carry the expected `content-language`.
- **"a refusal on a language-neutral read"**: `GET /locales/zz/dictionary` with `it` returns 404, `Content-Language: it`, `Vary` including `accept-language`, and `Cache-Control: no-store`.

## Relationships
- `@kernel/registry` (`resolveLanguageNeutralReads`) and `src/modules.ts` (`enabledModules`) supply the declared routes and the per-module `mounts` and `languageNeutralReads`.
- `src/app/config-routes.ts` supplies the `/config` router whose layers are inspected.
- `tests/support/cached-routes.ts` supplies `languageNeutralReads(mounts)`, the route-side list compared with the registry.
- `@infrastructure/adapters/cache` is partially mocked, and the mock spreads the real module.
- `tests/support/api.ts` and `tests/support/http.ts` supply `api()`, which sends requests through the real app. `tests/support/stub.ts` supplies `asStub`. `tests/support/setup-test-db.ts` supplies `setupTestDb()`.
- `@modules/locales/tests/factories` supplies `givenLocale`, which seeds the `pt` locale.
- `src/kernel/ability.ts` is a graph neighbor, but this file does not use it directly.

## Notes
- The cache double follows the approach of `locale-cache-invalidation.test.ts`. Without it, every request would miss because there is no Redis.
- The test relies on undocumented Express layer internals, which the comment says are pinned by `router-internals.test.ts`.
- The dictionary and messages routes label themselves with the language in their path, so `content-language` is `it` or `pt` rather than absent. Other neutral routes expect no `content-language` header.
- `/config` is excluded from the cache tests because it answers from the process rather than Redis.

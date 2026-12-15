---
source: src/modules/locales/tests/integration/manifest-visibility.test.ts
source_sha256: 96cf8ed3102288dfb327dd999ab6a5272a363cd376aa9500bb7824abeb7a26fb
context_sha256: 0d90db2e1fbe08cef74eb6326290ec09fb74a6e0444628f518dfc445735a1852
generated_at: 2026-12-14T12:55:47.967563+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/manifest-visibility.test.ts

## Purpose
Integration test for `GET /locales` (the locale manifest). It covers a language that has a deployed dictionary file but is switched off in the database. The manifest must report such a language as `active: false` to every caller, because a client that bundles the language itself needs that row to stop offering it. A sitemap, on a tier that has one, lists only active languages, so it omits it. The test guards against a past bug where the file-backed language came back as `active: true`.

## Key elements
- `setupTestDb()` is called at module level to prepare the test database.
- `manifestTags(bearer?)` is a local helper. It calls `GET /locales`, optionally with an `Authorization` header, and asserts a 200 status. It returns `[tag, active]` pairs from `response.body.locales`.
- Test: *lists it as off, for a visitor and for staff alike*.
  - It creates `it` with `active: false`.
  - It checks that an anonymous caller sees `['en', true]` and `['it', false]`.
  - It checks that an admin sees `['it', false]`.
- Test: *offers it again to a visitor once it is switched on*.
  - It creates `it` inactive, then POSTs `/locales/it/activate` as admin and expects 200.
  - It then expects an anonymous caller to see `['it', true]`.
- Test: *still offers a file-backed language that has no row at all*.
  - With no `it` row, the anonymous manifest still contains `['it', true]`.

## Relationships
- `../factories` provides `givenLocale(tag, { active })`, which seeds a locale row.
- `@tests/setup-test-db` provides `setupTestDb`, which sets up the DB lifecycle for the suite.
- `@tests/http` provides `api()`, the HTTP client used for requests, and `authenticateAs('admin')`, which returns a `bearer` token.
- The graph neighbor listed as `tests/support/api.ts` is not imported directly here. The file imports `api` from `@tests/http`.

## Notes
- A locale with no DB row is reported as active, but a row with `active: false` overrides that, even when the dictionary file exists.
- The first test shows that staff get no special visibility: admins also see the switched-off language as `false`.

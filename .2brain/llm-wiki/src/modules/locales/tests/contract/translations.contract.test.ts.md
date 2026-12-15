---
source: src/modules/locales/tests/contract/translations.contract.test.ts
source_sha256: 0d098c6654432fbc7761db265bccb90a6a48df86e03d5d0a6ef11969b2d5b67e
context_sha256: 855829f34ac2403e501e4a4b5580ec4b540a9995e1693a29bde88a7bfd654508
generated_at: 2026-12-14T12:54:56.204631+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/contract/translations.contract.test.ts

## Purpose
Contract tests for the `/locales/translations/:entityType/:id` endpoints, which read and write an entity's translated fields through the registered entity types. `products` is the only registered type today. These cases sit apart from the other `/locales` contract suites (languages, dictionary), so removing the shop means deleting this file and nothing else.

## Key elements
- `setupTestDb()` is called at module level to give the suite a test database.
- `describe('GET & PATCH ...')` has these cases:
  - GET on a product with no translation rows returns 200, `translations: []` and `source.fields` equal to the product's fields (`{ title: 'Cozy Bed' }`).
  - PATCH upserts a locale (`pt`, origin `human`) and returns it with `outdated: false`.
  - PATCH returns 422 when a locale entry has no `origin`, because a merge patch has no default to apply.
  - PATCH with a stale `If-Match` returns 412 and stores nothing. The tag is read first, then a product price edit through `/products/:id` moves it.
  - An unregistered `entityType` (`bogus`) returns 404.
  - `constructor`, `toString` and `__proto__` as `entityType` return 404, since an inherited property is not a registered type.
  - PATCH returns 422 for the default language `en`, whether the slot is `null` or an entry.
- `describe('PUT ...')` has these cases:
  - PUT replaces the whole set. A locale the body doesn't name (`de`) is deleted, leaving only `pt`.
  - PUT with no `origin` stores `origin: 'human'`. PUT therefore defaults `origin`, unlike PATCH.
  - PUT that names the default language `en` returns 422.

## Relationships
- `./support` provides `createLanguage(bearer, overrides?)`, used to register `pt` and `de` before translations are written.
- `@modules/products/tests/factories` provides `createProduct`, which creates the entity under translation, with optional `title` or `price`.
- `@tests/http` provides `api()` (the HTTP client) and `authenticateAs('admin')` (returns the `bearer` token).
- `@tests/setup-test-db` provides `setupTestDb`.
- `@tests/contract` is imported only for its side effects. Presumably this sets up the contract-test environment, and the test names say responses are checked "matching the spec".
- `tests/support/api.ts` is a graph neighbor, but the file doesn't import it directly.

## Notes
- Every request is made as an admin.
- The entity tag (ETag) is shared between the translations endpoint and the entity's own endpoint, so editing the product invalidates a previously read translations tag.
- PATCH and PUT differ on `origin`. PATCH requires it, and PUT defaults it to `human`.

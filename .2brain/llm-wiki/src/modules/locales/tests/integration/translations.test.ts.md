---
source: src/modules/locales/tests/integration/translations.test.ts
source_sha256: 3987b056bca7d4c0f6e9d4800f35a88bbef038240077bb929ad1d6a196ebfc77
context_sha256: 1850dd2f48361574fceccae2212a43d9406c09116754471110a2f6b9c8b0c218
generated_at: 2026-12-14T12:56:24.205219+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/translations.test.ts

## Purpose
Integration tests, run against a real Mongo database, for the locales service's translator-facing API: `localeService.getEntityTranslations` and `localeService.updateEntityTranslations`. They cover the registry lookup, the `locales` collection check, the digest computed from the entity's own text, and default-language handling.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`beforeAll` / `afterAll`**: `beforeAll` injects the real translatable targets with `localeService.setTranslatables(resolveTranslatables(enabledModules))`. `afterAll` resets them to `{}`.
- **`FALLBACK = 'en'`**: the default language. A `beforeEach` registers it via `givenLocale(FALLBACK)` before every case.
- **`leftoverDefaultRow(id, fields)`**: writes a default-language row straight through `translationRepository.upsertEntityLocale`. This simulates data left by an old write or a changed fallback locale, which the service itself refuses to write.
- **`describe('getEntityTranslations')`** checks that:
  - an unregistered `entityType` returns 404;
  - the entity's own text comes back as `source`, with a digest from `deriveSourceDigest`, and an entity with no rows gets an empty list;
  - a missing entity returns 404;
  - rows are sorted by locale and exclude the default language;
  - a row is flagged `outdated` only after the entity's text changes.
- **`describe('updateEntityTranslations')`** checks that:
  - an unregistered type returns 404, an unknown locale returns 422, and a missing entity returns 404 with no rows written;
  - a malformed entity id rejects before anything is written;
  - a failing `markEdited` (the tag bump) leaves no row written, because both share one transaction;
  - inactive (draft) locales accept content and the editor lists them;
  - draft text is not served by `resolveEntityFields` and not found by `findEntityIdsByFieldMatch`, unless a preview names that exact draft tag;
  - a draft tag whose language row was deleted serves nothing;
  - text is served again once the language is set active.

## Relationships
- `@kernel/registry` (`resolveTranslatables`) and `src/modules.ts` (`enabledModules`) supply the real registered translatable targets, such as `product`.
- `locales/services` provides `localeService`, the unit under test.
- `locales/repository` provides `translationRepository`, `localeRepository` and `deriveSourceDigest`. The tests use them for direct writes, reads, and digest expectations.
- `locales/model` provides `localeModel`, used to delete a language row directly and bypass the cascade.
- `locales/tests/factories` provides `givenLocale`, which creates locales (optionally `active: false`).
- `products/tests/factories` provides `createProduct`, `readProduct` and `saveProduct`, used to build and edit the entity under translation.
- `tests/support/setup-test-db` provides the DB lifecycle through `setupTestDb`.

## Notes
- Products' own registered target is used deliberately. Importing the products repository from a locales test would create the hidden cross-module coupling that `tests/cross-cutting/translatable-targets.test.ts` guards against.
- The test for a malformed id expects a thrown error (a `BSONError` from `target.revisionOf`) rather than an error result. The property being tested is ordering: rejection happens before any row is written.
- The transaction-rollback test temporarily replaces the product target with a failing `markEdited`, then restores the real targets at the end of the test.
- Tests assume `en` is the default language in every environment, per `.env-example`.

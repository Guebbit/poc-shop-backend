---
source: src/modules/products/tests/integration/translation-search.test.ts
source_sha256: 8cbcdacbcf8589367b7c507479a99950752a14e301fb1602d203213a60d685eb
context_sha256: 83b7a5ba88744c3d32bede460301e3766539da2639aa0a43c7dc46ec8fe42859
generated_at: 2026-12-14T13:57:22.102537+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/translation-search.test.ts

## Purpose
Integration test verifying that the product list's free-text search (`text=`) and the `title=` filter follow the caller's locale. A translated word reaches the product, an own-column match still works, and the two results are unioned. It is the products counterpart to the notes translations test (`src/modules/notes/tests/integration/translations.test.ts`).

## Key elements
- **`beforeAll` / `afterAll`**: register translatable fields on `localeService` via `resolveTranslatables(enabledModules)`, then reset them to `{}` after the suite.
- **`givenTranslation(productId, locale, title)`**: local helper that calls `localeService.updateEntityTranslations('product', ...)` to store a translated `title`.
- **Test cases** (all `GET /products` with an `Accept-Language: it` header):
  - Finds a product by an Italian translation (`cuccia`) that is absent from its own column.
  - Still finds a product by its own column when it has no translation row.
  - Unions rather than intersects: a product whose own title is "Cuccia" and a product translated to "Cuccia" both return.
  - Excludes products that don't match the term (the "Cat Tower" product is not returned).
  - The `title=` filter unions the same way `text=` does.

## Relationships
- `@tests/contract` is imported for its side effects.
- `setupTestDb()` from `tests/support/setup-test-db.ts` provides per-suite database setup.
- `api()` from `tests/support/http.ts` makes the HTTP calls to the app.
- `localeService` from `src/modules/locales` stores translations and has its translatables configured.
- `resolveTranslatables` from `src/kernel/registry.ts` is given `enabledModules` from `src/modules.ts` to build the translatables map.
- `givenLocale` from `src/modules/locales/tests/factories.ts` creates the `it` locale.
- `createProduct` from `src/modules/products/tests/factories.ts` creates the product fixtures.

## Notes
- The translatables map must be set in `beforeAll`. It is cleared in `afterAll` so the configuration doesn't leak into other suites.
- The second test doesn't call `givenLocale('it')`. It only checks that the own-column fallback still works when the request sends `Accept-Language: it`.
- The union test uses `toSorted()` to compare ids without depending on result order.

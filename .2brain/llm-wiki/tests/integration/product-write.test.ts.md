---
source: tests/integration/product-write.test.ts
source_sha256: 035f49795af1bbd9e0524d80ba408cad4dcd56cb400d1f79cbdc54058b6faeef
context_sha256: 5de5b9f84a9284a4c99f8e2b7811b7b5bd6778a481da1c7467756cd951fd5447
generated_at: 2026-12-14T15:47:06.576306+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/product-write.test.ts

## Purpose
Integration test for the multilingual write surface of `productService.create` and `productService.updateById`. It runs against a real database and a real translation port. It sits at the top level of `tests/` rather than inside either module's own `tests/` because it crosses modules: the trigger is in `products`, while the translation rows and the locale-existence check live in `src/modules/locales/repository.ts`. The wiring half (a write calls the port) and the storage half (the port's own collection) are tested separately in each module's own `tests/integration/` using fakes. This file covers only the real-database, both-sides case.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`beforeAll(registerModules([localesModule, productsModule]))`**: registers both modules so locales' `onRegistered` resolves `translatables` from products' manifest. This installs the translation port that `products` writes through.
- **`beforeEach` → `givenLocale('en')`**: the default language (`en`) is registered and active in every case.
- **`describe('productService.create')`**:
  - Writes the product's own text plus one translation row per non-default language. The row's `sourceDigest` matches `deriveSourceDigest` of the title and description.
  - Creates a product with no translations, leaving no rows.
  - Rejects the default language as a translation (error field `translations.en`) and writes nothing.
  - Rejects an unregistered locale (error field `translations.xx`) and writes nothing.
- **`describe('productService.updateById')`**:
  - A single PATCH that edits the title and deletes a translation (`it: null`) applies both or neither.
  - Rejects `translations: { en: null }`, leaving the product and all rows untouched.
  - Digest stamping: rows written beside a new title get the new digest, and untouched rows keep their old (outdated) digest.
  - A row whose text is re-sent unchanged beside a new title keeps its old digest.
  - `description: null` clears the description.
  - A PATCH with no `translations` leaves existing rows alone.

## Relationships
- `src/kernel/registry.ts` (`registerModules`) with `src/modules/locales/module.ts` and `src/modules/products/module.ts`: wires the translation port.
- `src/modules/products/index.ts` (`productService`, `ProductDocument`): the system under test. Its `zodProductCreateSchema` is used to build create inputs.
- `src/modules/products/tests/factories.ts` (`createProduct`, `readProduct`): seed and read back product rows.
- `src/modules/locales/repository.ts` (`translationRepository`, `deriveSourceDigest`): used to seed, inspect and assert on translation rows and digests.
- `src/modules/locales/tests/factories.ts` (`givenLocale`): registers active locales.
- `src/infrastructure/persistence/create-repository.ts` (`UNSCOPED`): passed as the scope argument when counting products before and after rejected writes.
- `tests/support/setup-test-db.ts` and `tests/support/callers.ts` (`testCallerContext`): the DB lifecycle helper and the caller context passed to service calls.

## Notes
- The default language is the product's own text and is never stored as a translation row. Supplying it in `translations` (including as `null`) is rejected.
- Rejection tests check atomicity by comparing product counts before and after the call (create) or by re-reading the product and rows (update).
- `en` is assumed to be the default language in every environment, per `.env-example`.
- Results are narrowed by casting `result` to `{ data: ProductDocument }` after asserting `success`.

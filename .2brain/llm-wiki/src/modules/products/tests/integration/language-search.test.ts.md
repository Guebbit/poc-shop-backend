---
source: src/modules/products/tests/integration/language-search.test.ts
source_sha256: 7cbf34ac8aead7dda7f6611e478b09eeea7ac820a31ef78980f6e625ea2af096
context_sha256: e420e5da4b00d008d06ce60a03513b123d53a23382f838beb06c5bc5a803289e
generated_at: 2026-12-14T13:55:59.900492+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/language-search.test.ts

## Purpose
Integration test showing that the product list (`GET /products`) can find a product by its translated word in the language the request selects via `Accept-Language`. It covers a language that exists only as database rows (a locale created at runtime, not a built-in one). The module doc says this is the shop's own entity applying a rule proven on the note in `language-negotiation.test.ts`.

## Key elements
- **Setup (`beforeAll`)**: gives `localeService` the translatable definitions from `resolveTranslatables(enabledModules)`. It also registers a locale-override provider that returns `localeService.readLocaleOverlay()`.
- **Teardown**: `afterEach` calls `resetLocaleOverrides()`. `afterAll` clears the translatables (`{}`) and unregisters the provider (`undefined`).
- **`setupTestDb()`**: called at module level to set up the test database.
- **Single test, "finds a product by the word it has in that language"**:
  1. Creates the `es` locale with `givenLocale('es')`.
  2. Creates a product titled "Lamp" with `createProduct`.
  3. Stores a Spanish `title` of "Lámpara" through `localeService.updateEntityTranslations('product', id, ...)`.
  4. Calls `refreshLocaleOverrides()`.
  5. Requests `GET /products?text=lámpara` with `Accept-Language: es`.
  6. Expects a 200 response whose item ids equal exactly `[product._id]`.

## Relationships
- `@tests/contract` is imported for its side effects. `@tests/setup-test-db` and `@tests/http` (`api()`) provide DB setup and the HTTP client. These correspond to `tests/support/contract.ts`, `setup-test-db.ts` and `http.ts`.
- `src/modules/locales/index.ts` supplies `localeService`. `src/modules/locales/tests/factories.ts` supplies `givenLocale`.
- `src/modules/products/tests/factories.ts` supplies `createProduct`.
- `src/kernel/registry.ts` supplies `resolveTranslatables`. `src/modules.ts` supplies `enabledModules`, which is imported by a relative path.
- `src/infrastructure/i18n` supplies `refreshLocaleOverrides`, `registerLocaleOverrideProvider` and `resetLocaleOverrides`. These manage the override layer that the search uses.

## Notes
- The locale override state is global. The file resets it after each test and unregisters the provider after all tests, so other suites aren't affected.
- The test calls `refreshLocaleOverrides()` after saving translations. Without it, the in-memory overrides would presumably not include the new rows.
- The search term is lowercase and accented (`lámpara`), while the stored value is `Lámpara`. The test therefore also exercises case-insensitive matching.

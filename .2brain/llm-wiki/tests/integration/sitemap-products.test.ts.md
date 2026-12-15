---
source: tests/integration/sitemap-products.test.ts
source_sha256: 37efc4e134d9e410c271bb9dfad09a664e930015c38ea292618d747b0be534e2
context_sha256: 14fe979a810aa616e0897e6fb758d4c0efae3e6efc2afb2502e9e1d750576b56
generated_at: 2026-12-14T15:50:25.435276+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/sitemap-products.test.ts

## Purpose
Integration tests for the sitemap on the tier that includes the shop catalogue. They check what the whole sitemap lists (static pages, public products, published notes) and how a product's `lastmod` changes. The half of the sitemap tests that every tier has lives in `tests/integration/sitemap-languages.test.ts`. The file sits in `tests/integration` rather than in a module because it needs `sitemap`, `notes`, `products`, `inventory` and `locales` together, and none of those modules depends on all the others.

## Key elements
- **`beforeEach` setup**: calls `resetServedLanguages()` (served languages are process memory and would leak between cases), then `resetDomainEvents()`, then `registerModules(enabledModules)`. `setupTestDb()` is called at the top level.
- **`FRONTEND`**: the origin the test environment uses for links, `http://localhost:8080`.
- **`entriesOf(path)`**: GETs a sitemap file, asserts status 200 and parses it with `parseSitemap`, which fails on malformed XML.
- **`filesOf()`**: GETs `/sitemap/index.xml`, parses it with `parseSitemapIndex` and returns the pathnames of the listed files.
- **`lastmodOf()`**: returns the first `lastmod` of `/sitemap/products-1.xml` as a timestamp.
- **`describe('the whole sitemap with the catalogue')`**:
  - Creates an active product, an inactive product, a published note and a draft note.
  - Expects the index to list exactly `notes-1`, `pages-1` and `products-1`.
  - Expects the listed URLs to be the static pages (`STATIC_PAGES`), the active product and the published note, each under both `en` and `it`, with no duplicates.
  - Expects no products file when the catalogue is empty.
- **`describe('GET /sitemap/products-{page}.xml')`**:
  - A public product is listed once per language. Each entry has `lastmod` and alternate links for `en`, `it` and `x-default` (pointing to `en`).
  - Receiving stock through `inventoryService.receive` leaves `lastmod` unchanged.
  - Editing a translation through `localeService.updateEntityTranslations` moves `lastmod` forward.

## Relationships
- **`@modules/products/tests/factories`, `@modules/notes/tests/factories`, `@modules/locales/tests/factories`**: supply `createProduct`, `createNote` and `givenLocale` to seed data.
- **`@modules/inventory`** (`inventoryService`): used to change stock in the `lastmod` test.
- **`@modules/locales`** (`localeService`): used to edit a product translation.
- **`@infrastructure/i18n`**: `refreshLocaleOverrides` reloads locale overrides after the `it` locale is created. `resetServedLanguages` clears the served-language state between tests.
- **`@kernel/registry` and `@kernel/events`**: `registerModules` wires up the modules, and `resetDomainEvents` clears events for each case.
- **`src/modules.ts`** (`enabledModules`): the module list that gets registered.
- **`src/modules/sitemap/config.ts`** (`STATIC_PAGES`): the expected static page paths.
- **`@types`** (`NoteStatus`): used to mark a note as published.
- **`@tests/setup-test-db`, `@tests/http`, `@tests/callers`**: provide the test database, the `api()` HTTP client and `testCallerContext`.

## Notes
- The `lastmod` tests use `setTimeout(20)` so a later `updatedAt` cannot land in the same millisecond as the earlier one.
- The `it` locale is only created in the translation test. In the other tests, both `en` and `it` URLs are expected without calling `givenLocale`.
- `STATIC_PAGES` and `enabledModules` are imported by relative path (`../../src/...`), not through aliases.

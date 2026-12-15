---
source: src/modules/products/tests/integration/sitemap.test.ts
source_sha256: 08d9d34bb94318e0ec0379824dc9ca6dc2b11cafef0aa07519c64d8bc20d65d9
context_sha256: 9d09513f3748fdf50cd976355e611faa1fa872a1e2eef152296998c07dcd91a2
generated_at: 2026-12-14T13:57:06.890672+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/sitemap.test.ts

## Purpose
Integration tests for `productsSitemapSource`, which supplies the products module's entries to the sitemap: the public catalogue, with each product listed at its own page. The tests run against a real test database. The sitemap's own files have their own tests, so this file covers only the source.

## Key elements
- `setupTestDb()` is called at module level to set up the test database.
- Test "lists a public product at its page, dated by its updatedAt":
  - It creates one product and calls `page(1, 10)`.
  - It expects `path` to be `products/<id>` and `lastmod` to equal the stored product's `updatedAt`.
  - It expects `count()` to be 1.
- Test "leaves out a hidden product and a soft-deleted one":
  - It creates one normal product, one with `active: false`, and one with `deletedAt` set.
  - Only the normal product is expected in `count()` (1) and in `page(1, 10)`.
- Test "cuts the catalogue into runs of the size asked, oldest id first":
  - It creates 3 products.
  - `page(1, 2)` and `page(2, 2)` must return 2 and 1 entries.
  - Concatenated, the entries must match the ids sorted ascending, as `products/<id>` paths.

## Relationships
- `src/modules/products/sitemap.ts` is the code under test. It exports `productsSitemapSource`, whose `page(pageNumber, size)` and `count()` methods are called here.
- `src/modules/products/tests/factories.ts` provides `createProduct(overrides?)`, which creates products with overrides such as `active` and `deletedAt`. It also provides `readProduct(id)`, which reads back the stored document so its `updatedAt` can be compared.
- `tests/support/setup-test-db.ts` is imported as `@tests/setup-test-db`. It provides `setupTestDb`, which prepares the database for these tests.

## Notes
- Pages are 1-indexed, as `page(1, …)` is the first page.
- Ordering is checked against `ids.toSorted()`, a lexicographic sort of the string ids. The test treats this as the "oldest id first" order.
- A product is excluded from the sitemap if it is inactive (`active: false`) or soft-deleted (`deletedAt` set).

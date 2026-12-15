---
source: src/modules/products/sitemap.ts
source_sha256: b9a08e637b7e1acf0d585a81a055bf07352bba855ffc7a4a384db15ac3cd4a5d
context_sha256: abd7f9dfb4658d611efd7fe340d36ef2f3fa0f96b0e03d1c5c4b866d0107928c
generated_at: 2026-12-14T13:54:37.285594+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/sitemap.ts

## Purpose
Defines the `products` sitemap source: the products a search engine may find, meaning the public catalogue (active and not deleted), each listed at its product page path. It supplies the kernel's sitemap machinery with a count and a paged list of entries.

## Key elements
- `productsSitemapSource` (exported, typed `SitemapSource` from `@kernel/registry`):
  - `count`: `countListed` from the lookups service.
  - `page(page, size)`: calls `listPublicPage(page, size)` and maps each row `{ id, updatedAt }` to `{ path: productPagePath(id), lastmod: updatedAt }`.

## Relationships
- `src/kernel/registry.ts`: provides the `SitemapSource` type this file implements. This file only imports the type.
- `src/modules/products/config.ts`: provides `productPagePath`, which turns a product id into its page path.
- `src/modules/products/services/lookups.ts`: provides `countListed` and `listPublicPage`, which decide which products are public and in what order they come.
- `src/modules/products/module.ts` and `src/modules/products/tests/integration/sitemap.test.ts` are graph neighbors. The file content shows no direct interaction with either.

## Notes
- Entries are ordered oldest id first and dated by `updatedAt`.
- `updatedAt` also moves on a translation edit. A sale does not move it, because stock lives in the `inventory` module.
- Further documentation is referenced at `docs/modules/products.md#the-sitemap`.

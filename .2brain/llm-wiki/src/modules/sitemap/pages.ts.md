---
source: src/modules/sitemap/pages.ts
source_sha256: 0962fda7eca14c1a066bf5f0d5cd6abee2135495bd1f61df74084a05e149a3de
context_sha256: 50b4b503b7dbc19256976dd9423a1431aae2f493dee419c72a108a0c73676822
generated_at: 2026-12-14T14:17:23.697969+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/pages.ts

## Purpose
Defines the sitemap's own `pages` source: the home page and the static public pages of the paired frontend that take no id. It is the one sitemap source that needs no other module's data, since everything it lists comes from a static list in config.

## Key elements
- `pagesSitemapSource` (exported, typed `SitemapSource`): the `pages` source.
  - `count()` resolves to `STATIC_PAGES.length`.
  - `page(page, size)` resolves to a 1-indexed slice of `STATIC_PAGES`, `(page - 1) * size` to `page * size`. Each entry is mapped to `{ path }`.

## Relationships
- `src/kernel/registry.ts`: provides the `SitemapSource` type this export implements, imported as a type only.
- `src/modules/sitemap/config.ts`: provides `STATIC_PAGES`, the only data this source reads.
- `src/modules/sitemap/module.ts`: a graph neighbor. Nothing in this file refers to it, so the registration of this source is not visible here.

## Notes
- Entries carry no `lastmod`, because nothing dates these pages.
- Both methods return already-resolved promises, since the data is in memory.
- Page numbers start at 1.
- Further documentation is referenced at `docs/modules/sitemap.md#the-files`.

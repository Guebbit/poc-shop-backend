---
source: src/modules/sitemap/openapi.yaml
source_sha256: 9cd3ad7d8c3bf51fce13df6f332a5a915ab74fc1793579693ce9826815345cf6
context_sha256: f645a7c07a61c226660fc665ad73319ce2417ded330a745ecb91422d08f1b075
generated_at: 2026-12-14T14:17:19.703194+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (version `0.1.0`) for the sitemap module. It describes the two public endpoints that serve sitemap files to search engines. It files them under a single `Sitemap` tag, in the `Catalogue` family.

## Key elements
- **Tag `Sitemap`** (`x-family: Catalogue`): "The public pages, as sitemap files for search engines."
- **`GET /sitemap/index.xml`** (`getSitemapIndex`): the sitemap index.
  - It is always an index, so the address the frontend names for search engines stays stable as pages grow.
  - It lists one `{source}-{page}.xml` per run of each source that has pages.
  - It is public (`security: []`), built from the live sources on each request, and returns `Cache-Control: public, max-age=3600`.
- **`GET /sitemap/{source}-{page}.xml`** (`getSitemapSource`): one run of one source.
  - Sources are `pages` (home plus static pages) or the pages a module with public pages lists. Examples given are notes (published notes) and the shop (products).
  - Each entry is dated by its record's last change, and prose pages are undated.
  - It emits one `url` per active language, each with `xhtml:link` alternates for every language plus `x-default`.
  - A run holds as many pages as keep the file at or under 50,000 `url` entries.
  - Path parameters: `source` (string, `^[a-z]{1,32}$`, max length 32) and `page` (integer, minimum 1). Both are as the index lists them.
  - Responses: `200` XML with the same `Cache-Control` header, and `404` for a source or number the index doesn't list.
- **`components.schemas.SitemapDocument`**: a plain `string` standing for a sitemaps.org 0.9 file, either an `urlset` or a `sitemapindex`. It is served as `application/xml`, not JSON.

## Relationships
- `src/modules/sitemap/module.ts` is the module this contract describes. The spec is its contract, and the implementation presumably lives there.

## Notes
- Both operations return XML, so clients and codegen shouldn't expect a JSON body.
- The `404` response is a `$ref` to a shared `NotFound` response defined in a root contract file outside this module.
- The index and the source files are cacheable for an hour, so changes to sources may take up to that long to show up.
- The page number is 1-based.

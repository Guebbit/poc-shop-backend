---
source: src/modules/sitemap/openapi.yaml
source_sha256: 9cd3ad7d8c3bf51fce13df6f332a5a915ab74fc1793579693ce9826815345cf6
context_sha256: 2a88736e3f167c159c4f844ecb84b950245555befd2e88bf24e18c9e7663c3bc
generated_at: 2026-12-19T12:12:52.488415+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (version `0.1.0`) for the sitemap module. It describes two public endpoints that serve sitemap XML for search engines, and it declares the `Sitemap` tag (family `Catalogue`) that the module's operations use.

## Key elements
- **`GET /sitemap/index.xml`** (`getSitemapIndex`): the sitemap index. It lists one `{source}-{page}.xml` file per run of each source that has pages. It is always an index, so the address the frontend names for search engines never changes as pages grow. It is public (`security: []`), built from live sources on each request, and sent with `Cache-Control: public, max-age=3600`.
- **`GET /sitemap/{source}-{page}.xml`** (`getSitemapSource`): one run of one source's pages. It is also public and cacheable for an hour.
  - `source` is a path parameter: 1–32 lowercase letters, matching `^[a-z]{1,32}$`.
  - `page` is a path parameter: an integer of at least 1, giving the 1-based file number.
  - Sources are `pages` (the home page and static pages) or any module with public pages (for example notes lists published notes, and the shop adds products).
  - Each entry is dated by its record's last change. Prose pages have no date.
  - Each entry has one `url` per active language, with `xhtml:link` alternates for every language plus `x-default`.
  - A run holds as many pages as keep the file at or under 50,000 `url` entries.
  - A source or number the index does not list returns `404`.
- **`SitemapDocument`** (schema): a plain `string` representing a sitemaps.org 0.9 file, either a `urlset` or a `sitemapindex`. It is served as `application/xml`, not JSON.

## Relationships
- `shared/contracts/openapi.root.yaml`: the `404` response on the source endpoint is a `$ref` to `components/responses/NotFound` in this root contract.

## Notes
- Both endpoints return XML, so clients and tooling should not expect JSON bodies for `200` responses.
- The `source` and `page` values are only valid if the index lists them. Clients should discover files through the index rather than constructing them.

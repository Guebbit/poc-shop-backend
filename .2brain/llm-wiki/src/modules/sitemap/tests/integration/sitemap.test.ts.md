---
source: src/modules/sitemap/tests/integration/sitemap.test.ts
source_sha256: 4013993a4f5df39efcdf7c2a5aaeaaebe9ba68ed6d77bf7ff9bfebd18ca0a629
context_sha256: 7dbeded98695aeaa62da29cf95755495a39d495ff5b6569f54dba672b5f2ba66
generated_at: 2026-12-14T14:18:10.981887+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/tests/integration/sitemap.test.ts

## Purpose
HTTP-level integration test for the sitemap module. It runs with the real modules registered, and swaps in fixture sources where the case concerns the sitemap files themselves rather than any module's pages. It covers the index, the files the index names, one entry per language with alternates, `lastmod`, splitting at the file limit, and 404s for files the index doesn't list. What each module lists is left to that module's own tests.

## Key elements
- `setupTestDb()` and a `beforeEach` that calls `resetServedLanguages()`, `resetDomainEvents()` and `registerModules(enabledModules)`. The reset keeps the process-memory served-language list from leaking between cases.
- `FRONTEND` (`http://localhost:8080`) and `API_ORIGIN` (`http://localhost:3000`): expected origins for page links and for the index's file URLs.
- `CHANGED`: a fixed date used as the fixture `lastmod`.
- `listing(prefix, total)`: builds a fixture `SitemapSource` with `count()` and a paginated `page(page, size)`. Its entries are paths like `prefix/n`, each carrying `CHANGED`.
- `entriesOf(path)`: GETs a sitemap file, asserts status 200 and parses it with `parseSitemap`, which fails on malformed XML.
- `filesOf()`: GETs `/sitemap/index.xml`, asserts 200, parses it with `parseSitemapIndex` and returns the file URLs.
- Test groups:
  - `GET /sitemap/index.xml`:
    - one file per source, sorted alphabetically, with an `application/xml` content type and `Cache-Control: public, max-age=3600`;
    - sources that list nothing are omitted;
    - a second file appears once a source passes the limit.
  - `GET /sitemap/pages-{page}.xml`: lists the home page and every `STATIC_PAGES` entry once per active language (`en`, `it`), with alternates plus `x-default` (pointing to `en`) and no `lastmod`.
  - `GET /sitemap/{source}-{page}.xml`:
    - one entry per language, with alternates and the source's `lastmod`;
    - splitting at the limit, counting each language;
    - 404s for unlisted page numbers (`2`, `0`, `01`, `abc`, `-1`, an oversized number), for unregistered or malformed source names (`unknown`, `constructor`, `Blog`, `blog2`, `bl-og`, a 33-character name), and for a source that lists nothing.

## Relationships
- `tests/support/setup-test-db.ts`, `tests/support/http.ts` and `tests/support/environment.ts` supply `setupTestDb`, `api` (the HTTP client) and `withEnvironmentOverrides`. The overrides set `NODE_SITEMAP_URL_LIMIT`.
- `src/modules/sitemap/service.ts` supplies `sitemapService`, whose `setSources(...)` injects the fixture sources.
- `src/modules/sitemap/config.ts` supplies `STATIC_PAGES`, used to compute the expected page count.
- `src/modules.ts` supplies `enabledModules`, and `src/kernel/registry.ts` supplies `registerModules` and the `SitemapSource` type. Together they register the real modules before each test.
- `src/kernel/events.ts` supplies `resetDomainEvents`.
- `src/infrastructure/i18n/index.ts` supplies `resetServedLanguages`.
- `src/infrastructure/i18n/served.ts` isn't imported here, but it is presumably where the served-language state being reset lives.

## Notes
- The limit tests rely on there being two languages. With `NODE_SITEMAP_URL_LIMIT=4`, a file holds two pages. Three pages then need two files, and five need three, with entry counts of 4, 4 and 2.
- Page numbers must be canonical. `01`, `0`, `-1` and oversized values return 404 rather than being coerced.
- Spec reference: `docs/modules/sitemap.md#the-files`.

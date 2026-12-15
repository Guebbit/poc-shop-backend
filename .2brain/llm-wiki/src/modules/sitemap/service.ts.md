---
source: src/modules/sitemap/service.ts
source_sha256: 6c986a3de4827e66f66fd2374f3573a932854c7dc62976d3f65990ad0229d10e
context_sha256: 6a14cfdf906efb65a2a0c42475ce0c7017853ba366e2bdde7b26d9e35ce52c04
generated_at: 2026-12-14T14:17:46.653951+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/service.ts

## Purpose
Implements the sitemap's read side: which sitemap files exist and what each one lists. Each page becomes one `<url>` per served language, with alternates for every language plus `x-default` (Google's localised-sitemap form). Entries come from sources that other modules register (`AppModule.sitemapSources`), so this module imports none of them. Nothing is stored; every call reads the live sources, which is why the HTTP layer may cache.

## Key elements
- `sitemapService.setSources(registry)` replaces the module-level `sources` record. It is called once at boot, and tests call it again to install a fixture.
- `sitemapService.listFiles()` returns the absolute file addresses for the index, in the form `<NODE_URL>/sitemap/<name>-<n>.xml`.
  - It emits one address per run of each source, with sources sorted alphabetically.
  - Sources with no pages are omitted.
  - It calls `count()` on all sources in parallel.
- `sitemapService.listSource(name, page)` returns the `SitemapItemLoose[]` for one 1-based file, or `null` if the source doesn't exist, the page is past the last, or the page is empty.
- `servedLanguages()` (internal) returns the sorted served locale tags from `listServedLocales()`. The fallback, which `x-default` points at, is the default locale if it is served, otherwise the first served tag.
- `pageAddress(language, path)` (internal) builds `NODE_FRONTEND_URL/<lang>[/<path>]`. An empty path is the home page.
- `entriesFor(languages, path, lastmod?)` (internal) produces one entry per language. Each entry carries the shared `links` alternates and an ISO `lastmod` when one is known.
- `pagesPerFile(languageCount)` (internal) is `max(1, floor(NODE_SITEMAP_URL_LIMIT / languageCount))`, so a file never exceeds the URL limit however many languages are served.

## Relationships
- `src/infrastructure/http/config.ts`: `siteConfig()` supplies `NODE_FRONTEND_URL` (page addresses) and `NODE_URL` (file addresses, trailing slashes stripped).
- `src/infrastructure/i18n/index.ts`: supplies `listServedLocales` and `getDefaultLocale`. This is the same list that language negotiation uses.
- `src/kernel/registry.ts`: defines the `SitemapSource` type (`count()`, `page(page, size)`) that this file consumes. The `resolveSitemapSources` registry it builds is what `setSources` receives.
- `src/modules/sitemap/config.ts`: `sitemapConfig().NODE_SITEMAP_URL_LIMIT` sets the per-file URL ceiling.
- `src/modules/sitemap/controllers/get-sitemap-index.ts` and `src/modules/sitemap/controllers/get-sitemap-source.ts` are the HTTP entry points for `listFiles` and `listSource`.
- `src/modules/sitemap/module.ts` and `src/modules/sitemap/index.ts` wire the module. `src/modules/sitemap/tests/integration/sitemap.test.ts` exercises the service, presumably through `setSources` fixtures.

## Notes
- `listSource` checks `Object.hasOwn(sources, name)` because the name comes from the URL. This stops names like `constructor` from resolving to a source.
- `listSource` calls `count()` before `page()`, so a page number beyond the last returns `null` without reaching the source's page query. The `skip` value is bounded by what the source holds, not by the caller's input.
- `pageAddress` deliberately does not use `frontendLink`, which substitutes the fallback for a language the API doesn't serve. Here each language keeps its own address.
- `x-default` falls back to the first served language when the default isn't served, because a hreflang target must be a page the same sitemap lists.
- A deployment without a `locales` module serves the deployed dictionaries plus the fallback language, so the sitemap does not depend on that module.

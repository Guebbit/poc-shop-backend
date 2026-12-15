---
source: src/modules/sitemap/controllers/get-sitemap-source.ts
generated_at: 2026-12-14T14:16:49.342559+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/controllers/get-sitemap-source.ts

## Purpose
Express handler for `GET /sitemap/{source}-{page}.xml`. It serves one numbered file of the pages that a single module lists, as a sitemap XML document. Names that don't match what the sitemap index would list are answered with a 404.

## Key elements
- `getSitemapSource(request, response)` — the exported controller. It reads `source` and `page` from `request.params`, validates them, asks the sitemap service for that source's entries, and writes the result as XML.
- `SOURCE_NAME` — regex `^[a-z]{1,32}$`. The source is 1–32 lowercase letters, so the address splits unambiguously at its single hyphen. The comment ties this to how `AppModule.sitemapSources` keys sources.
- `PAGE_NUMBER` — regex `^[1-9]\d*$`. The page must be a positive whole number with no sign or padding, matching how the index writes file numbers.

## Relationships
- `src/modules/sitemap/routes.ts` — the route module that mounts this handler.
- `src/modules/sitemap/service.ts` — `sitemapService.listSource(source, page)` supplies the entries. A falsy result becomes a 404.
- `src/modules/sitemap/controllers/send-xml.ts` — `sendXml(response, entries, new SitemapStream())` serializes the entries and sends the XML. A fresh `SitemapStream` from the `sitemap` package is created per request.
- `src/infrastructure/http/response.ts` — `rejectResponse(response, 404)` produces every 404 from this file.
- `src/infrastructure/http/controller.ts` — `catchAs(response, 'getSitemapSource')` is attached as the promise `.catch` handler, so service or send errors are reported under that name.

## Notes
- Validation is three checks: source regex, page regex, and `Number.isSafeInteger(page)`. The last one exists because a very long digit string would otherwise reach the database as a huge `skip`.
- Invalid input and "no such source or page" both return 404, not 400.
- The handler is not `async`. It returns the service promise chain, and returns `undefined` on the early 404 path.

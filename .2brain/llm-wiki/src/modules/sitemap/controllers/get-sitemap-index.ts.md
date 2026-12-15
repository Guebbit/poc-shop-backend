---
source: src/modules/sitemap/controllers/get-sitemap-index.ts
generated_at: 2026-12-15T06:30:38.474806+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/controllers/get-sitemap-index.ts

## Purpose
Express controller for the sitemap index endpoint (`GET /sitemap/index.xml`). Its module doc says this is the file `robots.txt` names, and that it lists the other sitemap files so crawlers can find them.

## Key elements
- `getSitemapIndex(_request, response)` is the only export. It calls `sitemapService.listFiles()`, then passes the result to `sendXml` with a new `SitemapIndexStream` from the `sitemap` package. The doc comment describes the output as "one file per run of each source." It ignores the request object.

## Relationships
- `../service` (`sitemapService`): `listFiles()` supplies the list of sitemap files to include in the index.
- `./send-xml` (`sendXml`): takes the response, the file list and the `SitemapIndexStream`, and sends the XML.
- `@infrastructure/http/controller` (`catchAs`): the promise `.catch` handler is `catchAs(response, 'getSitemapIndex')`. It handles errors for this controller under that label.
- `../routes`: not imported by this file. Any route wiring happens elsewhere and is not visible here.

## Notes
- The handler uses a promise chain and returns the promise. It does not use `async`/`await`.
- Errors from `listFiles()` or `sendXml` both go to `catchAs`, because the `.catch` comes after the `.then`.

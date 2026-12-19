---
source: src/modules/sitemap/controllers/get-sitemap-index.ts
generated_at: 2026-12-19T12:12:37.762789+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/controllers/get-sitemap-index.ts

## Purpose
Express controller for `GET /sitemap/index.xml`, the sitemap index. Its module doc describes it as the file `robots.txt` names, which lists the other sitemap files. It lists the individual sitemap files, which are one file per run of each source.

## Key elements
- `getSitemapIndex(_request, response)` is the exported handler. It calls `sitemapService.listFiles()`. On success, it passes the files and a new `SitemapIndexStream` (from the `sitemap` package) to `sendXml`. On failure, it hands the error to `catchAs(response, 'getSitemapIndex')`.

## Relationships
- `../service` (`sitemapService`): supplies the list of sitemap files through `listFiles()`.
- `./send-xml` (`sendXml`): writes the XML response. This controller supplies the `SitemapIndexStream` and the file list.
- `@infrastructure/http/controller` (`catchAs`): builds the promise rejection handler that deals with errors, labelled `'getSitemapIndex'`.
- `../routes`: the neighbor that is expected to wire this handler to its route. This file doesn't register the route itself.

## Notes
- The handler uses a promise chain (`.then`/`.catch`) and has no `async`/`await`.
- The request argument is unused (`_request`).

---
source: src/modules/sitemap/controllers/get-sitemap-index.ts
generated_at: 2026-12-14T14:16:39.111061+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/controllers/get-sitemap-index.ts

## Purpose
Express controller for `GET /sitemap/index.xml`, the sitemap index. It lists the individual sitemap files, which are produced per run of each source, and returns them as XML. The module doc comment says this is the file `robots.txt` names (so it lists the others).

## Key elements
- `getSitemapIndex(_request, response)`: the exported request handler. It calls `sitemapService.listFiles()`, then passes the response, the resulting files, and a new `SitemapIndexStream` from the `sitemap` package to `sendXml`. The request object is unused.

## Relationships
- `../service` (`sitemapService`): supplies the list of sitemap files through `listFiles()`.
- `./send-xml` (`sendXml`): writes the XML response. It receives the response, the file list, and a `SitemapIndexStream`.
- `@infrastructure/http/controller` (`catchAs`): the `.catch` handler uses `catchAs(response, 'getSitemapIndex')` to handle rejected promises, with `'getSitemapIndex'` as the label.
- `../routes`: this handler is the controller for the index route (the neighbor link implies it is wired up there; the registration is not shown in this file).

## Notes
- The handler uses a promise chain, with no `async`/`await`. Errors from `listFiles()` or from the `.then` callback, including `sendXml`, all go to `catchAs`.

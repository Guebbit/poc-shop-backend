---
source: src/modules/sitemap/controllers/send-xml.ts
source_sha256: b39b0d769a8c77624159f806f88bda4d604d78bb671c806514f2222ca1b391c5
context_sha256: fd6ef15f297b1a833679361c891f67568b89bb9c0615014b97cb311025406e7f
generated_at: 2026-12-14T14:16:58.341722+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/controllers/send-xml.ts

## Purpose
Shared helper that writes every sitemap response (sitemap files and sitemap index) as streamed XML with a one-hour public cache header. It centralizes the response headers and stream error handling so controllers don't repeat them.

## Key elements
- `CACHE_CONTROL` (private constant): `'public, max-age=3600'`. Sitemaps change with the catalogue, not per request, so crawlers and proxies may reuse them for an hour.
- `sendXml(response, entries, writer): void` (exported):
  - Sets status 200, content type `application/xml` and the `Cache-Control` header.
  - Pipes `Readable.from(entries)` through `writer` (a `SitemapStream` or `SitemapIndexStream` from the `sitemap` package) into the Express `response`, using Node's `stream.pipeline`.
  - `entries` is a `readonly (object | string)[]`.

## Relationships
- `src/infrastructure/adapters/logger.ts`: the `logger` is used to record a failed or aborted stream as a warning (`'sitemap stream aborted'`, with the error attached).
- `get-sitemap-index.ts` and `get-sitemap-source.ts` are the sibling controllers in the dependency graph. The module header says every sitemap file leaves through this function, so they presumably call `sendXml` with the appropriate writer. The calling code is not visible in this file.

## Notes
- `pipeline` handles backpressure. If any stream fails or the client disconnects, it destroys all the streams.
- Headers are already sent by the time the pipeline callback runs, so errors can only be logged. No error response is sent to the client.
- The function returns `void` and does not wait for the stream to finish. Completion and errors are handled only in the callback.

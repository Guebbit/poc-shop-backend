---
source: src/modules/sitemap/controllers/get-sitemap-source.ts
source_sha256: d80ae1a5a80225e29cdc009a6a819b9b118b3c806e530b7ea7befcf6a2cc71d6
context_sha256: 7d4b51373672880242c55280e15c3c80ba5ccc598a81b3acb6d039ec92416af5
generated_at: 2026-12-15T06:30:48.741100+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/controllers/get-sitemap-source.ts

## Purpose
Express handler for `GET /sitemap/{source}-{page}.xml`. It serves one numbered page of the entries a single module lists for the sitemap. It validates the URL parameters, asks the sitemap service for that page, and writes the result as XML.

## Key elements
- `getSitemapSource(request, response)`: the exported controller.
  - It reads `source` and `page` from `request.params`.
  - It responds 404 through `rejectResponse` if `source` fails `SOURCE_NAME`, if `page` fails `PAGE_NUMBER`, or if `Number(page)` is not a safe integer.
  - Otherwise it calls the sitemap service's `listSource(source, page)`. A falsy result gives a 404. Otherwise `sendXml(response, entries, new SitemapStream())` writes the XML.
  - Rejections are passed to `catchAs(response, 'getSitemapSource')`.
- `SOURCE_NAME` (`/^[a-z]{1,32}$/`): lowercase letters only, 1–32 characters. Because it has no hyphen, the `source-page` address splits at its one hyphen.
- `PAGE_NUMBER` (`/^[1-9]\d*$/`): a positive whole number with no sign and no zero padding.

## Relationships
- `src/modules/sitemap/service.ts` (`sitemapService`): its `listSource` method supplies the entries for a source and page. A falsy return means the file doesn't exist.
- `src/modules/sitemap/controllers/send-xml.ts` (`sendXml`): serializes the entries through a `SitemapStream` and sends the XML response.
- `src/infrastructure/http/response.ts` (`rejectResponse`): sends the 404 responses.
- `src/infrastructure/http/controller.ts` (`catchAs`): the error handler for the promise chain.
- `src/modules/sitemap/routes.ts`: presumably wires this handler to the route. That wiring is not shown in this file.

## Notes
- The `Number.isSafeInteger` check exists because a very long digit string would otherwise reach the database as a huge `skip`.
- Every invalid or unknown name returns 404, not 400.
- The handler returns the promise only on the valid-input path. Early rejections return `undefined`.
- The source-name comment ties the allowed names to the keys of `AppModule.sitemapSources`.

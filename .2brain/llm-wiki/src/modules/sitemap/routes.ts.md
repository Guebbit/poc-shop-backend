---
source: src/modules/sitemap/routes.ts
source_sha256: 7985103c5b43358add14f0741c8bc73dd4f7bbba66eefad9a7daee21609cb8a4
context_sha256: 4b61c9df75ea48a14b3a751a307a3c3c1a7598dcf7f9a881552403198f859299
generated_at: 2026-12-14T14:17:30.836207+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/routes.ts

## Purpose
Defines the Express route table for the sitemap files. The routes are public and unauthenticated. According to the module comment, they publish only addresses a stranger can already open.

## Key elements
- `router`: an Express `Router` exported as a named export. It registers two GET routes.
- Index route (`/index.xml`, e.g. `/sitemap/index.xml`): handled by `getSitemapIndex`.
- Source route (`/:source-:page.xml`): handled by `getSitemapSource`. It serves a module's source file, for example `notes-1.xml`.

## Relationships
- `src/modules/sitemap/controllers/get-sitemap-index.ts`: provides `getSitemapIndex`, the handler for the index route.
- `src/modules/sitemap/controllers/get-sitemap-source.ts`: provides `getSitemapSource`, the handler for the source route. Per the route comment, this controller refuses any source or page number that the index does not list.
- `src/modules/sitemap/module.ts`: a graph neighbor of this file. The comments show the router serving under `/sitemap/`, but the mount itself is not visible in this file.

## Notes
- The routes contain no auth or validation middleware. Validating `source` and `page` against the index is left to the controller.
- Route registration order matters only in principle here. The index path has no `-<page>` segment, so it does not fit the source route pattern.

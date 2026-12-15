---
source: src/modules/notes/sitemap.ts
source_sha256: 4783c57b3a7b43df59609fbf56badaf1ddef72c7be2c3904ae8016fac83076af
context_sha256: cc91733aaa0bcb4e5eff935984d21d2c98ff405cb542a9df95a3e49b302a8ef1
generated_at: 2026-12-14T13:04:17.141784+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/sitemap.ts

## Purpose
Defines the sitemap source for the notes module: the notes a search engine may find. Only published notes are listed, each at its public page. Drafts and archived notes have no public page, so they are excluded.

## Key elements
- `LINKS`: the public page's path template. It is read with `ownLinkRows('links', { notePublished: linkTemplate })`, which is this module's own row of `frontend-links.yaml`.
- `notesSitemapSource`: the exported `SitemapSource` for the `notes` source.
  - `count` is `noteRepository.countPublished`.
  - `page(page, size)` loads `noteRepository.publishedPage((page - 1) * size, size)`. It maps each row to `{ path, lastmod }`. `path` is `fillPath(LINKS.notePublished, { id })` and `lastmod` is the note's `updatedAt`.

## Relationships
- `src/kernel/registry.ts`: supplies the `SitemapSource` type that `notesSitemapSource` implements.
- `src/infrastructure/http/frontend-link.ts`: supplies `ownLinkRows`, `linkTemplate` and `fillPath`, which resolve and fill the public URL path.
- `src/infrastructure/config/shared-rules/frontend-links.ts`: the file imports nothing from it. It is a graph neighbor, but this file shows no direct interaction with it.
- `src/modules/notes/repository.ts`: supplies `noteRepository`, whose `countPublished` and `publishedPage` do the counting and paging.
- `src/modules/notes/module.ts`: presumably registers this source with the kernel registry. This file doesn't show that registration.
- `src/modules/notes/tests/integration/sitemap.test.ts`: the integration test for this source.

## Notes
- `page` is 1-based, and the repository is called with an offset of `(page - 1) * size`.
- Ordering comes from the repository. The doc comment says oldest id first.
- Entries carry only `path` and `lastmod`. The file doesn't build absolute URLs.

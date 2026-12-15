---
source: src/modules/notes/tests/integration/sitemap.test.ts
source_sha256: 6fcc2241baecdf05151f1f2f9483a12eb2ca332ede34925bfcadd2a04a6e0a8c
context_sha256: 5c794c9f4e62846fd4baaf8c7a2af571d4f7c3bd20631e5db001ad2e6f149fbf
generated_at: 2026-12-14T13:05:39.281478+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/integration/sitemap.test.ts

## Purpose
Integration tests for `notesSitemapSource`, the notes module's contribution to the sitemap. They check that only published notes are listed, each at its public page path, and that paging is stable. The sitemap's own behavior is tested elsewhere; this file covers only the notes source.

## Key elements
- `setupTestDb()` is called at module level to provide the database for the tests.
- `owner()` returns a fresh `ObjectId` hex string. It gives each note an owner that doesn't matter to the case.
- **Published note case**
  - Creates a published note.
  - Expects `page(1, 10)` to return an entry with `path` `notes/published/<id>`.
  - Expects `lastmod` to equal the stored note's `updatedAt`, read back with `readNote`.
  - Expects `count()` to be 1.
- **Draft and archived case**
  - Creates a draft (the default status from `createNote`) and an archived note.
  - Expects `count()` to be 0 and `page(1, 10)` to be `[]`.
- **Paging case**
  - Creates 3 published notes.
  - Fetches `page(1, 2)` and `page(2, 2)`.
  - Expects lengths of 2 and 1, and `count()` of 3.
  - Expects the concatenated paths to equal the ids sorted ascending (`toSorted()`), mapped to `notes/published/<id>`.

## Relationships
- Tests `notesSitemapSource` (`page(pageNumber, size)` and `count()`) from `src/modules/notes/sitemap.ts`.
- Uses `createNote` and `readNote` from `src/modules/notes/tests/factories.ts` to seed and read back notes.
- Uses `NoteStatus` from `@types` (`src/types/index.ts`) to set `published` and `archived`.
- Uses `setupTestDb` from `@tests/setup-test-db` (`tests/support/setup-test-db.ts`).

## Notes
- Pages are 1-indexed, and the stable order is ascending by id, as the paging test shows.
- A published note is created with `publishedAt: new Date()` as well as the status.
- The file doesn't import the other listed neighbors (`openapi-extensions.ts`, `account-protection*`, `list-sweep.ts`).

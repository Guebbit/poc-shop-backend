---
source: src/infrastructure/adapters/orphaned-images.ts
source_sha256: 56e4fe3e5a4907f3e107439be99ab33c607afa5760763afdce897c58fba48c0c
context_sha256: 80fb38a75cf47c0c91f3cc1e47df26a481a05f55381f406893f224f8c26ff052
generated_at: 2026-12-14T10:51:17.392588+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/orphaned-images.ts

## Purpose
Implements the nightly `reap:orphaned-images` job's work as a testable function. It deletes stored images that no live document references. Orphans arise from refused uploads that never reached their close hook, replayed creates whose retry upload remains, and throwaway Mongo databases reseeded under files on a persistent disk.

## Key elements
- `reapOrphanedImages(collections)`: public entry point. Builds the set of referenced filenames, calls `imageStore.reapUnreferenced(keep, MIN_AGE_MS)`, logs the result, and returns an `OrphanSweep`.
- `OrphanSweep`: result interface with `originalsChecked`, `originalsReaped`, `thumbnailsChecked` and `thumbnailsReaped`.
- `referencedFilenames(collections)`: internal. Reads `imageUrl` and `thumbnailUrl` from every document in the given collections using the raw mongoose driver (`mongoose.connection.db`). It returns the set of `path.basename` values. It throws if there is no database connection.
- `MIN_AGE_MS`: equals `HOUR_MS`. Files younger than this are never swept.

## Relationships
- `src/infrastructure/adapters/image-store.ts`: supplies the `imageStore` object. This file calls its `reapUnreferenced` method, which does the actual scan and deletion in whichever store `NODE_MEDIA_DRIVER` selects.
- `src/domain-primitives/time.ts`: supplies `HOUR_MS`.
- `src/infrastructure/adapters/logger.ts`: logs an info message ("Orphaned images cleaned.") with the sweep counts.
- `src/app/jobs.ts`: the job layer that runs this sweep. The caller passes the collection list, per the doc comment's reference to `resolveImageTargets`'s keys.
- `tests/integration/orphaned-images.test.ts`: tests the sweep.
- `tests/unit/scripts/contracts/client-collections-values.test.ts`: related test via the dependency graph. The file shows no direct interaction.

## Notes
- The missing-database guard is a safety check. An empty reference set would mean "nothing is wanted", so the sweep would delete every image over an hour old from a store shared by several replicas.
- Raw driver reads are deliberate. The sweep must reach every collection generically, and no module's own repository is used, the same constraint as `image.worker.ts`.
- Only basenames are compared, since a promoted URL and the file on disk share only their basename.
- `images/seed/` and `images/system/` are never touched. The store only handles files directly under `images/` and the thumbnails folder.
- The age check protects uploads that are promoted just before their row is saved. Beyond that, a document naming the file is the only test of whether it is wanted.

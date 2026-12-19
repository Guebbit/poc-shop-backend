---
source: src/infrastructure/adapters/orphaned-images.ts
source_sha256: 56e4fe3e5a4907f3e107439be99ab33c607afa5760763afdce897c58fba48c0c
context_sha256: 189be12158e9fdb56ca8e53914785f32cf469dd08572f36067c69b68cf322a68
generated_at: 2026-12-19T10:57:12.067324+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/orphaned-images.ts

## Purpose
Sweeps stored images that no live document references. It is the work behind the nightly `reap:orphaned-images` job, kept as a tested function instead of living in a cron script. Orphans come from refused uploads that never reached their close hook, replayed creates whose retry upload stays behind, and throwaway Mongo databases (`npm run demo`, e2e) reseeded under files on a persistent disk.

## Key elements
- `reapOrphanedImages(collections)`: the exported entry point. It builds the set of referenced filenames and passes it to `imageStore.reapUnreferenced(keep, MIN_AGE_MS)`. It then logs the result and returns an `OrphanSweep`.
- `OrphanSweep`: exported interface with `originalsChecked`, `originalsReaped`, `thumbnailsChecked` and `thumbnailsReaped`.
- `referencedFilenames(collections)`: internal. It reads `imageUrl` and `thumbnailUrl` from every document in the given collections and returns the set of their basenames, extension included.
- `MIN_AGE_MS`: internal constant equal to `HOUR_MS`. Files younger than this are never swept.

## Relationships
- `src/infrastructure/adapters/image-store.ts`: supplies the `imageStore` object, whose `reapUnreferenced` method does the deletion in whichever store `NODE_MEDIA_DRIVER` selects.
- `src/domain-primitives/time.ts`: supplies `HOUR_MS`.
- `src/infrastructure/adapters/logger.ts`: used to log `Orphaned images cleaned.` with the sweep counts.
- `src/app/jobs.ts`: the scheduled job layer that runs this sweep. The file's own text only says the sweep is the nightly `reap:orphaned-images` job's work.
- `tests/integration/orphaned-images.test.ts`: tests the sweep.
- `docs/understand/image-processing.md`: related documentation.
- `collections` is documented as the keys of `resolveImageTargets`. A new module with an image therefore needs no change here.

## Notes
- It reads through the raw `mongoose.connection.db` driver, not module repositories, so it can reach every collection generically. `image.worker.ts` is under the same constraint.
- With no database connection it throws instead of continuing. An empty reference list would otherwise look like "nothing is wanted" and delete every image over an hour old from a store several replicas share.
- Only basenames are compared. A promoted URL and the file on disk share nothing else.
- Age is only a safety margin of one hour, because an upload is promoted a moment before its row is saved. Whether a document names the file is the only test for removal.
- `images/seed/` and `images/system/` are always left alone. The store only touches files directly under `images/` and the thumbnails folder.
- The `logger.info` call is marked `Stryker disable`, so mutation testing skips it.
- The header's `@see` points to `docs/reference/ops.md#scheduled-jobs` for the scheduled-jobs reference.

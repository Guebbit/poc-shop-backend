---
source: scenarios/support/database-snapshot.ts
source_sha256: 1659eb00ebc3c89f261c23c0b60a363e72b0aab2210bebe7a711930ccc50de31
context_sha256: 2f3a5a5e5865ffa770acaf4ca0b8cbd6c0f8f0352398d7a242cf3c73ba571eec
generated_at: 2026-12-14T10:08:07.916360+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/database-snapshot.ts

## Purpose
The demo profile's restore machinery: empty the database, read it whole into memory, and write a copy back. It was split out of `src/infrastructure/runtime/database.ts` because connection lifecycle is a separate concern from taking and replaying a snapshot. Only `./demo` and `scenarios/apply.ts` use it.

## Key elements
- `emptyDatabase(keep = [])`: runs `deleteMany({})` on every collection in `connection.collections`, except the names in `keep`. It never drops the database (see Notes).
- `isDatabaseEmpty()`: returns `true` if every collection is empty. It ignores `leases` and the seed marker collection, and stops at the first collection that holds a document.
- `SEED_MARKER_COLLECTION` (`'seed_marker'`), `SeedMarkerState` (`'running' | 'done'`): the seeder's one-document note collection and its two states.
- `readSeedMarker()`: returns the note's state, or `undefined` if the seeder never wrote one.
- `writeSeedMarker(state)`: upserts the note, with `running` before the first write and `done` as the last.
- `DatabaseCopy`: a `Readonly<Record<string, Document[]>>` keyed by collection name. It holds raw driver BSON documents, not Mongoose documents.
- `captureDatabase()`: reads every document of every collection into a `DatabaseCopy`. The `find` calls use `maxTimeMS: JOB_MAX_TIME_MS`.
- `restoreDatabaseCopy(copy)`: calls `emptyDatabase()`, then runs `insertMany(..., { ordered: false })` for each non-empty collection in the copy.

## Relationships
- **`src/infrastructure/runtime/database.ts`**: provides `connection` (the collection registry every walk iterates) and `JOB_MAX_TIME_MS`.
- **`scenarios/support/demo.ts`**: uses `emptyDatabase`, `captureDatabase` and `restoreDatabaseCopy`. A `shop` restore replays a captured copy instead of reseeding. Its `restoreScenario` calls `emptyDatabase`, and its restore queue stops `restoreDatabaseCopy` from running concurrently.
- **`scenarios/apply.ts`**: uses `isDatabaseEmpty` as its guard against seeding on top of existing data, and `emptyDatabase` for `--reset`.

## Notes
- **No `dropDatabase()`.** Dropping clears each model's index build, and Mongoose only runs `Model.init()` at connect and at schema compile. Unique and TTL index behavior would then be silently lost until the process restarts. Emptying collections keeps the indexes.
- **Only registered collections are covered.** The walk uses `connection.collections`, so a collection that exists only in the database, with no model or `connection.collection()` call, is neither copied nor emptied. The seed marker is registered by name, so every walk sees it.
- **`keep` parameter.** The seeder passes the marker collection so that a process dying mid-wipe still finds `running` on the next boot.
- **`restoreDatabaseCopy` must not run concurrently with itself.** Overlapping replays collide on `_id`. The `./demo` restore queue is what prevents this.
- **Empty collections are skipped on restore.** The driver treats `insertMany([])` as an error.
- **`captureDatabase` keeps the whole database in the process heap.** This is only acceptable because the demo database is small and disposable.
- **`isDatabaseEmpty` rationale.** The flows `scenarios/apply.ts` runs are not idempotent, since driving a checkout twice makes two orders. Seeding over existing data is therefore refused.

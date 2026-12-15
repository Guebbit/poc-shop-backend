---
source: tests/integration/orphaned-images.test.ts
source_sha256: 7640ce501ef9049a7e0323092b3ba7c55df5c17c5a4f91033edb15bca2b8ccea
context_sha256: 1ce4f360071b591918e6e6c9b1fbef41a5dd7d378780e2bc4715df042d11be90
generated_at: 2026-12-14T15:45:21.235160+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/orphaned-images.test.ts

## Purpose
Integration test for `reapOrphanedImages`, the orphaned-image sweep. It runs against a real test database and a sandboxed public directory, and checks that an old file no document names is deleted, a file a document names is kept, and a file too young to have been saved is kept.

## Key elements
- `setupTestDb()`: called at module level to provision the database for the suite.
- `afterEach(emptyFileSandbox)`: empties the sandboxed public directory after each case.
- `afterEach(() => jest.restoreAllMocks())`: undoes property replacements even when an assertion fails.
- `imagesDirectory()`: returns `publicRoot()` joined with `IMAGES_SEGMENT`, where the originals live.
- `imageAged(name, ageHours)`: creates the images directory if needed, writes a small file, and backdates its atime/mtime with `utimes`. It returns the file path.
- `documentNaming(imageUrl)`: inserts a document with an `imageUrl` into the `products` collection.
- Test cases for `reapOrphanedImages(['products'])`:
  - An old unreferenced file is removed and a referenced one is kept. `sweep.originalsReaped` is `1`.
  - A file under an hour old is spared, because it may be promoted but not yet saved.
  - A `thumbnailUrl` reference (`/images/thumbs/<name>`) counts as naming the original file.
  - With `mongoose.connection.db` replaced by `undefined`, the sweep rejects with an error matching `/database connection/` and deletes nothing. An empty list is not read as "nothing is wanted".
  - Only the listed collections are read. A reference in `elsewhere` does not protect a file.

## Relationships
- `src/infrastructure/adapters/orphaned-images.ts`: provides `reapOrphanedImages`, the code under test.
- `src/infrastructure/adapters/image-store.ts`: provides `publicRoot` and `IMAGES_SEGMENT`, used to locate the images directory so the test writes where the sweep looks.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, which sets up the test database for the suite.
- `tests/support/file-sandbox.ts`: provides `emptyFileSandbox` (cleanup) and `fileExists` (assertions).

## Notes
- The tests use fixed ages: 5 hours for files that should be eligible, and 0 for a fresh one. The age threshold is described in the test title as one hour.
- Imports use the `@tests/` and `@infrastructure/` path aliases.

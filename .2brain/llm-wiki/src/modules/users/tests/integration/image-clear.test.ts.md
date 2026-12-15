---
source: src/modules/users/tests/integration/image-clear.test.ts
source_sha256: fd1c15e37c5eae92ddd9ae086bf216e80d0d46617ce75e48883e85a9d0dcf172
context_sha256: 500466d5156409a3b631d6ce4083e28e5f28e541f3904282064b23b101165d4c
generated_at: 2026-12-14T14:44:37.010106+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/image-clear.test.ts

## Purpose
Integration tests for clearing a user's image by updating the user with `imageUrl: null`. They check that the fields are actually unset in MongoDB and that the old avatar and its thumbnail are deleted from disk only after the save succeeds. They use real files in a temp directory and a real store, because a mocked store cannot show which files are removed.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `root`: per-test temp directory (`mkdtemp`), removed in `afterEach`.
- `AVATAR` and `THUMBNAIL`: constants holding the avatar URL path and the thumbnail URL path stored on the record. `beforeEach` creates the corresponding files under `root`.
- `beforeEach`: creates the `images/thumbs/v1` tree, writes both files, and points `NODE_PUBLIC_PATH` at `root` via `setEnvironment`.
- `storedRow(id)`: reads the user with `userModel.findById(id).lean()`, so the result is the raw stored document with no Mongoose defaults.
- Test cases:
  - Clearing the image unsets `imageUrl` and `thumbnailUrl` on disk, and no placeholder is written.
  - Clearing the image deletes both the avatar file and the thumbnail file.
  - An update that doesn't mention the image (`{ username: 'renamed' }`) leaves the file and `imageUrl` unchanged.
  - Clearing on an account with no image returns `success: true` and leaves no `imageUrl`.

## Relationships
- `src/modules/users/services/index.ts`: supplies `userService`, whose `updateById` is the code under test.
- `src/modules/users/model.ts`: supplies `userModel`, used to read back the stored document.
- `src/modules/users/tests/factories.ts`: `createUser` builds users, with or without `imageUrl` and `thumbnailUrl`.
- `tests/support/callers.ts`: `callerContextAs('admin')` supplies the caller context for each update.
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_PUBLIC_PATH` so the service resolves image paths inside the temp directory.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database lifecycle for the suite.

## Notes
- The assertions use `not.toHaveProperty` on lean rows, so they check that the fields are absent, not just falsy.
- File deletion is checked with `existsSync` after the service call, which matches the module doc's rule that files go only once the save has landed.
- Failed saves are not tested here, so the "after the save" ordering is only checked on the success path.

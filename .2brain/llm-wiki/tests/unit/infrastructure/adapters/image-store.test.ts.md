---
source: tests/unit/infrastructure/adapters/image-store.test.ts
source_sha256: a84d870a4d9f7514f42d39fe9f1e3f2556e50fbd42f78f1c6162b6aa21ddda08
context_sha256: 14803e8454d5144003aef37c325f604d74b3c5a5f4a1ca82fdb2b9f07e191118
generated_at: 2026-12-14T16:14:04.047767+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/image-store.test.ts

## Purpose
Unit tests for `filesystemImageStore`, the only module allowed to translate an `imageUrl` into a filesystem path. The tests use real files in a real temp directory instead of mocking `fs`. What they check is *which* file gets written or deleted, not just that `unlink` was called.

## Key elements
- **Setup/teardown**: `beforeEach` creates a temp `root` with an `images/` subdirectory. It points `NODE_PUBLIC_PATH` at `root` and `NODE_QUARANTINE_PATH` at `root/quarantine`. `afterEach` removes `root`.
- **Helpers**:
  - `makeImage(name)` creates `<root>/images/<name>` and returns `{ file, imageUrl }`.
  - `makeThumbnail(stem)` creates `images/thumbs/v1/<stem>.webp`.
  - `stageUpload(name, contents)` creates a file in `root/staging`, outside the public root.
- **`quarantine`**:
  - Moves a staged file into the quarantine directory and returns its key (the file name).
  - Consumes the staged file, so no copy is left behind.
  - Creates the quarantine directory on demand.
- **`readQuarantined`**: returns the bytes that `quarantine()` moved, and rejects for an unknown key.
- **`removeQuarantined`**: deletes the file and resolves `true`, or `false` for an unknown key.
- **`promote`**:
  - Writes to `images/<stem>.<ext>` and returns the url `/images/<stem>.<ext>`. The extension comes from the mime type: png → `.png`, jpeg → `.jpg`, webp → `.webp`.
  - Returns a url with no backslashes and a leading `/`.
  - Creates the images directory on demand.
  - Promoting the same stem twice overwrites the file instead of failing, so duplicate digest runs are harmless.
  - Leaves no temporary file behind.
- **`putDerivative`**: writes `images/thumbs/v1/<stem>.webp` (always `.webp`), creates the directory on demand, and returns the url.
- **`remove`**:
  - Deletes the file a stored url names and resolves `true`, or `false` if the file is already gone.
  - Also deletes the thumbnail that shares the image's stem.
  - Resolves `false` for `undefined` or an empty string.
  - Refuses absolute (`https://`, `http://`) and protocol-relative (`//`) urls, leaving local files untouched.
  - Refuses `..` traversal urls that would escape the public directory, leaving the outside file intact.
  - Has a regression case for a protocol-relative url whose local-path reading would be a real flat file in the images directory. It pins the protocol-relative half of the `isRemoteUrl` check, which the other remote-url cases do not.

## Relationships
- Tests `filesystemImageStore` and `applyImageWriteback` (imported, though `applyImageWriteback` is not exercised in the visible portion) from `src/infrastructure/adapters/image-store.ts`.
- Uses `setEnvironment` from `tests/support/environment.ts` (imported as `@tests/environment`) to redirect the public and quarantine paths into the temp directory.

## Notes
- The traversal test writes a file in the parent of `root` and removes it in a `finally` block.
- Many comments explain the reasoning behind specific cases:
  - `imageUrl` is client-supplied (`uri-reference`).
  - The older code passed `publicPath + imageUrl` straight to unlink.
  - A future S3-backed store will make absolute urls a normal stored value.
- Because `remove()` is the only call site that knows an image is going away, it is also responsible for deleting the image's thumbnail.

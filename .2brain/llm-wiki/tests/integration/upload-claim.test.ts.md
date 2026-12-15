---
source: tests/integration/upload-claim.test.ts
source_sha256: 45a7d751e72797169cb1c60dcd75c27b9a3ef2bb836a28423683e03870368189
context_sha256: 3fb2adc60dbf20a668577c5fc46e8f0db3845b6c8f4bc83badffc178830c2411
generated_at: 2026-12-14T15:52:28.464891+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/upload-claim.test.ts

## Purpose
Integration test verifying who owns an uploaded image once a request finishes. The upload middleware deletes an upload if the response closed 4xx/5xx and no write claimed it (`claimUpload`); a successful write claims it and the file stays. This file covers the controllers that claim by hand (create user, replace a note's cover), asserting on the files actually on disk. The product endpoints are covered in `src/modules/products/tests/integration/upload-claim.test.ts`.

## Key elements
- `UPLOAD_DIRECTORY` — `<publicDirectory()>/images`, the folder inspected for orphaned files.
- `PNG_BYTES` — a real decodable PNG, built in `beforeAll` via `decodablePng()`. With no broker the upload is digested inline, so sharp must be able to decode it.
- `uploadedFiles()` — lists regular files in `UPLOAD_DIRECTORY`, skipping the `thumbs/` directory. Returns `[]` if the directory is missing.
- `settled(isDone)` — wraps `eventually(isDone, 1000)`. The close hook runs after the response is sent, so the delete trails it slightly.
- `IMAGE` — file metadata (a PNG filename and `image/png` content type) for `.attach('imageUpload', ...)`.
- Test cases:
  - `POST /users`, success: returns 201 and one file is kept.
  - `POST /users`, invalid email: returns 422 and the upload is deleted.
  - `PUT /notes/:id/cover`, own note: returns 200 and one file is kept.
  - `PUT /notes/:id/cover`, another user's note: returns 404 and the upload is deleted.

## Relationships
- `tests/support/http.ts` — supplies `api()`, `authenticateAs('admin')` and `authenticateAsRole('editor')` (imported as `@tests/http`).
- `tests/support/setup-test-db.ts` — `setupTestDb()` prepares the database.
- `tests/support/file-sandbox.ts` — `emptyFileSandbox` runs in `afterEach` to clear uploaded files.
- `tests/support/images.ts` — `decodablePng()` and `publicDirectory()`.
- `tests/support/eventually.ts` — polling helper behind `settled`.
- `src/modules/locales/tests/factories.ts` — `givenLocale('en')` runs in `beforeEach`.
- `src/modules/users/tests/factories.ts` — `createUser` makes another user who owns the foreign note.
- `src/modules/notes/tests/factories.ts` — `createNote` makes the notes whose covers are replaced.
- `tests/support/api.ts` — a graph neighbor, but not imported directly in this file.

## Notes
- The success tests call `settled(() => false)`, which never becomes true. It acts as a fixed 1s wait so a wrongly scheduled delete would have time to remove the file before the "kept" assertion.
- Failure tests wait until the directory is empty before asserting.
- A comment says `tests/support/setup-file-sandbox.ts` sets the upload directory before any test file's top-level code runs. That file is not among the listed neighbors.

---
source: tests/unit/infrastructure/http/middlewares/upload.test.ts
source_sha256: 0ae63c0f0cbb3f5d9ca63a4528d7c44e555b8ea36e8c63892e77d6cb865480ff
context_sha256: e377b4bf60ab840cb37da1ac9fd85d5e1328b2e1284e4ad68651f4e3da70e82a
generated_at: 2026-12-19T12:45:55.908065+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/upload.test.ts

## Purpose
Unit tests for the upload middleware's callbacks in `src/infrastructure/http/middlewares/upload.ts`. These callbacks make up the upload security surface: a field whitelist, server-generated filenames, a MIME-type filter, a size cap, and a post-write content check. The tests assert the guarantees a reviewer would want (not the current implementation lines), so a refactor that keeps the guarantees should keep them green.

## Key elements
- **Helpers**
  - `fileOf(overrides)` builds a stub `Express.Multer.File`. It defaults to field `imageUpload`, a `.png` original name and type `image/png`.
  - `request` is a bare stub `Request`.
  - `filtered` / `accepted` run `fileFilter` and return the raw outcome (error and accept flag) or a boolean.
  - `capture` / `captureAsync` adapt `(error, value)` callback-style functions. The async version is used because the destination callback waits on a `mkdir`.
- **`maxUploadBytes`**
  - It reads `NODE_MAX_UPLOAD_BYTES` at call time, not at import.
  - A blank value gives the default of 5 MiB.
  - Non-numeric, `5mb`, `0` and negative values throw an error mentioning the variable.
- **`resolveUploadDestination`**
  - It creates the staging directory (from `NODE_UPLOAD_STAGING_PATH`) if it doesn't exist.
  - It returns that directory for the known field.
  - `uploadStagingPath()` must never resolve inside the served public directory (`NODE_PUBLIC_PATH`, default `public`).
  - Unknown fields (`pdfUpload`, `avatar`, empty string, `../../etc`) produce an error and an empty value.
- **`resolveUploadFilename`**
  - Output matches `^[\da-f]{32}\.png$` whatever the `originalname` is (traversal, absolute path, null byte, ordinary).
  - 50 calls give 50 distinct names.
  - An unrecognised MIME type falls back to the `.bin` extension.
- **`fileFilter`**
  - It accepts `image/png`, `image/jpeg` and `image/jpg`.
  - It rejects PDF, HTML, SVG and octet-stream.
  - A rejection is an `Error` passed to the callback with `accept` undefined, not a silent drop.
- **`validateUploadedImages`** (content check, in the part of the file that is visible)
  - `mockIdentifyImageFile` and `mockDeleteFile` replace `identifyImageFile` and `deleteFile`.
  - `requestWithFile(path, mimetype)` builds a `multer.single()`-shaped request with `file` and `requestId`.
  - `runMiddleware(request)` resolves when the middleware calls `next` or the response's `json` method, and returns `{ next, response }`.
  - The comments describe two rejection reasons: bytes that aren't an image, and an image whose type differs from the declared one. A rejected file is deleted.

## Relationships
- **`src/infrastructure/http/middlewares/upload.ts`** is the unit under test. It supplies `fileFilter`, `maxUploadBytes`, `resolveUploadDestination`, `resolveUploadFilename`, `uploadStagingPath` and `validateUploadedImages`.
- **`src/infrastructure/config/store.ts`** supplies `currentEnvironment()`, used to read `NODE_PUBLIC_PATH`.
- **`tests/support/environment.ts`** supplies `setEnvironment`, which sets the env vars each case needs.
- **`tests/support/stub.ts`** supplies `asStub`, used to build the request, file and callback stubs.
- **`tests/support/express.ts`** supplies `makeResponseStub`, used for the response in the middleware tests.
- **`src/infrastructure/adapters/logger.ts`** is mocked with a stub logger whose `info`, `warn`, `error` and `debug` methods are Jest mock functions.
- `@infrastructure/adapters/image-signatures` and `@infrastructure/adapters/filesystem` are partially mocked. Only `identifyImageFile` and `deleteFile` are overridden, and the rest of each module stays real via `requireActual`.

## Notes
- Staging tests use a fresh temp directory (`mkdtemp`) whose `uploads` subdirectory is deliberately not created. This checks that the resolver creates it. `afterEach` removes the temp directory.
- `maxUploadBytes` is read lazily because multer freezes `limits` at construction, which could happen before `.env` is loaded.
- Per the comments, a rejected file is answered as a 415 by the upload chain, and that behaviour is covered by an integration test rather than here.

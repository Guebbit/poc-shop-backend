---
source: tests/unit/infrastructure/http/middlewares/upload.test.ts
source_sha256: 0ae63c0f0cbb3f5d9ca63a4528d7c44e555b8ea36e8c63892e77d6cb865480ff
context_sha256: e377b4bf60ab840cb37da1ac9fd85d5e1328b2e1284e4ad68651f4e3da70e82a
generated_at: 2026-12-14T16:24:12.017378+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/upload.test.ts

## Purpose
Unit tests for the upload middleware module (`@infrastructure/http/middlewares/upload`). The upload callbacks make up the repo's upload security: a field whitelist, server-generated filenames, a MIME type filter, and a post-write content check. The tests assert those guarantees rather than the current implementation lines. The callbacks were exported specifically so they could be tested, since multer's storage engine otherwise keeps them private.

## Key elements
- **Helpers**
  - `fileOf(overrides)`: builds a stub `Express.Multer.File` with defaults of field `imageUpload`, a `.png` original name and type `image/png`.
  - `request`: a bare `Request` stub.
  - `filtered` / `accepted`: run `fileFilter` and return the raw `{error, accept}` outcome, or a boolean for whether the file passed.
  - `capture` / `captureAsync`: adapt `(error, value)` callback-style functions into return values, in sync and promise form.
- **`maxUploadBytes`**
  - Reads `NODE_MAX_UPLOAD_BYTES` at call time rather than at import.
  - A blank value gives the 5 MiB default.
  - Non-numeric, `5mb`, `0` and negative values throw an error naming the variable.
- **`resolveUploadDestination`**
  - Uses a temp directory that does not yet exist as `NODE_UPLOAD_STAGING_PATH`, and removes it after each test.
  - Creates the staging directory and returns it for the known field.
  - Never stages inside the served public directory (`uploadStagingPath()` with the env var unset).
  - Rejects unknown field names (`pdfUpload`, `avatar`, empty, `../../etc`) with an error.
- **`resolveUploadFilename`**
  - Always produces a random 32-hex-character name ending in `.png`, discarding traversal paths, absolute paths and null bytes.
  - Gives unique names across 50 calls.
  - Falls back to a `.bin` extension for an unrecognised MIME type.
- **`fileFilter`**
  - Accepts `image/png`, `image/jpeg` and `image/jpg`.
  - Rejects PDF, HTML, SVG and octet-stream.
  - A rejection is an error with no accept flag, not a silent drop.
- **`validateUploadedImages`**
  - This is the content check: it compares the file's leading bytes with the declared type.
  - The documented rejections are bytes that are not an image and bytes that are an image of a different type than declared.
  - A rejected file is deleted.
  - Supporting pieces defined in the visible part of the file:
    - `mockIdentifyImageFile` and `mockDeleteFile`.
    - `requestWithFile`, which builds a `multer.single()`-shaped request.
    - `runMiddleware`, which resolves when the middleware calls `next` or answers through the response stub's JSON method.

## Relationships
- Tests `fileFilter`, `maxUploadBytes`, `resolveUploadDestination`, `resolveUploadFilename`, `uploadStagingPath` and `validateUploadedImages` from `src/infrastructure/http/middlewares/upload.ts`.
- Uses `tests/support/stub.ts` (`asStub`) to build request, file and callback stubs.
- Uses `tests/support/express.ts` (`makeResponseStub`) for the response in `runMiddleware`.
- Uses `tests/support/environment.ts` (`setEnvironment`) to set `NODE_MAX_UPLOAD_BYTES` and `NODE_UPLOAD_STAGING_PATH`.
- Reads `currentEnvironment()` from `src/infrastructure/config/store.ts` to get `NODE_PUBLIC_PATH`.
- Replaces the `logger` export of `src/infrastructure/adapters/logger.ts` with a mock.
- Also mocks `identifyImageFile` from `@infrastructure/adapters/image-signatures` and `deleteFile` from `@infrastructure/adapters/filesystem`. Both modules keep their other real exports.

## Notes
- `maxUploadBytes` is read lazily because multer freezes `limits` when the instance is built, and `.env` may not be loaded by then.
- The tests rely on `resolveUploadDestination` creating a missing staging directory, because multer does not create its destination itself.
- A `fileFilter` rejection is turned into a 415 response by the upload chain. That behaviour is covered by an integration test, not here.
- Module mocks are hoisted above the imports. The `mock*` prefix on the variables is what allows the mock factories to reference them.

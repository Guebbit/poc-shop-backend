---
source: src/infrastructure/http/middlewares/upload.ts
source_sha256: 6379acc7a155f660486db1e2cfc69df407128c0958484052bdaaaa14366ea68a
context_sha256: 7f8c50887881b60c2cf47688ffff1951cffef83fb404ac147053460422e59c6a
generated_at: 2026-12-14T11:04:21.215318+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/upload.ts

## Purpose
Defines the multer-based file upload middleware: where uploads are staged, what they are renamed to, which MIME types are accepted, and how upload failures are answered. Uploads go to a private staging directory rather than `public/`, so nothing is reachable until a later step commits it. Reading back an uploaded image (`readUploadedImage`) is handled in `../uploads`, not here.

## Key elements
- `uploadStagingPath()`: returns `uploadConfig().NODE_UPLOAD_STAGING_PATH`, the staging directory. Overridable via the `NODE_UPLOAD_STAGING_PATH` env var.
- `resolveUploadDestination`: multer `destination` callback.
  - Accepts only the field name `imageUpload` (`IMAGE_UPLOAD_FIELD`). Any other field gets a `MulterError('LIMIT_UNEXPECTED_FILE')`.
  - Creates the staging directory on demand with `mkdir` (recursive).
- `resolveUploadFilename`: multer `filename` callback.
  - Never uses the client's `originalname`.
  - Builds `<32 hex chars from randomBytes(16)>.<ext>`, with the extension taken from the declared MIME type via `extensionForImage(normaliseDeclaredImageMime(...))`, falling back to `bin`.
- `fileFilter`: first gate, run before the file is written.
  - Checks the client-declared `mimetype` against `ACCEPTED_UPLOAD_MIMETYPES`.
  - A rejected type raises `UnsupportedUploadTypeError`, not `callback(null, false)`, so the client is told.
- `UnsupportedUploadTypeError` (internal class): converted to a 415 by `answerUploadError`.
- `maxUploadBytes()`: returns `NODE_MAX_UPLOAD_BYTES`, read at call time.
- `rawUpload()` (internal): lazily builds and memoises the shared multer instance with `diskStorage` and `fileFilter`. Limits are `fileSize` from `maxUploadBytes()`, `files: 1`, `fields: 32`, `fieldSize: 100 KB` and `parts: 64`.
- `withLocaleRestored` (internal): wraps a multer handler and re-enters the request's locale with `runWithLocale` once multer finishes. Errors are passed to `answerUploadError`.
- `isMalformedMultipart` (internal): true for a plain `Error` that is not a `MulterError` and has no `syscall`. Such errors are busboy body-parse failures.
- `answerUploadError` (internal): answers request-caused errors inside the restored locale.
  - `UnsupportedUploadTypeError` becomes a 415 listing the accepted types in `details.accepted`.
  - A malformed multipart body becomes a 400 client error.
  - Anything else goes to the central error handler.

The visible part of the file ends partway through `answerUploadError`. The module doc also mentions `validateUploadedImages` and `quarantineUploadedImages`, which sit in the rest of the file.

## Relationships
- `src/infrastructure/http/config.ts` (`uploadConfig`): supplies the staging path and the size cap.
- `src/infrastructure/adapters/image-signatures.ts`: supplies `ACCEPTED_UPLOAD_MIMETYPES`, `extensionForImage`, `normaliseDeclaredImageMime` and `identifyImageFile`. The last is the byte-level check.
- `src/infrastructure/http/uploads.ts`: supplies `getFormFiles` and `readUploadedImage`. It is the read side of this pipeline.
- `src/infrastructure/i18n/index.ts` (and `src/infrastructure/i18n/context.ts`): `runWithLocale` and `t` keep translated messages working after multer consumes the stream.
- `src/infrastructure/http/response.ts` (`rejectResponse`): used to build error responses.
- `src/infrastructure/adapters/filesystem.ts` (`deleteFile`), `src/infrastructure/adapters/image-store.ts` (`imageStore`), `src/infrastructure/adapters/image.worker.ts` (`digestQuarantinedImage`), `src/infrastructure/adapters/queue.ts` (`queueState`) and `src/infrastructure/adapters/logger.ts`: imported by the validation and quarantine part of the file. Their exact use is not visible in the shown portion.
- `@api/error-codes` and `@api/upload-types`: supply `ERROR_CODES` and `ACCEPTED_UPLOAD_TYPES`.
- `docs/understand/defences/files-and-uploads.md`: documents the upload pipeline. The code links to its "the-upload-pipeline" section.
- `src/modules/account/routes.ts`: a neighbor in the dependency graph. The visible part does not show how it uses this middleware.

## Notes
- This is a layered defence. The declared MIME type is only a first gate. The file's actual bytes are checked after the write by `validateUploadedImages`.
- The stored extension comes from the declared type, never the client filename. This is to avoid stored XSS when the directory is served statically.
- Multer's default limits are unlimited, so every limit is set explicitly.
- The multer instance is built lazily because `limits` are frozen at construction and `.env` may not have loaded at import time.
- Multer consumes the request stream, which drops the `AsyncLocalStorage` locale context. The locale is restored by `withLocaleRestored`, not at each route mount.
- OS-level errors, which carry a `syscall` (for example a full disk), are not treated as client errors and stay 500.

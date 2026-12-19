---
source: src/infrastructure/http/middlewares/upload.ts
source_sha256: 6379acc7a155f660486db1e2cfc69df407128c0958484052bdaaaa14366ea68a
context_sha256: 6d050b7071a17b230e71d6f29049663319a59b9ec3a5a2f4f989323a5a09ca5e
generated_at: 2026-12-19T11:01:58.505046+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/upload.ts

## Purpose
Configures multer-based file upload handling for Express routes. It defines where uploads are staged, what they are named, which declared MIME types are accepted, and the size and part limits. It also defines how upload errors are answered. Uploads are written to a private staging directory, not the public one, until a later step commits them. The read side (`readUploadedImage`) lives in `../uploads`, not here.

## Key elements
- `uploadStagingPath()`: returns `uploadConfig().NODE_UPLOAD_STAGING_PATH`, the directory where uploads land while the request is still being decided.
- `resolveUploadDestination`: multer `destination` callback. It accepts only the field name `imageUpload` and rejects anything else with `MulterError('LIMIT_UNEXPECTED_FILE')`. It creates the staging directory on demand with `mkdir -p`. It is exported so tests can exercise the field whitelist.
- `resolveUploadFilename`: multer `filename` callback. The name is 16 random bytes as hex (`randomBytes`) plus an extension derived from the normalised declared MIME type via `extensionForImage`, falling back to `bin`. The client's `originalname` is never used.
- `fileFilter`: the first gate. It checks the client-declared mimetype against `ACCEPTED_UPLOAD_MIMETYPES`. A rejected type raises `UnsupportedUploadTypeError` rather than `callback(null, false)`, so the sender is told.
- `UnsupportedUploadTypeError`: an internal `Error` subclass, answered as a 415 by `answerUploadError`.
- `maxUploadBytes()`: returns `NODE_MAX_UPLOAD_BYTES`, read at call time.
- `rawUpload()`: lazily builds and memoises one shared `multer` instance. Its limits are `fileSize` from `maxUploadBytes()`, `files: 1`, `fields: 32`, `fieldSize: 100 KiB` and `parts: 64`.
- `withLocaleRestored`: wraps a multer middleware so `request.locale` is re-established with `runWithLocale` afterwards. Upload errors are routed through `answerUploadError` inside that restored context.
- `isMalformedMultipart`: identifies busboy parse failures. These are plain `Error`s that are not a `MulterError` and have no `syscall`.
- `answerUploadError`: answers `UnsupportedUploadTypeError` with a 415 that lists the accepted types in `details.accepted`. It turns a malformed multipart body into a 400 client error. Any other error goes on to the central handler. The code for this function is only partly visible in the source I was given.
- The module also imports `queueState`, `digestQuarantinedImage`, `imageStore`, `deleteFile`, `identifyImageFile`, `getFormFiles`, `readUploadedImage`, `logger`, `rejectResponse`, `ERROR_CODES` and `ACCEPTED_UPLOAD_TYPES`. Doc comments refer to `quarantineUploadedImages` and `validateUploadedImages` as later pipeline steps.

## Relationships
- **`src/infrastructure/adapters/image-signatures.ts`**: supplies `ACCEPTED_UPLOAD_MIMETYPES`, `extensionForImage`, `normaliseDeclaredImageMime` and `identifyImageFile`.
- **`src/infrastructure/http/config.ts`**: `uploadConfig()` provides the staging path and the maximum upload size.
- **`src/infrastructure/i18n/index.ts`, `src/infrastructure/i18n/context.ts`**: `runWithLocale` and `t` keep translations working after multer consumes the request stream.
- **`src/infrastructure/http/uploads.ts`**: provides `getFormFiles` and `readUploadedImage`, the read side of the pipeline.
- **`src/infrastructure/http/response.ts`**: `rejectResponse` is imported here.
- **`src/infrastructure/adapters/filesystem.ts`, `image-store.ts`, `image.worker.ts`, `queue.ts`, `logger.ts`**: imported for the later stages of the pipeline (file deletion, image storage, quarantine digest, queue state, logging). All are under `src/infrastructure/adapters/`.
- **`src/modules/account/routes.ts`, `src/modules/notes/routes.ts`**: route modules that attach the upload middleware per route.
- **`docs/understand/image-processing.md`**: related documentation.

## Notes
- Staging is deliberately not the public directory, so nothing is fetchable until it is committed. The staging path can be overridden with `NODE_UPLOAD_STAGING_PATH`.
- The `mimetype` checked by `fileFilter` is client-supplied, so it is only a cheap first gate. The bytes are verified after the write.
- The stored extension comes from the declared type, never from the client filename. This prevents stored XSS, for example valid image bytes saved as `.html`.
- Multer's default size limit is unlimited, so the explicit limits are required. They are frozen when the instance is built, which is why construction is lazy and happens after `.env` has loaded.
- Multer breaks `AsyncLocalStorage` propagation. Without `withLocaleRestored`, later handlers fall back to the boot language. Route mounts should use the wrapped middleware.

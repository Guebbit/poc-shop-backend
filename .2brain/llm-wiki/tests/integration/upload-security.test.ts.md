---
source: tests/integration/upload-security.test.ts
source_sha256: 8685629cc0445003268dc04011c3b5b2ac5cc74df876b21106df7cf86b1af47d
context_sha256: 1fff7c76a83be559fdc3d1f0e165871bd019551335ee24493615adcafb72350a
generated_at: 2026-12-14T15:52:44.519434+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/upload-security.test.ts

## Purpose
Integration tests that drive the real `PATCH /account` route with crafted multipart uploads and assert on what ends up on disk, not just the HTTP response. The `fileFilter` only checks the client-declared `Content-Type`, which is attacker-controlled. These tests pin the content validation, size limit, and static-serving safeguards that make uploads safe. A final block verifies that signup accepts no file.

## Key elements
- `UPLOAD_DIRECTORY`: `<publicDirectory()>/images`, the sandboxed upload location (set up before the test file runs).
- `PNG_BYTES`: a genuinely decodable PNG built in `beforeAll` via `decodablePng()`. A header-only stub would fail the inline digest pipeline (sharp decode) and return 500.
- `uploadedFiles()`: lists regular files in the upload directory, ignoring the `thumbs/` subdirectory.
- `uploadAvatarWith(content, filename, contentType)`: authenticates as `'user'` and PATCHes `/account` with an `imageUpload` attachment that claims the given type.
- `setupTestDb()` and `afterEach(emptyFileSandbox)`: set up the DB and give each test an empty upload directory.
- `describe('upload content validation')`:
  - HTML, SVG-with-script and PHP payloads declared as PNG get 422 and nothing is stored.
  - A real PNG gets 200 and one stored file.
  - A real PNG declared as `application/pdf` gets 415 `UNSUPPORTED_MEDIA_TYPE`, with `details.accepted` equal to `ACCEPTED_UPLOAD_TYPES`.
  - A file over `maxUploadBytes()` gets 413 and nothing is stored.
- `describe('serving the upload directory')`:
  - A stored image is served as `image/png`, with `cross-origin-resource-policy: cross-origin` and `x-content-type-options: nosniff`.
  - A file uploaded as `payload.html` is stored with a `.png` extension and is not served as `text/html`.
  - A request for a dotfile at the site root returns 404.
  - A request for the `/images/` directory returns 404 (no directory listing).
  - Three path-traversal URL variants (plain, nested under `/images/`, and percent-encoded `%2e%2e`) aimed at a file outside the public directory return status >= 400.
- `describe('signup takes no upload')`: a multipart `POST /account/signup` with a file returns status >= 400 and writes nothing.

## Relationships
- `src/infrastructure/http/middlewares/upload.ts`: imports `maxUploadBytes()`, so the oversize test reads the configured cap instead of hardcoding it. The multer/`fileFilter` behavior under test lives there.
- `tests/support/http.ts`: provides `api()` and `authenticateAs()`.
- `tests/support/file-sandbox.ts`: provides `emptyFileSandbox`, used to clean the upload directory after each test.
- `tests/support/images.ts`: provides `decodablePng()` and `publicDirectory()`.
- `tests/support/setup-test-db.ts`: provides `setupTestDb()`.
- `tests/support/api.ts`: listed as a graph neighbor, but not imported directly in this file.
- Also imports `ACCEPTED_UPLOAD_TYPES` from `@api/upload-types`, the contract list of accepted types.

## Notes
- The tests rely on a setup file (`tests/support/setup-file-sandbox.ts`) that sets the sandbox location before any test file's top-level code runs. `UPLOAD_DIRECTORY` depends on that ordering.
- The stored extension is derived from the declared type, not the client's filename. This is what prevents stored XSS, since a PNG can legally carry `<script>` in a metadata chunk.
- The key assertion in the rejection tests is that the disguised file is absent from disk, not the status code.

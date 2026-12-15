---
source: src/modules/products/tests/integration/upload-claim.test.ts
source_sha256: 7290fc5df687472754a75b404af0c7b2b02f8ec0ab095f92ca5a4c6304aaa4f3
context_sha256: 849e8e7416206cced7bb92c9c980af299eda12c3725490b33360f69d30442674
generated_at: 2026-12-14T13:57:55.802543+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/upload-claim.test.ts

## Purpose
Integration tests for upload ownership on the product endpoints. The upload middleware deletes an uploaded file when the response closes 4xx/5xx and no write has claimed it (`claimUpload`). A successful write claims the file and it stays. This file exercises that behavior through the create and update product controllers, which claim uploads by hand. It asserts on the files on disk, because an orphaned upload would show up there. The file's header comment says the generic upload cases live in `tests/integration/upload-claim.test.ts`.

## Key elements
- `UPLOAD_DIRECTORY` – `<publicDirectory()>/images`, where uploads land.
- `PNG_BYTES` – a decodable PNG built once in `beforeAll` via `decodablePng()`. Without a broker the upload is digested inline, so sharp has to decode it.
- `uploadedFiles()` – lists regular files in the upload directory. It skips `thumbs/` and returns `[]` if the directory is missing.
- `settled(isDone)` – wraps `eventually(isDone, 1000)`. The close hook runs after the response is sent, so the delete trails the response.
- `IMAGE` – file metadata (a filename and the `image/png` content type) passed to `.attach('imageUpload', ...)`.
- Test setup: `setupTestDb()`, `givenLocale('en')` in `beforeEach`, and `emptyFileSandbox` in `afterEach`.
- `POST /products` tests:
  - A valid create returns 201 and keeps one file.
  - A create with `price=-5` returns 422 and leaves no files.
- `PUT /products/:id` tests:
  - An update of an existing product (made with `createProduct()`) returns 200 and keeps one file.
  - An update of `MISSING_ID` returns 404 and leaves no files.

## Relationships
- `@tests/http` (`api`, `authenticateAs`) sends multipart requests as an authenticated `admin`. The neighbor list names `tests/support/api.ts` and `tests/support/http.ts`, and this file imports only `@tests/http`.
- `@tests/file-sandbox` (`emptyFileSandbox`) clears the upload files after each test.
- `@tests/setup-test-db` (`setupTestDb`) sets up the test database.
- `@modules/locales/tests/factories` (`givenLocale`) seeds the `en` locale.
- `@modules/products/tests/factories` (`createProduct`) creates the product for the update test.
- `@tests/ids` supplies `MISSING_ID` for the 404 case.
- `@tests/eventually` supplies the polling helper behind `settled`.
- `@tests/images` supplies `decodablePng` and `publicDirectory`.

## Notes
- In the keep-the-file tests, `settled(() => false)` never succeeds. It acts as a bounded wait of up to 1000 ms so a late deletion has time to happen before the test asserts that the file is still there. Presumably it swallows the timeout, but that is not visible here.
- A comment says `tests/support/setup-file-sandbox.ts` assigns the upload directory before any test file's top-level code runs. That is why `publicDirectory()` is usable at module scope.
- The update requests send every form field explicitly (`translations`, `categories`, `tags`, the boolean flags). Those fields are what the update controller needs for a request to succeed.

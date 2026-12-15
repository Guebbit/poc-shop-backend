---
source: src/modules/products/tests/integration/multipart-write.test.ts
source_sha256: 7805df61392fe76746cd3032f00bd127ada31f233711d9acb24ba9b1f4a7932a
context_sha256: 8f13567af88ea502ea8db477444582c58fc21fee1d02ffd02c5c137cdaf03c9b
generated_at: 2026-12-14T13:56:09.080664+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/multipart-write.test.ts

## Purpose
Integration suite that checks product writes sent as a multipart body, which is the only way to send a product with an image. A multipart body carries every field as a string, so `price` arrives as `'101'` and `active` as `'false'`, which is truthy. This suite checks that the controller's decoding (`readInput`'s `numbers`/`booleans` declarations) turns them into the right types. No other suite covers this combination. The contract-derived suite posts JSON, `upload-security.test.ts` uses a signup route with no numeric field, and the frontend mock coerces values before sending.

## Key elements
- `UPLOAD_DIRECTORY`: `images` under `publicDirectory()`, where uploads are stored.
- `PNG_BYTES`: a real decodable PNG from `decodablePng()`, loaded in `beforeAll`. A header-only stub is not enough because uploads are digested inline and sharp decodes them.
- `uploadedFiles()`: lists regular files in the upload directory and skips the `thumbs/` derivative directory. It returns `[]` if the directory is missing.
- `FALLBACK` (`'en'`): the locale created in `beforeEach` through `givenLocale`.
- Test cases, all authenticated as `admin`:
  - Create with a string price (`'101.5'` becomes `'101.50'`) and an `imageUrl` matching `/images/*.png`.
  - Update with a string price (`'42'` becomes `'42.00'`). The product is first created as JSON.
  - `active: 'false'` decodes to `false`.
  - `requiresShipping: 'false'` decodes to `false`.
  - `allowBackorder` decodes on both create (`'true'`) and update (`'false'`).
  - `active` defaults to `true` when the form omits it.
  - A non-numeric price still returns 422 and leaves no uploaded file behind.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()` and `authenticateAs('admin')`. Importing it boots the real app, which registers every enabled module's `translatables`.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` sets up the test database.
- `@tests/file-sandbox` (`tests/support/file-sandbox.ts`): `emptyFileSandbox` runs in `afterEach` so each case starts with an empty upload directory.
- `@tests/images` (`tests/support/images.ts`): supplies `decodablePng` and `publicDirectory`.
- `@modules/locales/tests/factories`: `givenLocale` creates the active fallback locale.
- `tests/support/api.ts` is listed as a neighbor, but this file does not import it directly.

## Notes
- The tests assert on the returned document, not only the status. A 200 that stored `price: '101'` would return the same status and mean something quite different.
- The decoder leaves an unparseable price as the original string. That keeps the failure a 422 about the caller's input, not a `NaN` the validator has to explain.
- The comment above `UPLOAD_DIRECTORY` mentions `tests/support/setup-file-sandbox.ts` and a `!` narrowing. Neither appears in the code below it.
- The locale fallback `en` relies on `.env-example`.

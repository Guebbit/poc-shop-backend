---
source: tests/integration/image-acl.test.ts
source_sha256: 2af8fa762628c9f79ef2e7134355824bbe15045855a476fe0fdb2405d30da7a0
context_sha256: fb0797c582937659f50ba3d2bfbf80de6fa40e6e16a6e626d99d520d9f75cc1e
generated_at: 2026-12-14T15:38:42.093938+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/image-acl.test.ts

## Purpose
Integration test guarding the rule that a client may never name a path in the image store. If a write could set `imageUrl` to another record's file, a later replace or clear would delete that victim's file. The test drives every write endpoint that accepts an image, over the real routes and in both JSON and multipart encodings. Its key assertion is on the filesystem: the victim's file survives.

## Key elements
- `PUBLIC_DIRECTORY` / `fileExists(url)`: map a stored `/images/<name>` URL to the on-disk public directory and check whether the file still exists.
- `PNG_BYTES`: a decodable PNG built once in `beforeAll`. Uploads are digested inline by sharp when no broker is present, so the bytes must be valid.
- `Door` interface and `doors` table: each row is a write endpoint with its method, route resolver, caller role (`user` or `admin`) and a minimal valid body. The rows are `PATCH /account`, `PUT /account`, `POST /users`, `PATCH /users/{id}` and `PUT /users/{id}`. The minimal body means a 422 can only come from the image.
- `beforeEach`: seeds the `en` locale and authenticates as admin and user. It then creates a "victim" user through multipart upload and records `victimUrl` and the create status.
- `send(door, encoding, imageUrl)`: builds the request as JSON or multipart. In multipart, objects are JSON-stringified and other values are `String()`-ed.
- `describe.each(doors)` with `it.each(['json','multipart'])`: expects 422, `imageUrl` named in the error body, and the victim file still present.
- Conditional products block: runs only if `isDeployed('products')`. It checks that `POST /products`, `PUT /products/{id}` and `PATCH /products/{id}` return 422 for a client-named `imageUrl` in both encodings, and that the victim file survives.
- `what stays allowed`: confirms the permitted behaviours.
  - `imageUrl: null` clears the record's own image and deletes that file, but not the victim's.
  - Omitting `imageUrl` leaves the image alone.
  - A PUT without `imageUrl` keeps the image, while an explicit `null` clears it.
  - A multipart upload sets the image.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()` (the request client) and `authenticateAs(role)` (returns a bearer token and user).
- `@tests/file-sandbox` (`tests/support/file-sandbox.ts`): `emptyFileSandbox` runs in `afterEach` to clear stored files between tests.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` prepares the test database.
- `@modules/locales/tests/factories` (`src/modules/locales/tests/factories.ts`): `givenLocale('en')` seeds the locale.
- `@tests/images` (`tests/support/images.ts`): `decodablePng()` and `publicDirectory()`.
- `@tests/paths` (`tests/support/paths.ts`): `isDeployed('products')` gates the products tests.
- `tests/support/api.ts` is listed as a neighbor, but this file does not import it directly. Its only visible link is through `@tests/http`, which this file uses.

## Notes
- The file's comments say `tests/support/setup-file-sandbox.ts` sets the public directory before any test file's top-level code runs, so `publicDirectory()` is never actually unset here.
- The victim-exists check is a separate `it`, not an `expect` in the hook. This is deliberate, so a failure is attributed to a test.
- Because the products tests are conditional on `isDeployed('products')`, they don't appear at all when that module isn't deployed.
- In the products test, the multipart body omits several fields that the JSON body includes (for example `purchasable` and `categories`).

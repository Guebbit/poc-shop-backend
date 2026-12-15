---
source: tests/unit/infrastructure/surfaces/create-update-controller.test.ts
source_sha256: ff76d2fbfc5fb427781943d4a60953f98908907ed347b9193e5621bb6af312d1
context_sha256: 2900c9a4fff4f41368eb58e9a538b2c83969507cb95e37add447c5347427d984
generated_at: 2026-12-14T16:31:40.297781+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/surfaces/create-update-controller.test.ts

## Purpose
Unit tests for `createUpdateController`, the shared PUT/PATCH controller factory. They pin the pipeline described in the module docblock: PUT fills every omitted clearable field with `null` before calling the module's own `update()`, while PATCH passes only what the caller sent. `clearableFields` is also tested directly, since every route's PUT depends on it and a route-level test that never omits a field would miss a mutant in it.

## Key elements
- `makeController(overrides, idSource?)`: builds a controller over a small zod schema. The default `update()` is a `jest.fn` that succeeds. The id source defaults to `{ notFoundKey: 'widgets.not-found' }`.
- `makeRequest(body, id, multipart, ifMatch, method)`: an Express `Request` stub with `params.id`, `body`, `is('multipart/form-data')` and `get('If-Match')`.
- `replaceSchema` / `patchSchema`: a strict PUT schema with a required `title`, a nullable optional `note` and a non-nullable optional `featured`. The PATCH schema is its `.partial()`.
- `VALID_ID`: a valid ObjectId string. `requireId` answers a bad id with a 404.
- `savingUpdate(write)`: an `update()` that calls `fencedSave` on a row loaded at `LOADED_REVISION` (4), the way a real service does.
- `makeResponse()`: extends the response stub with `setHeader` and `req.headers`, so the `ETag` header can be set.
- `describe('createUpdateController')` covers:
  - PUT null-filling of omitted clearable fields.
  - `completeReplace`, which receives the filled change-set and whose result is what `update()` gets.
  - `keptWhenOmitted`, where an omission is dropped but an explicit `null` still passes.
  - PATCH never running `completeReplace` and not filling anything.
  - Multipart boolean decoding via `input.booleans`.
  - A 404 for a malformed id, answered before the body is read.
  - A 422 for a schema violation.
  - Service refusals such as 409 passing through.
  - Responses going through `present()`.
  - `idFrom` as an id source for self-service resources.
- `describe('clearableFields')`: asserts that only `note` is listed, which are the fields that accept `null`.
- `describe('createUpdateController — conditional writes')`: covers `If-Match` handling. A stale value gives 412 with no write. A matching version writes and gives 200. An unversioned resource ignores a stale `If-Match`. The file is cut off partway through this group.

## Relationships
- `src/infrastructure/surfaces/create-update-controller.ts`: the module under test (`clearableFields`, `createPatchController`, `createUpdateController`, `UpdateControllerSpec`, `UpdateIdSource`).
- `src/infrastructure/http/response.ts`: `generateSuccess` and `generateReject` build the results the mocked `update()` returns.
- `src/infrastructure/persistence/versioning.ts`: `fencedSave` is used in `savingUpdate` to exercise the real optimistic-concurrency (`If-Match` / 412) path.
- `tests/support/express.ts`: `makeResponseStub` supplies the response stub.
- `tests/support/stub.ts`: `asStub` casts the partial request object to `Request`.

## Notes
- The test names say `fillOmittedWithNull` is pinned on its own. In the visible portion it is covered only through the PUT cases, and it is not imported here.
- `createPatchController` is imported, but no use appears in the visible portion.
- Because the id check runs before body parsing, a bad id with an invalid body still gets a 404, not a 422.
- The `If-Match` value in the matching-version case is `"4.x"` (the revision plus a suffix), so the test appears to tolerate a suffix after the revision number.

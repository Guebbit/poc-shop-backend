---
source: src/modules/notes/tests/contract/api.contract.test.ts
source_sha256: 6a58ad1e9cc0a6643776ab380e199a944b838c5de91f0965dd9035f562f6f409
context_sha256: 1d31f403a0f4210aeda68626c3f8e35601bd9264a1d8fb1e8e99c6c3510b97d4
generated_at: 2026-12-14T13:04:36.757753+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/contract/api.contract.test.ts

## Purpose
Contract tests for every `/notes` route over HTTP, judged against `openapi.yaml`. The suite checks that each declared response is actually reached. It covers one open read (a published note is readable by anyone) and signed-in routes narrowed by who is asking. Someone else's note gives 404, never 403, so an id reveals nothing about ownership. Behavioural rules belong to the integration suite.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `beforeAll` / `afterEach`: build `PNG_BYTES` from `decodablePng()` (a real, decodable PNG, because uploads are digested inline when there is no broker), and run `emptyFileSandbox` after each test.
- `MALFORMED_ID`: a string that no ObjectId can be built from.
- `aStranger()`: returns `{ id }` for a random owner, since the module reads nobody else's data.
- `A_NOTE`: the default `{ title, body }` payload.
- `createViaApi(bearer, body)`: creates a note through `POST /notes`. It throws with the status and body if the response is not 201, and returns `{ id }`.
- `statusOf(request)` and `etagOf(request)`: await a supertest request and return its status or its `ETag` header.
- `NO_ACTIONS`: the all-`false` `actions` object (publish, archive, unarchive, update, delete) shown to a caller who may do nothing with a note.
- `describe` blocks visible in this excerpt:
  - `POST /notes`: creates a draft owned by the caller, with a `location` header pointing at it. `user` and `unverified` get 403 because authoring is staff-only, while `manager` can also create. An invalid body gets 422, and a whitespace-only title gets a field-level 422 with `details: { field: 'title' }`.
  - `GET /notes and POST /notes/search`: pagination meta, no listing of other people's notes, an admin lists everyone's, filtering by `status` plus `sort`, 422 for an invalid status, and search through the DTO form.
  - `GET /notes/{id}`: an owner's draft is returned with an ETag, and someone else's note gives 404. A published note is open to anonymous callers and to signed-in strangers (the latter see `NO_ACTIONS`). Anonymous callers get 404 for draft and archived notes, an owner can read their own archived note, a holder of `display:Note` (admin) can read any draft, and a missing id gives 404.
  - `PUT and PATCH /notes/{id}`: starts with the replace case.

## Relationships
- `../factories` provides `createNote` (and `readNote`, imported) to seed notes directly with a given `userId` and `status`.
- `@types` (`src/types/index.ts`) provides `NoteStatus` (`draft`, `published`, `archived`).
- `@tests/http` (`tests/support/http.ts`) provides `api`, `authenticateAs` and `authenticateAsRole`.
- `@tests/contract` is imported for its side effects and wires the OpenAPI contract checking.
- `@tests/setup-test-db`, `@tests/file-sandbox`, `@tests/ids` (`MISSING_ID`), `@tests/replay` (`sendTwice`) and `@tests/images` (`decodablePng`) supply the test database, file cleanup, a missing id, request replay and PNG bytes.
- `tests/support/api.ts` appears among the neighbors, but this file does not import it directly.

## Notes
- Bare 401, 403 and malformed-id cases are deliberately left out. The authorization sweep (`tests/contract/authorization-contract.test.ts`) covers 401/403 for every role, and `tests/integration/malformed-ids.test.ts` covers malformed ids. A case belongs here only if it checks more than the status, such as an error `code` or a row left untouched. A module copied from this one should not add those cases back.
- The 403 case for customers in `POST /notes` is an exception to the rule above because it asserts the staff-only policy.
- Setup uses `createViaApi` when the payload under test should be what the app produces, and the `createNote` factory when ownership or status has to be forced.

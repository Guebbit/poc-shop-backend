---
source: tests/integration/bad-bodies.test.ts
source_sha256: ff79425d5cdf39bac1c80a886d2a06bf494d799e479b5c95bcb9b7d38b2710a4
context_sha256: f13c68222b63e9055870e75dc0d020c37dfd01d2520904516f2e9aa8062f4914
generated_at: 2026-12-14T15:34:09.176282+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/bad-bodies.test.ts

## Purpose
Integration tests pinning what a request with a bad body receives: the right 4xx status, and never a 500. A client error must be distinguishable from a server fault in metrics and alerting. It also covers hostile-content cases (depth, `__proto__`) that need the same harness. The header documents the status table (413 oversize, 400 malformed JSON, 422 non-object JSON, 415 unreadable charset/encoding or undeclared content-type, 400 malformed multipart, and "the route's own answer" for no content-type).

## Key elements
- `setupTestDb()` — called at module level; the database is emptied between tests.
- `OVERSIZED_BODY` — JSON string of about 200kb, past `NODE_JSON_BODY_LIMIT` (100kb by default).
- `adminBearer` — lazily signs in an admin once per test, memoized in `signedIn` and reset in `beforeEach`.
- `BODY_READING_ROUTES` — routes that read `request.body` without Zod parsing first (`/notes`, `/notes/{id}/cover`, `/account/login`, `/account/signup`, `/account`, `/users`). Each has an optional `authorize` function. Multipart routes are included on purpose, because multer does nothing when the content-type is not multipart.
- `DOORS` — one guarded POST (`/notes`) and one public POST (`/account/login`). App-level refusals must hold on both.
- `credentialOf(authorize)` — builds the `Authorization` header, or an empty object.
- `describe('a body the parser refused')`:
  - 413 (`CONTENT_TOO_LARGE`) and 400 (`BAD_REQUEST`) on both doors.
  - 422 (`VALIDATION_ERROR`) for the bodies `5`, `"x"`, `true`, `null` and `[]`, across POST, merge-patch and search routes.
  - 415 for a body sent to an action POST that declares none (`/notes/{id}/publish`).
  - 415 (`UNSUPPORTED_MEDIA_TYPE`) for an unreadable charset and an unreadable content-encoding.
  - A contract check that the bundled `openapi.yaml` lists `415` under each door's POST `responses`, referencing `UnsupportedMediaType`.
  - A check that error bodies do not leak parser text (`JSON`, `position`).
- `describe('a malformed multipart body')` — defines `UPLOAD_ROUTES` (cover, `/account`, `/users/{id}`) and `MALFORMED_BODIES` ("no boundary", "cut short"). The shown content ends partway through this block.

## Relationships
- `@tests/http` (`tests/support/http.ts`) — supplies `api()` (the request client) and `authenticateAs(role)`.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) — `setupTestDb()` resets the DB per test.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`) — `createUser` and `PLAIN_PASSWORD`, imported for fixtures.
- `@tests/problem` (`tests/support/problem.ts`) — `withoutInstance`, imported for comparing problem responses.
- `@tests/ids` (`tests/support/ids.ts`) — `MISSING_ID`, a well-formed ID that does not exist, used in URLs.
- `@tests/stub` (`tests/support/stub.ts`) — `asStub`, imported.
- `tests/support/api.ts` — a graph neighbor, but not directly imported in the visible portion.

## Notes
- Express 5 leaves `request.body` `undefined` (not `{}`) when no parser matched. An unguarded destructure then throws synchronously. The fix is a guard at each read, not a 400. A request with no content-type reaches its route and gets that route's own answer, which is 422 for a create.
- Login with no body is deliberately not the same answer as a wrong password, because of account enumeration. The file's enumeration test covers this.
- Errors are built from real headers against the real parser, not hand-set `.status` on an `Error`.
- `charset=utf-7` is accepted and `charset=utf-32` returns 400 `entity.parse.failed`, so neither is used as a 415 case.
- The 415 contract assertion checks the operation's own `responses`, not just the component. 415 reaches the spec only through `x-app-level-responses`.
- Error messages must remain constants of ours. Forwarding body-parser's text is the habit that eventually leaks driver errors.

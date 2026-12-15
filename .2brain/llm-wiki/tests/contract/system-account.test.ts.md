---
source: tests/contract/system-account.test.ts
source_sha256: c08a38a465668a7bba3137da016c1fce9a13a7c4e9f994801f65cebd039066eb
context_sha256: 9b402de1c039e647f20747f3a8db7445b6e3cb5632806c74abcde2699532ad79
generated_at: 2026-12-14T15:20:10.752230+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/system-account.test.ts

## Purpose
A contract test that checks the 422 error envelope returned by an unauthenticated route that validates a request body. It was split out of `system.test.ts` because `POST /account/login` is an open route that validates a body, and the notes module has no such route. The case therefore needs the `account` module.

## Key elements
- `// requires-module: account` header comment: declares that the test depends on the `account` module.
- `setupTestDb()`: called at top level to set up the test database.
- `describe('error envelopes')` with one test, `matches the 422 contract for an invalid payload`: sends `POST /account/login` with `{ email: 'not-an-email' }` and asserts `response.status` is `422`.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`): imported for side effects only. Nothing is used by name from it.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `@tests/http` (`tests/support/http.ts`): provides `api()`, which builds the request client used for the POST.
- `tests/support/api.ts`: the file does not import it directly.

## Notes
- The test asserts only the status code. The envelope's shape is not checked in this file, so any such check would have to come from the side-effect import of `@tests/contract`.
- The imports use `@tests/...` path aliases rather than relative paths.

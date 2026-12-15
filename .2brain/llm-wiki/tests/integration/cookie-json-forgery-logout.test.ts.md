---
source: tests/integration/cookie-json-forgery-logout.test.ts
source_sha256: 519380ab0a67a649057dafe520c6d1a471200057584bff7c991c9be2c035e9e2
context_sha256: 3004bd518e5200d87958e963c1eec85d9107b02b02c9e158e650925a76f3a245
generated_at: 2026-12-14T15:35:28.138060+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/cookie-json-forgery-logout.test.ts

## Purpose
An integration test that checks a forged `j:`-prefixed session cookie is handled safely on a real route. `cookie-parser` turns `j:{...}` cookies into parsed JSON, so a cookie like `j:{"$ne":null}` can reach a controller as an object. Reading the cookie must yield a string or nothing, so that no object reaches a Mongo filter or string method and causes a 500. The kernel cookie reader itself is covered separately in `cookie-json-forgery.test.ts`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `describe('a j: cookie on a credential route')` with one test: POSTs to `/account/logout` with the cookie `${SESSION_COOKIE}=` followed by the URL-encoded value `j:{"$ne":null}`, and expects status `204`. The cookie is read as "no session", not as an object.
- `api()`: the HTTP test client used to send the request.
- `SESSION_COOKIE`: the session cookie name, used to build the forged header.

## Relationships
- `src/kernel/cookies.ts`: supplies `SESSION_COOKIE`. The behavior under test is the kernel's cookie reading, exercised here through the logout route.
- `tests/support/http.ts`: provides `api()`, imported via the `@tests/http` alias.
- `tests/support/setup-test-db.ts`: provides `setupTestDb()`, imported via the `@tests/setup-test-db` alias.
- `tests/support/api.ts`: listed as a graph neighbor, but this file does not import it directly.

## Notes
- The test covers the route level only. Unit-level coverage of the cookie reader is in the sibling `cookie-json-forgery.test.ts`.
- The cookie value is passed through `encodeURIComponent`, so it reaches the server as a valid cookie header.
- A 204 means the logout route treated the forged cookie as having no session. A 500 would mean the parsed object leaked through.

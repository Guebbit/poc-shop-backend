---
source: tests/support/notification-stream.ts
source_sha256: 7c1440378f14ea11ba8347e00862d61a15e5563c0efaa52b5a08cfdc3b0124b4
context_sha256: 80ada2bc3b6465d131ba6882e8d5b0c623988186aaffbac4f3e79958b18ad1dd
generated_at: 2026-12-14T16:02:35.632562+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/notification-stream.ts

## Purpose
Test helpers for reading `GET /notifications/stream`, the endless SSE response, just far enough for a test to assert on it. The notifications contract test and the isolation sweep both use it to open the stream, wait for a specific event, and authenticate as a real user.

## Key elements
- `untilEvent(event, onOpen)` — returns a response parser (`(response, callback) => void`) for supertest's custom-parser hook.
  - It accumulates the raw SSE text and destroys the stream once the text contains `event: <event>` and ends with `\n\n`.
  - On `close` or `end` it calls back once with `(null, text)`.
  - `onOpen` runs once the headers have arrived, which is when the stream is registered. A notification written from it is therefore one the stream must deliver.
  - If `onOpen` rejects before the response has settled, the callback receives that error (wrapped in `Error` if needed) along with the text collected so far.
- `sessionCookie(identity)` — creates a `customer` user through `createUser`, then logs in via `POST /account/login` with `PLAIN_PASSWORD`. It returns `{ user, cookie }`, where `cookie` is a `__Host-session=<value>` string extracted from the login response's `Set-Cookie`.

## Relationships
- `tests/support/http.ts` supplies `api()`, used for the login request. It is imported via the `@tests/http` alias.
- `tests/support/cookies.ts` supplies `setCookie(response, name)`, used to read the session cookie from the login response.
- `src/modules/users/tests/factories.ts` supplies `createUser` and `PLAIN_PASSWORD`.
- `src/modules/notifications/tests/contract/api.contract.test.ts` and `tests/contract/ownership-shop.contract.test.ts` are the consumers that open the stream with these helpers. The module doc names a contract test and an isolation sweep.

## Notes
- The doc comment calls the cookie a `jwt` session cookie, but the code reads and returns `__Host-session`. If the doc and the code disagree, the code is authoritative.
- If the cookie is missing from the login response, `sessionCookie` returns `__Host-session=` with an empty value instead of throwing.
- The parser only settles once, via a `settled` flag. This guards against `close`, `end` and an `onOpen` rejection all firing.
- `EventSource` can carry only cookies, which is why the helper authenticates with a cookie rather than a header.

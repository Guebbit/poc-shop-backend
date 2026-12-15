---
source: tests/integration/dead-session-cookie-is-private.test.ts
source_sha256: 9983781ad1b272099a0a0dd5d5bd4193c47f9036392c005bc278f11e37063cf1
context_sha256: 8d973f661c998be06a710bacee9af606be876133f38bcc76df80e012b0f2ef37
generated_at: 2026-12-14T15:36:05.422103+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/dead-session-cookie-is-private.test.ts

## Purpose
Integration test that checks caching behavior when a request to a public cached read (`GET /locales/en`) carries a dead session cookie in cookie session mode. `getAuth` clears the cookie and continues as a guest. The response must then be `private`, because a shared cache could otherwise replay the cookie-clearing `Set-Cookie` to every visitor and log them out (RFC 9111 §7.3). A visitor who sends no cookie must still get the shared, cacheable answer.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `beforeEach`: sets `NODE_SESSION_MODE` to `cookie` through `setEnvironment`.
- `signedInWithCookie()`: local helper. It creates a verified user, posts to `/account/login` with `PLAIN_PASSWORD`, and finds the `__Host-session=` `Set-Cookie`. It throws if none is set. It returns the user and the `name=value` part as the `Cookie` header.
- `describe('GET /locales/en in cookie mode')`:
  - With the user's sessions dropped, a request with the old cookie returns 200, a `__Host-session=;` clear in `Set-Cookie`, and `Cache-Control: private, no-cache`.
  - A request with no cookie sets no cookie and gets `Cache-Control: public, no-cache`.
- `describe('Vary on a public read')`:
  - In cookie mode, `Vary` contains `Cookie`.
  - After switching to `jwt` mode, `Vary` does not contain `Cookie`.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()`, the HTTP client used for all requests.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb()`.
- `@tests/environment` (`tests/support/environment.ts`): provides `setEnvironment()` to switch the session mode.
- `src/modules/users/tests/factories.ts`: provides `createUser` and `PLAIN_PASSWORD`.
- `src/modules/account/tests/factories.ts`: provides `dropAllSessions(userId)`, which makes the cookie dead.
- `tests/support/api.ts` is listed as a neighbor, but this file does not import it directly.

## Notes
- The cookie name `__Host-session` is hard-coded in both the helper and the assertions.
- The test relies on `/account/login` setting a real session cookie, so a login failure surfaces as the helper's "the login set no session cookie" error.
- The `Vary: Cookie` tests cover the same cache-correctness concern: in cookie mode the cookie decides who the caller is, so shared caches must key on it.

---
source: tests/integration/journeys/social-login-with-a-second-factor.test.ts
source_sha256: 022c1f8813ef2cce4fc8dfd770f33e35e89ec0490c0c31d95b9c1e3e042ebd4a
context_sha256: 94c6f48427a150946dbce0fa3eb615b10bc629ed63a87c3ecd6a53929a15de3a
generated_at: 2026-12-14T15:41:04.299035+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/social-login-with-a-second-factor.test.ts

## Purpose
An end-to-end journey test for social (OAuth) sign-in on an account that has TOTP two-factor authentication enabled. It checks that after the provider callback no session is issued. Instead, a challenge cookie is set, and only a correct TOTP code exchanges that cookie for a session.

## Key elements
- **`setupTestDb()`**: called at module level to prepare the test database.
- **`beforeAll`**: registers the `'fake'` OAuth provider via `registerOAuthProvider`, backed by `fakeOAuthProvider`.
- **`socialSignIn()`**: helper that runs one start-to-callback round trip against `/account/oauth/fake`. It follows the redirect location and replays the `__Host-oauth_state` and `__Host-oauth_verifier` cookies by hand.
- **The single `it(...)` test**, which walks through these steps:
  1. The first social sign-in creates a verified account and sets a `__Host-session` cookie.
  2. The test sets up and confirms TOTP at `/account/2fa/methods/totp/setup` and `/confirm`.
  3. The second social sign-in redirects with `mfaRequired=1`, sets no session, and sets a `__Host-oauth_mfa_challenge` cookie.
  4. `POST /account/login/2fa` with a wrong code returns 422. With the right code it returns 200 and a session cookie.
  5. Using that session, the test checks `GET /account` (email `oauth.demo@example.com`, with `verifiedAt`), `GET /account/oauth/links` (only `fake`) and `GET /account/sessions` (length 2).
  6. Reusing the spent challenge returns 401.

## Relationships
- `scenarios/support/doubles/account/oauth-fake.ts`: supplies `fakeOAuthProvider`, the stand-in provider.
- `src/modules/account/oauth/providers/index.ts`: supplies `registerOAuthProvider`, used to register the fake under the name `fake`.
- `tests/support/http.ts`: supplies `api()` and `bearerForCookie`, which turns a session cookie into an `Authorization` bearer value.
- `tests/support/cookies.ts`: supplies `cookieHeader` and `setCookie` for reading and forwarding cookies.
- `tests/support/body-of.ts`: supplies `bodyOf`, which parses responses against the zod response schemas used in the test.
- `tests/support/totp.ts`: supplies `codeFor(secret, n)`, which generates the TOTP codes.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`.
- `tests/support/contract.ts`: imported for its side effects (`@tests/contract`).
- `tests/support/api.ts`: listed as a neighbor, but the file does not import it directly.

## Notes
- Cookies are copied manually because supertest's agent does not replay `__Host-` cookies over http.
- The setup and login steps use `codeFor(secret, 0)` and `codeFor(secret, 1)`. The second argument looks like a time-step offset, so the login code differs from the confirmation code. This is inferred from usage, not shown in the file.
- The `sessions` length of 2 covers the first sign-in's session and the one created by the 2FA login.

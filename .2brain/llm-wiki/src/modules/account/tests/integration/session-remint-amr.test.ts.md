---
source: src/modules/account/tests/integration/session-remint-amr.test.ts
source_sha256: 9e953e91352504efc1413146105b6fa89b19e26954f03374a3f4f3799fbb8640
context_sha256: ca948a7967f779d0062d78f7f9373f19e6a868af5173e55ee556cf65b7c9401d
generated_at: 2026-12-14T11:55:01.278776+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/session-remint-amr.test.ts

## Purpose
Integration tests that pin down what each session-replacing path claims in the `amr` (authentication methods) of the refreshed `__Host-session` cookie. Confirming or disabling a second factor with a code adds `otp` to what the caller held. A password change claims `['pwd']` alone. A login challenge that names no proof is refused. Nothing is defaulted.

## Key elements
- `sessionWith(userId, amr)`: mints a session directly from the token layer with `continueSession` and `createAccessToken`. It returns `{ bearer, cookie }`. The file's comment says this is a re-mint, so no guard applies.
- `amrOfCookie(response)`: reads the `__Host-session` cookie from a response, decodes the JWT with `decodeJwt`, and returns its `amr` claim. It throws if the response sets no session cookie.
- `armedAccount()`: creates a verified user, runs TOTP setup and confirm over HTTP, and calls `forgetSessionEpoch`. It returns `{ user, secret }`.
- Test group `the proofs a re-minted session claims`:
  - `POST /account/2fa/methods/totp/confirm` returns `['pwd', 'otp']`.
  - `POST /account/2fa/disable` with a code returns `['pwd', 'otp']`.
  - `POST /account/password` returns 200 and `['pwd']`, even though the old session held `['pwd', 'otp']`.
- Test group `a login challenge that names no proof`: a challenge token planted with `plantToken` is sent to `POST /account/login/2fa` with a valid code. The test expects a 401 and no session cookie.

## Relationships
- `src/modules/account/session/jwt.ts`: supplies `continueSession` and `createAccessToken`, used to build test sessions. It is imported as `../../session/jwt`.
- `src/modules/account/token-types.ts`: supplies `MFA_CHALLENGE_TOKEN_TYPE`, used to plant the challenge token.
- `src/modules/account/tests/factories.ts`: supplies `plantToken`, which inserts the amr-less challenge.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`.
- `tests/support/*`:
  - `http` provides `api()`, the supertest client.
  - `setup-test-db` provides `setupTestDb()`, which is called at module load.
  - `totp` provides `codeFor(secret, offset)`.
  - `cookies` provides `setCookie`.
  - `session-epoch` provides `forgetSessionEpoch`.
- The `tests/support/api.ts` neighbor is not imported here. The file imports `api` from `@tests/http`.

## Notes
- `codeFor` is called with offset `0` for confirming and `1` for the later disable and login codes. Presumably this keeps the later codes from reusing the confirm code's time step. The file does not say so.
- `forgetSessionEpoch(bearer)` runs in `armedAccount` after TOTP confirmation. Its internals are not shown here.
- The `amr` checks are exact array equality, so the order matters: `['pwd', 'otp']`.

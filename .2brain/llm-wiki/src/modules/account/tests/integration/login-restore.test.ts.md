---
source: src/modules/account/tests/integration/login-restore.test.ts
source_sha256: 66f3e8046b98c8c5d5758f632c6a6c3e60c8ea49d695c55d37dcd0669dede844
context_sha256: 6d8492f50d28583ad4d2ba3415b65f62da27fd14c02e72c455580bca653caf5a
generated_at: 2026-12-14T11:50:10.409333+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/login-restore.test.ts

## Purpose
HTTP-level integration tests for signing in to an account that is in its deletion grace period. Valid credentials produce no session. Instead the server returns a claim check (`challenge`), and `POST /account/login/restore` then cancels the deletion and starts the session. The file covers the password flow, the TOTP second-factor flow and the OAuth callback flow.

## Key elements
- `setupTestDb()` and `beforeAll` — set up the test DB and register the fake OAuth provider under the name `'fake'`.
- `daysFromNow(days)` — returns a date relative to now (negative means in the past).
- `pendingAccount(overrides)` — creates a verified user and calls `accountUserService.scheduleOwnDeletion` with an epoch one minute ago and a purge date 20 days ahead.
- `signIn(email, password)` — `POST /account/login`.
- `armTotp(email)` — signs in, then runs TOTP setup and confirm over HTTP (before the account is locked) and returns the secret.
- `claimCheck(email)` — creates a pending account, signs in and returns the `challenge`.
- Test groups:
  - **`POST /account/login` in grace:**
    - Returns `200 { deletionPending, challenge, expiresAt, purgeAt }`, with no cookie, no session rows, and the account still `deletedBy: 'owner'`.
    - A wrong password gets the same 401 body as an unknown user (compared via `withoutInstance`).
    - A banned account, or one past `purgeAt`, gets a plain 401, and both responses have the same body.
  - **`POST /account/login/restore`:**
    - Restores the account and starts a session. `deletedAt` and `purgeAt` are cleared, and the returned token works on `GET /account`.
    - A claim check can't be reused.
    - Unknown, expired and missing challenges all return 401.
    - If `purgeAt` passes after sign-in, the restore returns 401 and the account stays locked.
  - **Pending account with TOTP:** the first login returns `mfaRequired`. `POST /account/login/2fa` then returns `deletionPending`, and the restore returns 200.
  - **OAuth callback:** redirects to a URL with `deletionPending=1`, `purgeAt` and `expiresAt` query params. It sets the `__Host-oauth_deletion_challenge` cookie and no `__Host-session` cookie. Restore then works from that cookie with an empty body.

## Relationships
- `@tests/http` (`api`), `tests/support/cookies.ts` (`cookieHeader`, `setCookie`), `tests/support/totp.ts` (`codeFor`) and `tests/support/problem.ts` (`withoutInstance`) provide the HTTP, cookie, TOTP and error-body helpers.
- `tests/support/setup-test-db.ts` provides the DB lifecycle.
- `src/modules/users/tests/factories.ts` provides `createUser`, `PLAIN_PASSWORD` and `userRepository`. `src/modules/users/repository.ts` is the repository behind it, and the tests use it to read state, link OAuth accounts and back-date `purgeAt`.
- `src/modules/users/friends/account.ts` provides `accountUserService`, whose `scheduleOwnDeletion` puts accounts into the grace state.
- `src/modules/account/tests/factories.ts` provides `plantToken` (seeds an expired restore token) and `sessionRowsOf`.
- `src/modules/account/token-types.ts` provides `DELETION_RESTORE_TOKEN_TYPE`.
- `src/modules/account/oauth/providers/index.ts` provides `registerOAuthProvider`, and `scenarios/support/doubles/account/oauth-fake.ts` provides the fake provider it registers.
- `tests/support/api.ts` is a listed neighbor, but this file imports `api` from `@tests/http`.

## Notes
- The tests check that the 401 responses for wrong password, banned account and lapsed grace are indistinguishable. This avoids leaking account state.
- In the 2FA flow the second factor is asked once, before the claim check. Only the spent MFA cookie is cleared, and no session cookie is set.
- `armTotp` must run before deletion is scheduled, because it needs a normal login on an account that isn't locked yet.

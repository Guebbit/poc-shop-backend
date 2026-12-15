---
source: src/modules/account/tests/integration/session-epoch.test.ts
generated_at: 2026-12-14T11:54:16.873931+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/session-epoch.test.ts

## Purpose
Integration tests for the session epoch (`tokensValidAfter`). A token minted before the epoch is refused, whether it is an access token or a refresh token. Each "I may be compromised" event moves the epoch. The tests use the real clock. The token claim and the epoch are compared in whole seconds, so cases that need "before the bump" wait just over a second.

## Key elements
- `PAST_THE_SECOND_MS` (1100): a delay long enough that every `auth_time` already minted falls before an epoch set now.
- `nextSecond()`: sleeps so the next token is stamped in a later whole second.
- `loginAs(email)`: posts to `/account/login` and returns a `Bearer` access token plus the `__Host-session` refresh cookie as a `Cookie` header.
- `statusWith(bearer)`: calls `GET /account` and returns the status code (200 while the token is live, 401 once it is not).
- `changedAccount()`: builds a user whose email was changed away from `old@example.com`, with a live `email-change-undo` token (`undo-me`).
- Test groups (`describe` blocks):
  - **A token minted before the epoch**:
    - It is refused as an access token.
    - It is refused at `/refresh` even though the refresh token is still stored.
    - An older bump arriving late does not lower the epoch.
  - **The events that move the epoch**:
    - A password change keeps the caller working through a re-minted session and kills other devices. The caller's old access token also dies.
    - Logout-all signs the caller out with no re-mint and clears the cookie.
    - Logout-all fails with a 5xx and clears no cookie when the revocation read fails, and other sessions stay live.
    - A plain logout leaves other devices alone and leaves `tokensValidAfter` unset.
    - Confirming a TOTP 2FA factor kills other sessions and their refresh tokens, and the actor gets a fresh refresh cookie.
    - A completed password reset purges pending one-time tokens, challenges and sessions, and sets the epoch.
    - Re-authenticating retires the refresh token it was given.
  - **"This wasn't me"** (`/account/email-change/undo`): the sessions end before the address is touched. This holds even when the old address was taken (409). The `account.sessions_revoked` outbox event is emitted with reason `email-change-undo`, even when the restore fails.
  - **A credential change moves the epoch in its own write**: `bumpSessionEpoch` is mocked to reject. Visible cases include email-change confirm; the rest of the file is not shown here.

## Relationships
- `tests/support/*`: `api` (`http`), `setupTestDb`, `setEnvironment`, `codeFor` (`totp`) and `cookieHeader` (`cookies`) drive HTTP requests, DB setup, environment config, TOTP code generation and cookie handling.
- `src/modules/users/friends/account.ts`: `accountUserService` is called directly for `bumpSessionEpoch`. Its `findAuthenticatableById` and `bumpSessionEpoch` are also spied on or mocked.
- `src/modules/users/repository.ts` and `src/modules/users/tests/factories.ts`: `userRepository` reads `tokensValidAfter` and updates `previousEmail`. `createUser`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD` build fixtures.
- `src/modules/account/tests/factories.ts`: `plantToken`, `sessionRowsOf` and `tokenRowsOf` seed and inspect token and session rows.
- `src/kernel/outbox.ts`: `outboxEventModel` and `settleOutboxNudges` let the tests assert on the `account.sessions_revoked` event.

## Notes
- `NODE_MAIL_TRANSPORT` is set to `outbox` before each test.
- The tests depend on real one-second waits, so they are slow. Using fake timers would break the whole-second comparison.
- The logout-all failure test mocks `findAuthenticatableById` so the guard's first read succeeds and the service's second read rejects.
- The "own write" group restores all mocks in `afterEach`.

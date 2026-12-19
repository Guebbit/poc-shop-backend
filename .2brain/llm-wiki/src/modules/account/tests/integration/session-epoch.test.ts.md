---
source: src/modules/account/tests/integration/session-epoch.test.ts
generated_at: 2026-12-19T11:18:02.917341+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/session-epoch.test.ts

## Purpose
Integration tests for the session epoch (`tokensValidAfter`). A token minted before the epoch is refused, whether it is an access token or a refresh token. Each "I may be compromised" event moves the epoch. The tests use the real clock, because the token claim and the epoch are compared in whole seconds. A case that needs "before the bump" therefore waits just over one second.

## Key elements
- `setupTestDb()` and a `beforeEach` that sets `NODE_MAIL_TRANSPORT=outbox`.
- `PAST_THE_SECOND_MS` (1100) and `nextSecond()`: sleep so the next token is stamped in a later whole second.
- `loginAs(email)`: posts to `/account/login` and returns the `bearer` header plus the `__Host-session` refresh cookie as a `Cookie` header.
- `statusWith(bearer)`: returns the status of `GET /account` (200 while the token is live, 401 once it is not).
- `changedAccount()`: builds a user whose email was changed to `new@example.com`, with `previousEmail` set to `old@example.com` and a live `email-change-undo` token (`undo-me`).
- `describe('a token minted before the epoch')`: calls `accountUserService.bumpSessionEpoch` directly. It checks that the access token and `/account/refresh` both return 401 after the bump, even though the refresh token is still stored. It also checks that an older bump arriving late does not lower the stored epoch.
- `describe('the events that move the epoch')`:
  - A password change keeps the caller working through a re-minted session and returns 401 for the old tokens and other devices.
  - Logout-all returns 204, signs the caller out too, and clears the cookie with no re-mint.
  - Logout-all returns a 5xx when revocation fails. In that case no cookie is cleared and other sessions stay live.
  - A plain logout leaves other devices alone and leaves `tokensValidAfter` unset.
  - Confirming a TOTP 2FA factor kills other sessions and their refresh tokens, and the actor gets a fresh refresh cookie.
  - A completed password reset purges pending one-time tokens (`password`, `verify`, `email-change`, `mfa-challenge`) and all session rows, and sets the epoch.
  - Re-authenticating via `/account/reauth` retires the refresh token it was given.
- `describe('"this wasn\'t me" ...')`: covers `/account/email-change/undo`.
  - The undo returns 409 when the old address was taken in the meantime, yet all old tokens are still refused.
  - It emits an `account.sessions_revoked` outbox event with reason `email-change-undo`, even when the restore fails.
- `describe('a credential change moves the epoch in its own write')`: mocks `bumpSessionEpoch` to reject, then restores mocks after each test. Visible cases begin with `email-change confirm`.

## Relationships
- `@modules/users/friends/account` (`accountUserService`): called directly for `bumpSessionEpoch`. Its `findAuthenticatableById` is spied on, and `bumpSessionEpoch` is mocked to fail.
- `@modules/users/repository` (`userRepository`, imported via the users test factories): used to read `tokensValidAfter` and to set `previousEmail`.
- `@modules/users/tests/factories`: supplies `createUser`, `userRepository`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`.
- `../factories` (account tests, `src/modules/account/tests/factories.ts`): supplies `plantToken`, `sessionRowsOf` and `tokenRowsOf`, used to seed and inspect token and session rows.
- `@kernel/outbox`: `outboxEventModel` and `settleOutboxNudges` are used to assert the emitted `account.sessions_revoked` event.
- `tests/support/*` (`http`, `setup-test-db`, `environment`, `totp`, `cookies`): provide the HTTP client (`api`), DB setup, env override, TOTP codes and cookie-header extraction.

## Notes
- Tests that depend on ordering call `nextSecond()` so the earlier tokens fall in a strictly earlier second than the epoch.
- The logout-all failure test relies on call order. The guard's account read goes through the real implementation, and the service's own read is the second call, which rejects.
- The credential-change `describe` mocks `bumpSessionEpoch` to fail, so a change there can only end sessions if it moves the epoch in its own write rather than through that bump.

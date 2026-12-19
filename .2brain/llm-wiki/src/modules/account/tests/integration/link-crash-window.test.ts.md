---
source: src/modules/account/tests/integration/link-crash-window.test.ts
source_sha256: 26321d02117dcd6aa5f186a6200411a5f3c7c67bf352a6895904e18c3a469c3f
context_sha256: ebc91c6f1a1732eb3a9e796579fa5f581a8927f1a306c586dc23cc63dde03055
generated_at: 2026-12-19T11:17:45.042246+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/link-crash-window.test.ts

## Purpose
Integration test for the "crash window" of one-time account links (email verification, email change confirm/undo, and others). It checks that spending the link's token and the write it unlocks commit in one transaction. If that write fails, the link stays live, the account is unchanged, and retrying with the same link succeeds. Each flow gets a case that fails its own write once. The failure is injected after the spend has run, so the token row only comes back because the transaction aborted. The header links to `docs/modules/account-sessions.md#spending-a-link`.

## Key elements
- **`setupTestDb()` and `beforeEach`/`afterEach`**: set up the test DB, set `NODE_MAIL_TRANSPORT=outbox`, and restore all mocks after each test.
- **`connectionReset()`**: an `ECONNRESET` error with no driver label, so nothing retries it. It is the standard injected failure.
- **`transientFailure()`**: a `MongoServerError` labelled `TransientTransactionError`, which makes the driver re-run the whole transaction.
- **Query helpers**:
  - `holds(userId, type)` checks whether the account still has a token of that type.
  - `storedField(userId, key)` reads one field of the stored account, credentials included.
  - `addressesOf(userId)` returns `email`, `previousEmail` and `pendingEmail`.
- **Fixture builders**:
  - `pendingChange()` builds an account with `after@example.com` pending and an `email-change` token planted.
  - `changedAccount()` builds an account with a previous email and a live `email-change-undo` token.
  - `lockedAccount(email)` builds an account in its deletion grace period.
  - `armedAccount()` logs in, sets up and confirms TOTP over the API, and returns the user and their backup codes.
- **Test groups visible**:
  - Email verification link: a failed `userRepository.save` leaves the link live, and a retry returns 204.
  - Email change confirmation link: the same failure-and-retry case. A second case injects a transient error and expects the whole transaction to re-run, keeping `previousEmail` and writing exactly one `user.profile_changed` outbox event.
  - Email change confirmation, a later write failing: a failed `outboxEventModel.create` leaves the address unchanged and the token live.
  - Email change undo link: write failure and retry. When the old address is taken, the undo returns 409, keeps the link live, ends all sessions (a refresh returns 401), and succeeds once the address is freed.
  - Undo link racing a confirmation: spies on `verificationTokenRepository.spend` so a confirmation lands between the undo's lookup and its transaction. The file continues past this point.

## Relationships
- **`users/tests/factories`**: provides `createUser`, `userRepository`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`.
- **`users/repository`**: `userRepository` is the account store the tests work against. The tests spy on its `save` to inject failures and use `updateMany` to set up state.
- **`account/repository`**: `verificationTokenRepository` is imported from here, and its `spend` is spied on to simulate the race.
- **`account/tests/factories`**: `plantToken`, `sessionRowsOf` and `tokenTypesOf` seed and inspect tokens and sessions.
- **`kernel/outbox`**: `outboxEventModel` is mocked and counted, and `settleOutboxNudges` waits for outbox work to finish.
- **`services/oauth`** and **`services/two-factor-challenge`**: imported (`linkProviderToSignedInAccount`, `startOAuthLink`, `OAuthIdentityTakenError`, `buildLoginChallenge`) for the OAuth-link and 2FA flows. The visible portion doesn't show them being used.
- **`tests/support/*`**: `api` and `http` send HTTP requests, `setupTestDb` and `environment` configure the test setup, `codeFor` (from `totp`) generates TOTP codes, `cookieHeader` reads cookies, `forgetSessionEpoch` is called after TOTP confirmation, and `testCallerContext` comes from `callers`.

## Notes
- A failure mode is only meaningful if it is injected after the spend. The file deliberately fails the flow's own write (or a later outbox write), not the spend itself.
- `connectionReset` is not retried, so the request fails with a status of 500 or higher. `transientFailure` triggers a transaction retry, so the request succeeds.
- Imports use path aliases (`@tests/*`, `@kernel/*`, `@modules/*`).

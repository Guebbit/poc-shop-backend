---
source: src/modules/account/tests/integration/link-crash-window.test.ts
source_sha256: 26321d02117dcd6aa5f186a6200411a5f3c7c67bf352a6895904e18c3a469c3f
context_sha256: ebc91c6f1a1732eb3a9e796579fa5f581a8927f1a306c586dc23cc63dde03055
generated_at: 2026-12-14T11:49:35.341413+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/link-crash-window.test.ts

## Purpose
Integration test for the "crash window" of one-time account links (email verification, email change confirm/undo, and others). It checks that spending the token and the write it unlocks commit in one transaction. If the write fails, the link stays live, the account is unchanged, and retrying with the same link succeeds. Each flow gets a case that fails its own write once. The failure is injected after the spend has run, so the token row only comes back because the transaction aborted.

## Key elements
- `setupTestDb()` and `beforeEach` set `NODE_MAIL_TRANSPORT` to `outbox`. `afterEach` calls `jest.restoreAllMocks()`.
- `connectionReset()` builds an `ECONNRESET` error with no driver label, so nothing retries it.
- `transientFailure()` builds a `MongoServerError` labelled `TransientTransactionError`, which the driver treats as safe to re-run in full.
- `holds`, `storedField` and `addressesOf` read back the account's tokens, a single stored field (credentials included), and the email, previous-email and pending-email values.
- Fixture builders:
  - `pendingChange()` makes an account with `after@example.com` pending and its confirmation token planted.
  - `changedAccount()` makes an account moved off `old@example.com`, with its undo token live.
  - `lockedAccount(email)` makes a locked account whose grace period is still running.
  - `armedAccount()` makes an account with TOTP armed through the real HTTP endpoints, and returns its backup codes.
- Visible `describe` blocks:
  - **Email verification link**: a failed `userRepository.save` leaves the token live and `verifiedAt` unset. A retry returns 204.
  - **Email change confirmation link**: the same failure and retry. A second case injects a transient error and expects the transaction to re-run, ending with `previousEmail` kept, the token spent, and exactly one `user.profile_changed` outbox event.
  - **Later write failing**: a rejected `outboxEventModel.create` leaves the address unchanged and the token live.
  - **Email change undo link**: a write failure followed by a retry. Another case, where the old address is taken, returns 409. It leaves the link live and all sessions ended, so refresh returns 401. After the taker frees the address, the retry succeeds.
  - **Undo link racing a confirmation**: `verificationTokenRepository.spend` is wrapped so a confirmation lands between the undo's lookup and its transaction. The file content is cut off in this case.

## Relationships
- `src/modules/users/tests/factories.ts` supplies `createUser`, `userRepository` and the password constants.
- `src/modules/account/tests/factories.ts` supplies `plantToken`, `sessionRowsOf` and `tokenTypesOf`.
- `src/modules/account/repository.ts` supplies `verificationTokenRepository`, whose `spend` is spied on.
- `src/kernel/outbox.ts` supplies `outboxEventModel` and `settleOutboxNudges`, used to fail outbox writes and to count emitted events.
- `src/modules/account/services/oauth.ts` and `src/modules/account/services/two-factor-challenge.ts` are imported (`linkProviderToSignedInAccount`, `OAuthIdentityTakenError`, `startOAuthLink`, `buildLoginChallenge`) for flows beyond the visible part of the file.
- `tests/support/*` helpers:
  - `http` supplies `api()`.
  - `setup-test-db` supplies the test database.
  - `environment` supplies `setEnvironment`.
  - `totp` supplies `codeFor`.
  - `cookies` supplies `cookieHeader`.
  - `session-epoch` supplies `forgetSessionEpoch`.
  - `callers` supplies `testCallerContext`.
- `src/modules/users/repository.ts` is the repository behind the mocked `save`/`updateMany` calls. The tests reach it through `userRepository` from the users factories.

## Notes
- Failures are injected with `jest.spyOn(...).mockRejectedValueOnce`, so only the first attempt fails and the retry runs the real code.
- A non-labelled `connectionReset` should surface as a 5xx with no internal retry. A `transientFailure` should make the transaction re-run from a document the first attempt already edited.
- The module doc links to `docs/modules/account-sessions.md#spending-a-link`.

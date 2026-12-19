---
source: src/modules/account/tests/integration/link-crash-window.test.ts
source_sha256: 26321d02117dcd6aa5f186a6200411a5f3c7c67bf352a6895904e18c3a469c3f
context_sha256: ebc91c6f1a1732eb3a9e796579fa5f581a8927f1a306c586dc23cc63dde03055
<<<<<<< HEAD
generated_at: 2026-12-14T11:49:35.341413+00:00
=======
generated_at: 2026-12-19T06:19:42.318432+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/link-crash-window.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Integration test for the "crash window" of one-time account links. It checks that spending a link's token and the write the link unlocks commit in one transaction. If the write fails, the link stays live and the account is unchanged, so a retry with the same link succeeds. Each flow gets a case that fails that flow's own write once. The write is failed after the spend has run, so the token row only comes back because the transaction aborted. The module doc points to `docs/modules/account-sessions.md#spending-a-link`.

## Key elements
- **Setup:** `setupTestDb()` is called at module level. `beforeEach` sets `NODE_MAIL_TRANSPORT` to `outbox`, and `afterEach` calls `jest.restoreAllMocks()`.
- **Failure helpers:**
  - `connectionReset()` builds an `ECONNRESET` error with no driver label, so nothing retries it.
  - `transientFailure()` builds a `MongoServerError` labelled `TransientTransactionError`, which the driver treats as safe to rerun.
- **Assertion helpers:**
  - `holds(userId, type)` reports whether the account still holds a token of that type.
  - `storedField(userId, key)` reads one field, credentials included.
  - `addressesOf(userId)` returns `email`, `previousEmail` and `pendingEmail`.
- **Fixture builders:**
  - `pendingChange()` creates an account with `after@example.com` pending and an `email-change` token planted.
  - `changedAccount()` creates an account moved from `old@example.com` with an `email-change-undo` token planted.
  - `lockedAccount(email)` creates an account that is soft-deleted with its grace period still running.
  - `armedAccount()` creates an account with TOTP armed through the real HTTP endpoints. It returns the user and the backup codes.
- **Visible test groups:**
  - Email verification link: a failed `userRepository.save` leaves the link live, and a retry returns 204.
  - Email change confirmation link:
    - A failed write leaves the link live, and a retry succeeds.
    - A transient error reruns the whole transaction. The result keeps `previousEmail` as the undo address and writes exactly one `user.profile_changed` outbox event.
  - Email change confirmation, a later write failing: if `outboxEventModel.create` fails, the address is unchanged and the token is still live.
  - Email change undo link:
    - A failed write leaves the link live, and a retry succeeds.
    - A 409 when the old address is taken leaves the link live and ends every session. The session rows are gone and `/account/refresh` returns 401. Once the address is freed, the same link works.
  - Undo link racing a confirmation: the token spend is wrapped so a confirmation lands between the undo's lookup and its transaction. The undo should still restore the old address.

## Relationships
- **`src/modules/users/repository.ts`:** `userRepository` is spied on (`save`) to inject failures. It is also used for `updateMany` setup and `findByIdWithCredentials` reads. The test imports it from `src/modules/users/tests/factories.ts`, alongside `createUser`, `PLAIN_PASSWORD` and `REPLACEMENT_PASSWORD`.
- **`src/modules/account/repository.ts`:** `verificationTokenRepository` is imported, and its `spend` method is wrapped to simulate the race.
- **`src/kernel/outbox.ts`:** `outboxEventModel` is counted and made to fail on `create`, and `settleOutboxNudges` is awaited.
- **`src/modules/account/services/oauth.ts`:** imports `linkProviderToSignedInAccount`, `OAuthIdentityTakenError` and `startOAuthLink`. They are not used in the visible part of the file.
- **`src/modules/account/services/two-factor-challenge.ts`:** imports `buildLoginChallenge`. It is not used in the visible part.
- **`src/modules/account/tests/factories.ts`:** provides `plantToken`, `sessionRowsOf` and `tokenTypesOf`.
- **`tests/support/*`:**
  - `http` provides `api()`, which drives the `/account/...` endpoints.
  - `setup-test-db` provides the database setup.
  - `environment` provides `setEnvironment`.
  - `totp` provides `codeFor`.
  - `cookies` provides `cookieHeader`.
  - `session-epoch` provides `forgetSessionEpoch`.
  - `callers` provides `testCallerContext`, which is imported but not used in the visible part.

## Notes
- Failures are injected once with `mockRejectedValueOnce` or `mockImplementationOnce`. Failed requests are asserted as `status >= 500`.
- `connectionReset` is deliberately unlabelled, so the whole-transaction rerun is only exercised by the separate `transientFailure` case.
- The transient case comments that the second attempt starts from a document the first attempt already edited. It asserts that `previousEmail` still ends up as the original address.
- The imports `@tests/*`, `@kernel/*` and `@modules/*` are path aliases.
>>>>>>> core

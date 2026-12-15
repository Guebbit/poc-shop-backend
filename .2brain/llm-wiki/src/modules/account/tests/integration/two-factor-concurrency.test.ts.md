---
source: src/modules/account/tests/integration/two-factor-concurrency.test.ts
generated_at: 2026-12-14T11:55:47.250806+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/two-factor-concurrency.test.ts

## Purpose
Integration tests, run against the real app and a test database, that check one-time two-factor secrets are spent at most once and failure counters count every miss when requests run in parallel. Each assertion is written to hold under every interleaving of the racing requests, not only when one request happens to win.

## Key elements
- **`mockOutbox` and the `enqueueEmail` mock**: `jest.mock` replaces `enqueueEmail` from the mailer adapter and records `{ template, data }` into `mockOutbox`. This is the only place a delivered code exists in the clear. The other mailer exports stay real. `beforeEach` clears the outbox and sets `NODE_MAIL_TRANSPORT: 'outbox'`.
- **`mailedCode(template)`**: returns the code from the newest queued mail of that template. It throws if none was queued.
- **`signedIn()`**: creates a verified user, logs in through `/account/login`, and returns the user and a bearer token.
- **`armedAccount()`**: `signedIn()` plus TOTP setup and confirm. It returns the backup codes that confirm handed out.
- **`challengeFor(userId)`**: builds a fresh login challenge at the service level with `buildLoginChallenge`, so each racing request gets its own.
- **`loginWith(userId, code)`**: `POST /account/login/2fa` with a fresh challenge.
- **`storedCodes(userId)`**: reads the stored backup-code digests.
- **`confirmEmail(bearer, code)`**: `POST /account/2fa/methods/email/confirm`.
- **`oauthOnlySession()`**: creates a password-less verified user and signs them in with `startSession(..., ['google'])` and `createAccessToken`.
- **`reauthWith(bearer, code)`**: `POST /account/reauth` with the `email` method.
- **Test groups**:
  - *Backup code in parallel*:
    - The same code sent twice succeeds once.
    - Two different codes both succeed and leave 8 stored.
    - A login racing a regeneration leaves exactly the regenerated set.
  - *Mailed 2FA code*:
    - The same code sent twice succeeds once.
    - `DELIVERED_CODE_MAX_ATTEMPTS + 3` parallel wrong guesses make the later correct code fail with 422.
  - *Step-up (reauth) code*:
    - The same code sent twice succeeds once.
    - The wrong-guess ceiling holds, with a 422 on the correct code.
    - Sending and spending a code leaves the account `versionOf` unchanged.
  - *First backup-code set*: confirming TOTP and email in parallel stores one set, and every handed-out code matches a stored hash.

## Relationships
- **`tests/support/*`**:
  - `http`'s `api()` makes the requests.
  - `setup-test-db` provides the database.
  - `environment` provides `setEnvironment`.
  - `totp`'s `codeFor` generates TOTP codes.
  - `session-epoch`'s `forgetSessionEpoch` is called after login or confirm steps.
  - `callers`' `testCallerContext` is passed to `twoFactorService.sendLoginCode`.
- **`users/tests/factories`**: supplies `createUser`, `PLAIN_PASSWORD` and `userRepository`, which is used to read credentials and create users.
- **`account/services`**: exports `twoFactorService`, whose `sendLoginCode` is called to mail a login code.
- **`services/two-factor-challenge`**: `buildLoginChallenge` mints challenges.
- **`account/two-factor`**: provides `DELIVERED_CODE_MAX_ATTEMPTS` and `hashBackupCode`, which is used to compare handed-out codes with stored digests.
- **`account/session/jwt`**: `startSession` and `createAccessToken` build the OAuth-style session.
- **`persistence/versioning`**: `versionOf` checks that reauth does not bump the account version.

## Notes
- `mockOutbox` must keep the `mock` prefix because `jest.mock` is hoisted and may only close over variables with that prefix.
- The tests call a few endpoints through the HTTP API and mint login challenges directly, so each parallel login has its own challenge.
- The "first backup-code set" test expects one response to carry the stored set and the other to carry none.

---
source: src/modules/account/tests/integration/two-factor-concurrency.test.ts
source_sha256: 03972dbe1e9b377065aaca023775ef366e25d05db830d1b5f1d317d0c576bae8
context_sha256: 0d6425a35d4f192f02c2db20352e749034387030c0dc33a1fdc663b1ce0279e3
generated_at: 2026-12-15T06:10:57.823965+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/two-factor-concurrency.test.ts

## Purpose
Integration tests, run against the real app and a test database, that check one-time two-factor secrets are spent exactly once and failed-attempt counters count every miss when requests run in parallel. Each assertion is written to hold under every request interleaving, not just one winning order.

## Key elements
- `mockOutbox` / `jest.mock('@infrastructure/adapters/mailer')`: replaces `enqueueEmail` so queued mails are captured in memory. The captured mail is the only place a delivered code appears in plaintext. The variable has a `mock` prefix because `jest.mock` is hoisted.
- `beforeEach`: sets `NODE_MAIL_TRANSPORT=outbox` through `setEnvironment` and clears the outbox. `setupTestDb()` sets up the database.
- `mailedCode(template)`: returns the code from the newest queued mail of a template, and throws if there is none.
- `signedIn`, `armedAccount`, `oauthOnlySession`: set up a logged-in user, a user with TOTP armed (returning the backup codes), and a passwordless user whose session came from OAuth.
- `challengeFor`, `loginWith`: mint a fresh login challenge with `buildLoginChallenge` and call `POST /account/login/2fa`. Each racing request gets its own challenge.
- `confirmEmail`, `reauthWith`, `storedCodes`: request and read helpers.
- Test groups:
  - **Backup code spent in parallel**:
    - The same code sent twice succeeds once and leaves 9 stored digests.
    - Two different codes both succeed and leave 8.
    - A login racing a regeneration leaves exactly the regenerated set.
  - **Mailed 2FA code in parallel**:
    - The same code sent twice succeeds once.
    - Wrong guesses beyond `DELIVERED_CODE_MAX_ATTEMPTS` are all counted, so the later correct code gets 422.
  - **Step-up (reauth) code in parallel**:
    - The same behaviors as the mailed 2FA code.
    - Sending and spending a code leaves the account `versionOf` unchanged.
  - **First backup-code set**: confirming TOTP and email in parallel stores one set, and every code handed out matches a stored hash.

## Relationships
- `@tests/*` support modules (`http`, `setup-test-db`, `environment`, `totp`, `session-epoch`, `callers`) provide the HTTP client, DB lifecycle, env overrides, TOTP code generation (`codeFor`), session-epoch reset (`forgetSessionEpoch`), and caller context.
- `@modules/users/tests/factories` supplies `createUser` and `PLAIN_PASSWORD`. It also supplies `userRepository`, which the tests use to read credentials and stored backup-code digests directly.
- `@modules/account/services` (`twoFactorService`) is used at the service level to send a login code before the racing logins.
- `@modules/account/services/two-factor-challenge` (`buildLoginChallenge`) mints the login challenges.
- `@modules/account/two-factor` supplies `DELIVERED_CODE_MAX_ATTEMPTS` and `hashBackupCode`, used to check stored digests.
- `@modules/account/session/jwt` (`startSession`, `createAccessToken`) builds OAuth-style sessions.
- `@infrastructure/persistence/versioning` (`versionOf`) is used to check that the account version doesn't change.

## Notes
- The tests call `forgetSessionEpoch(bearer)` after steps that change 2FA state. The file doesn't say why, so check that helper before removing the calls.
- Race outcomes are asserted by counting status codes (for example, exactly one 200) rather than by which request wins.

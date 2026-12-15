---
source: src/modules/account/tests/integration/two-factor-trail.test.ts
source_sha256: ba9e935e5c2d94a9a47e73a5e2e69cd46d22b8febab282fdf77a30d12a0cdaf9
context_sha256: e8f38acb40e606bdcd678f6a2f5cd166aea4bb78f1a548b426daccb4ca35f554
generated_at: 2026-12-14T11:56:05.938512+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/two-factor-trail.test.ts

## Purpose
Integration test suite for the audit and mail trail that second-factor actions leave. It checks that a sign-in or re-check proven with a backup code is marked on the audit row it already writes, and that the owner is mailed how many codes remain. An app (TOTP) code does neither. It also checks that setup, disable and login-code mailing are audited. Rows are read from a registered audit sink, so they are seen after the credential scrubber has run.

## Key elements
- `mockOutbox`: array filled by a mocked `enqueueEmail` from `@infrastructure/adapters/mailer`. The rest of the mailer module is kept via `jest.requireActual`. The name starts with `mock` because `jest.mock` is hoisted.
- `rows`: audit entries collected by a sink registered with `registerAuditSink`.
- `rowsOf(action)` and `mailsOf(template)`: filter helpers over `rows` and `mockOutbox`.
- `signedIn()`: creates a verified user and logs in. It sets up and confirms TOTP, calls `forgetSessionEpoch`, then clears `rows` and the outbox and installs the sink. It returns `{ user, bearer, secret, backupCodes }`.
- `loginWith(email, code)`: runs both login steps (`/account/login`, then `/account/login/2fa`).
- `reauth(bearer, otp)`: posts to `/account/reauth` with the password method plus a code.
- `setup(bearer, body)`: posts to `/account/2fa/methods/totp/setup`.
- Test groups:
  - Signing in with a backup code versus an app code: `AUTH_LOGIN` metadata is `{ factor: 'backup-code' }` and one `account.two-factor-backup-code-used` mail says "Backup codes left: 9." For an app code, metadata is undefined and no mail is sent.
  - Re-checking with a backup code or an app code: `AUTH_REAUTHENTICATED` metadata is `{ method: 'password', factor: 'backup-code' }`. The response body must not expose `byBackupCode`.
  - Regenerating backup codes with a backup code: `AUTH_2FA_BACKUP_CODES_REGENERATED` is marked, and only the `account.two-factor-changed` mail is sent, not the backup-code-used mail.
  - Starting a setup: `AUTH_2FA_SETUP` is audited on success (with `factor`), on a wrong code, on a missing code (422), and when the account is locked (429).
  - Disabling two-factor: `AUTH_2FA_DISABLED` has metadata `{ method: 'all', factor: 'backup-code' }`.
  - A mailed login code via `/account/login/2fa/send`: `AUTH_2FA_CODE_SENT` is audited with `method: 'email'`.

## Relationships
- `accountAuditActions` (`src/modules/account/audit.ts`) supplies the action names asserted on.
- `registerAuditSink` and `AuditEntry` come from `src/infrastructure/observability/audit.ts`.
- `src/modules/users/tests/factories.ts` supplies `createUser`, `PLAIN_PASSWORD` and `userRepository`, which is re-exported there. The test uses `userRepository` to force an MFA lockout.
- `src/modules/users/repository.ts` is a graph neighbour. The test reaches the user repository through the factories import.
- `accountUserService` (`src/modules/users/friends/account.ts`) is used to enrol an `email` method directly: `findByIdWithCredentials`, then `persistTwoFactorWrite`.
- The `tests/support` helpers supply the HTTP client (`api`), DB setup (`setupTestDb`), environment overrides (`setEnvironment`), TOTP codes (`codeFor`) and `forgetSessionEpoch`.
- The sibling `src/modules/account/tests/unit/two-factor.test.ts` is a graph neighbour. This file does not import it.

## Notes
- The audit sink is registered only after the app has booted. `signedIn()` does this, and the mailed-code test registers it itself.
- The metadata key is `factor`, not a name containing "backupcode", because the scrubber redacts any key containing "backupcode".
- `NODE_MAIL_TRANSPORT` is set to `outbox` before each test.
- Codes come from `codeFor(secret, 0)` for confirmation and `codeFor(secret, 1)` for later app-code checks. The file does not say why the offsets differ, though the second offset is plausibly there to avoid reusing a code.

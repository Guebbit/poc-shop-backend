---
source: src/modules/account/tests/integration/export.test.ts
generated_at: 2026-12-14T11:48:50.662254+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/export.test.ts

## Purpose
Integration tests for the account data export as a job. Requesting an export records a row and queues a build. The worker writes the file and mails a link. A download streams the file to its owner. Erasure and the reaper remove the row and file together. The tests use real Mongo, a real temporary export directory and the real services. Only the mail queue and the audit port are faked, and both are captured. The HTTP side of the same flow is covered by a separate contract test, `contract/api.contract.test.ts`, which the file's header names.

## Key elements
- **`mockOutbox` / `mockAudit`**: arrays that collect queued mails (`to`, `template`, `data`, `urgent`) and recorded audit events. They are filled by `jest.mock` replacements for `enqueueEmail` (`@infrastructure/adapters/mailer`) and `recordAudit` (`@infrastructure/observability/audit`). Both are cleared in `beforeEach`. The `recordAudit` replacement only captures an event when a context is passed.
- **`setupTestDb()`**: sets up the test database.
- **Lifecycle hooks**:
  - `beforeAll` saves the registered personal-data sections.
  - `beforeEach` creates a temp dir and points `NODE_ACCOUNT_EXPORT_STORE_PATH` at it.
  - `afterEach` calls `settleInlineExports()`, restores the sections, restores mocks and removes the temp dir.
- **Helpers**:
  - `section(name, value)` builds a fixed-value `PersonalDataSection`.
  - `basicSections()` returns `profile` and `cart` sections.
  - `requestFor(overrides)` creates a verified user and requests an export, throwing if the request is refused.
  - `fileOf(name)` reads a finished export file.
  - `downloadOf(userId)` returns the text streamed by `openOwnExport`, or `undefined` if there is nothing to send.
  - `gate()` returns a `profile` section that blocks the build until `release()` is called.
  - `exportDueIn(email, millis)` makes a ready export and moves its `expiresAt`.
- **Visible test groups**:
  - "what the export holds of the users module": linked OAuth providers and enrolled 2FA methods appear in `signInMethods`, and the TOTP secret does not.
  - "the profile section of the export":
    - Fields the schema hides from plain reads are absent. These are `select: false` fields such as backup codes, `reauthCode`, `mfaFailures` and `tokensValidAfter`. The test seeds each with a `marker-` value and checks that none reach the file.
    - The phone shows readable, and `purgeAt` is included for a scheduled deletion.
    - The export fails, and staff are told, when the stored phone cannot be decrypted. The test copies another account's ciphertext into the row, spies on `logger.error` and reads a `failedCount()` helper. This case is cut off in the visible content.

## Relationships
- **Services under test**: `export.ts` (`requestExport`, `openOwnExport`, `readOwnExport`, `settleInlineExports`), `export-job.ts` (`runExportJob`) and `export-rows.ts` (`reapExpiredExports`).
- **`personal-data-registry.ts` and `@kernel/registry`**: the tests swap the section list with `setPersonalDataSections` and restore it afterwards. `PersonalDataSection` is the type they build.
- **`@tests/http`**: imported for its side effect. It builds the app, which runs each module's `onRegistered` and installs the real sections and erasers.
- **Data layer**: `accountExportModel` and `accountExportRepository` give direct access to export rows, for example to set `expiresAt`. `outboxEventModel` comes from `@kernel/outbox`. `accountExportFailedTotal` is the failure metric from `metrics.ts`.
- **Users module**: `createUser`, `eraseAsScheduled` and `userRepository` come from `users/tests/factories`. `userRepository` is also used directly to seed state, for example `linkOAuthAccount`. `accountUserService` (`users/friends/account`) is used to set the phone through `updateOwnProfile`.
- **Test support**: `testCallerContext` (`tests/support/callers`) is the caller context. `setEnvironment` and `withEnvironmentOverrides` (`tests/support/environment`) set the config. `asReject` comes from `@tests/response`.
- **`logger`**: spied on to check that failures are logged.

## Notes
- No broker runs in tests, so builds run inline after the request resolves. Cases must call `settleInlineExports()` before reading files or rows. `afterEach` also calls it.
- Mock variables are prefixed `mock` so the hoisted `jest.mock` factories may reference them.
- Each case gets its own temp export directory, and the real section list is restored after cases that install their own.

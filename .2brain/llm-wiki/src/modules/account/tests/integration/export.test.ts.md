---
source: src/modules/account/tests/integration/export.test.ts
source_sha256: 77b5e7141b7ab84b7848d254d56eea45e1c90ab6c179c41cc6eeed94bef72016
context_sha256: 4f23828f79c75f23fba24ca5087eccd81872b3ae3fa3d5b1b027fbc9edd9f1ca
generated_at: 2026-12-15T06:10:07.536277+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/export.test.ts

## Purpose
Integration tests for the account data export as an asynchronous job. A request records a row and queues a build. The worker writes the file and mails a link. A download streams the file to its owner. Erasure and the reaper remove the row and the file together. The tests use real Mongo, a real temporary export directory and the real services. Only the mail queue and the audit port are faked, and both are captured in memory. The HTTP side of the same flow is covered by `src/modules/shop/tests/contract/api.contract.test.ts`.

## Key elements
- **`mockOutbox`**: captures every call to the mocked `enqueueEmail` (`to`, `template`, `data`, `urgent`). The `jest.mock` of `@infrastructure/adapters/mailer` keeps the other real exports.
- **`mockAudit`**: captures the `fields` passed to the mocked `recordAudit`. It only records when a `context` is present.
- **`setupTestDb()`**: sets up the database for the suite.
- **`beforeAll`**: saves the registered personal-data sections.
- **`beforeEach`**: creates a temp dir (`root`), points `NODE_ACCOUNT_EXPORT_STORE_PATH` at it via `setEnvironment`, and clears both capture arrays.
- **`afterEach`**: awaits `settleInlineExports()`, restores the sections, calls `jest.restoreAllMocks()`, and removes the temp dir.
- **Helpers**:
  - `section(name, value)`: builds a `PersonalDataSection` that returns a fixed value.
  - `basicSections()`: a `profile` section and a `cart` section.
  - `requestFor(overrides)`: creates a verified user, calls `requestExport`, and throws if the request is refused.
  - `fileOf(name)`: reads an export file from `root`.
  - `downloadOf(userId)`: calls `openOwnExport` and returns the streamed text, or `undefined` if there is nothing to send.
  - `gate()`: returns a section that holds the build until `release()` is called.
  - `exportDueIn(email, millis)`: makes a ready export and moves its `expiresAt` to now plus `millis`.
- **Test groups visible in the excerpt**:
  - "what the export holds of the users module": the file lists linked OAuth providers and enrolled two-factor methods, and the TOTP secret does not appear in it.
  - "the profile section of the export": the profile omits the `select: false` fields, such as backup codes, reauth code and `mfaFailures`. The phone appears readable, and `purgeAt` appears for a scheduled deletion. A phone that cannot be decrypted fails the export, logs an error through `logger`, and is expected to be counted by a `failedCount()` helper. That test is cut off in the excerpt.

## Relationships
- Drives the services in `src/modules/account/services/export.ts` (`requestExport`, `openOwnExport`, `readOwnExport`, `settleInlineExports`), `src/modules/account/services/export-job.ts` (`runExportJob`) and `src/modules/account/services/export-rows.ts` (`reapExpiredExports`).
- `src/modules/account/services/personal-data-registry.ts` supplies `personalDataSections` and `setPersonalDataSections`, which let tests swap the sections in and out.
- `src/modules/account/repository.ts` (`accountExportRepository`), `src/modules/account/model.ts` (`accountExportModel`), `src/modules/account/metrics.ts` (`accountExportFailedTotal`) and `src/kernel/outbox.ts` (`outboxEventModel`) are imported to inspect or alter stored rows, metrics and outbox events.
- `src/kernel/registry.ts` provides the `PersonalDataSection` type.
- `src/modules/users/tests/factories.ts` provides `createUser`, `eraseAsScheduled` and `userRepository`. `src/modules/users/friends/account.ts` provides `accountUserService`, used to set an encrypted phone.
- `src/infrastructure/adapters/logger.ts` is spied on so error logging can be asserted.
- `@tests/environment`, `@tests/callers` (`testCallerContext`), `@tests/response` and `@tests/setup-test-db` supply the harness.
- `import '@tests/http'` builds the app, which runs each module's `onRegistered` and installs the real section list and erasers.

## Notes
- No broker runs in tests, so builds run inline after the request resolves. `settleInlineExports()` stands in for "wait for the worker", and `afterEach` also calls it.
- `mockOutbox` and `mockAudit` use the `mock` prefix so the hoisted `jest.mock` factories may close over them.
- Cases that install their own sections rely on `afterEach` to restore the originals.
- `userRepository.updateMany` is used to write `select: false` fields directly.

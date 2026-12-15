---
source: src/modules/account/services/export-job.ts
source_sha256: 5aee225ffd7637f62b6ed280c1648baed0085587fb096f16471963a89b330486
context_sha256: 10873aa69f553195569d42e050ca10f62ddb745dc2d50c6f09d7b39186d5d017
generated_at: 2026-12-14T11:36:38.754840+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/export-job.ts

## Purpose
The export worker for the account module. It builds one account's personal-data export, writes it to the private export store, and mails the requester a download link. It runs from the `worker.account.export` queue, or inline after the response when there is no broker. Sections are collected and appended to the file one at a time, so peak memory is the largest single section and not the whole export.

## Key elements
- `runExportJob(job)` is the only export. It loads the export row, skips it if it is no longer `building`, and loads the account user. If the user is gone, it fails the job. Otherwise it builds the file and settles the row, then returns `true`. A failed build is a `failed` row, so the queue does not redeliver. A thrown database error rejects and is requeued.
- `appendSections` writes a JSON object, one `"name": value` member per registered `PersonalDataSection`, and ends it with `exportedAt`. A section that resolves `undefined` is omitted. A rejecting section fails the build. The build also throws if no `profile` section answered.
- `buildAndSettle` calls `writeExport` with `appendSections` over `personalDataSections()`, then settles the row as `ready`.
- `settleAnnouncing` moves a `building` row to `ready` or `failed` and publishes `ACCOUNT_EXPORT_READY` or `ACCOUNT_EXPORT_FAILED` in the same transaction (`announceInTransaction`). It sets the row's expiry from `exportRetentionMs()` and returns `null` if the row was no longer `building`.
- `afterBuild` mails the link if this run settled the row. If it didn't, it calls `removeFileIfRowGone`. A mail that can't be queued is logged, not escalated.
- `fail` logs the error and settles the row as `failed`. If this run settled it, it increments `accountExportFailedTotal`, removes the half-built file and mails a failure notice. If it didn't, it calls `removeFileIfRowGone`.
- `removeFileIfRowGone` deletes the file only when the row no longer exists.
- `mailRequester`, `mailLink` and `mailFailure` look up the account's own address and send through `sendAccountMail`. The ready link is sent as urgent and the failure notice is not.

## Relationships
- **`src/modules/account/services/export-store.ts`**: `writeExport` and `removeExport` handle the file, and `AppendExport` is the append callback type.
- **`src/modules/account/repository.ts`**: `accountExportRepository` supplies `findById` and `settleBuilding`, and `AccountExportRow` is the row type.
- **`src/kernel/outbox.ts`**: `announceInTransaction` ties the status change to the event.
- **`src/modules/account/events.ts`**: `ACCOUNT_EXPORT_READY` and `ACCOUNT_EXPORT_FAILED`.
- **`src/kernel/registry.ts`**: the `PersonalDataSection` and `PersonalDataSubject` types.
- **`src/modules/account/services/personal-data-registry.ts`**: `personalDataSections()` returns the sections to collect.
- **`src/modules/account/services/mail.ts`**: `sendAccountMail`.
- **`src/modules/account/emails.ts`**: `exportReadyEmail`, `exportFailedEmail` and `greetableName` build the mail copy.
- **`src/modules/account/config.ts`**: `exportRetentionMs`.
- **`src/modules/account/metrics.ts`**: `accountExportFailedTotal`.
- **`src/domain-primitives/time.ts`**: `DAY_MS` converts retention to days for the mail.
- **`src/infrastructure/adapters/logger.ts`**: error logging.
- **`src/modules/account/services/export.ts`**: the module doc says this is where the job is run inline when there is no broker.
- **`src/modules/account/tests/integration/export.test.ts`**: integration coverage for the export flow.
- **`src/modules/account/module.ts`**: the file doesn't show how it uses this job.

## Notes
- The export subject comes from the stored account, not the queue message. The mail address is also read from the account, never taken from the job.
- The two-argument `.then(onOk, onErr)` in `runExportJob` is deliberate. A failure after the row is `ready`, such as the mail, must not reach `fail`, which would delete a good file.
- The job can safely run twice. Only a row still `building` is built, and only the run that settles it mails the link.
- When no `profile` section answered, the build fails with "No profile section answered: the account is gone."
- A failure to mail the link is logged and the file stays downloadable. The user can ask again to get a fresh link, which replaces the export.

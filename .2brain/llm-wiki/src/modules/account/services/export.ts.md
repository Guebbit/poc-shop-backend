---
source: src/modules/account/services/export.ts
source_sha256: 17115c96a6a8122d6a7ce29f156ab1dc98ceb526d43e790eeee0c1ab1cf3eaa6
context_sha256: 49473b0ec19acef07908e590bca90489276bd4f98be4a87c495e93644b3ab1e4
generated_at: 2026-12-19T11:15:43.510851+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/export.ts

## Purpose
Implements the account data-export feature ("give me my data", GDPR Art. 15/20) behind `POST /account/export` and `GET /account/export`. A request records an `AccountExport` row and queues a build job. A worker (`./export-job.ts`) writes the file, and a mailed link downloads it. Each account has one live export at a time.

## Key elements
- `requestExport(userId, context)`: Loads the caller's own account through `withOwnAccount`, then picks or creates a row via `rowOrRefusal`. It records an audit event (`AUTH_DATA_EXPORT_REQUESTED`, with `metadata.reused` when the row already existed). A new row is dispatched as a job. It returns `202` with the presented export, `401` if the account is gone, or `429` if the mail budget refuses.
- `readOwnExport(userId)`: Returns the presented export, or `undefined` if there is no row or the row is past `expiresAt`. A `building` row older than the build limit is reported as `failed`.
- `openOwnExport(userId, context)`: Returns `{ stream, requestedDay }` only for a `ready`, unexpired row whose file can still be opened. Otherwise it returns `undefined`. It records `AUTH_DATA_EXPORT_DOWNLOADED` when the file is opened. `requestedDay` is the UTC `YYYY-MM-DD` of `createdAt`.
- `eraseExports(userId, session)`: This module's `personalData.erase` step. It deletes the rows inside the erasure transaction and returns an `AfterErase` callback that removes the files after commit.
- `settleInlineExports()`: Waits for builds running in this process, up to 30 s. It exists for tests.
- Internal helpers:
  - `rowOrRefusal`: Returns an existing non-stale `building` row without charging. Otherwise it asks `mailRecipientRefusal` for budget, deletes the old row with `removeRow`, then calls `insertRow`.
  - `insertRow`: Inserts a `building` row with file name `<id>.json` and an expiry from `exportRetentionMs()`. If the unique index reports a duplicate key, it returns the winning row with `created: false`.
  - `dispatch`: Sends the job on `WORKER_CHANNELS.ACCOUNT_EXPORT` via `dispatchJob`. If the outcome is `'inline'`, it runs `runExportJob` un-awaited and tracks the promise in `inlineBuilds`.
  - `isStale` and `EXPORT_BUILD_LIMIT_MS`: A `building` row older than 30 minutes (`30 * MINUTE_MS`) counts as failed.

## Relationships
- **Controllers**: `src/modules/account/controllers/post-account-export.ts` and `src/modules/account/controllers/get-account-export.ts` are the route handlers for this service.
- **Same-folder services**: `./export-job` (`runExportJob`, the build), `./export-rows` (`removeRow`), `./export-store` (`openExport`, `removeExport`), and `./caller` (`withOwnAccount`).
- **Account module**:
  - `../repository` supplies `accountExportRepository` and `AccountExportRow`.
  - `../config` supplies `exportRetentionMs`.
  - `../emails` supplies `recipientLocale`.
  - `../audit` supplies `accountAuditActions`.
  - `../presenter` supplies `presentExport`.
  - `../mail-budget` supplies `mailRecipientRefusal`.
  - `module.ts` is a graph neighbor, but this excerpt shows no direct interaction with it.
- **Kernel**: `@kernel/registry` supplies the `AfterErase` type. The header says personal-data sections come from each owning module's `collect` via `PersonalDataSection`.
- **Infrastructure**:
  - `http/response` supplies `generateSuccess` and the response types.
  - `adapters/job-dispatch` supplies `dispatchJob`.
  - `adapters/logger` logs inline build failures.
  - `observability/audit` supplies `recordAudit`.
  - `persistence/mongo-errors` supplies `isDuplicateKey`.
  - `runtime/settle` supplies `settleWithin`.
- **Other**: `@domain-primitives/time` supplies `MINUTE_MS`. The service also imports `accountUserService` from `@modules/users/friends/account` and passes its `getById` to `withOwnAccount`.

## Notes
- A `building` row is returned as it is. A `ready` or `failed` row is replaced by a new request. The mail budget is checked before the old export is deleted, so a refused request leaves a ready export downloadable.
- Only a new build costs a mail from the budget, because the build ends in a mailed link.
- A `building` row that outlives the 30-minute limit is treated as `failed`. The build is not killed. If it finishes late, its row is gone and it deletes its own file.
- With no broker configured, builds run in-process and are not redelivered. A deploy that cuts one off leaves its row `building` until the limit passes.
- The nightly `reap:account-exports` job (`./export-rows.ts`) deletes rows past `NODE_ACCOUNT_EXPORT_TTL_DAYS`. Reads and downloads also treat a row past `expiresAt` as absent before the reaper runs.
- Identity proof (`requireFreshAuth`) is mounted on the routes. This file does not do it.
- `getById` is used without credentials because the export reads the profile, never a secret.

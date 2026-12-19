---
source: src/modules/audit-logs/repository.ts
source_sha256: abf7e03ee84f5a45801b60f6564ae286142d6e97c098cd02d78024fdb80db069
context_sha256: 910d9c184ae83b0edac0c6496ef180ebeb18c85b1377c27169e600046d9a5ec5
generated_at: 2026-12-19T11:21:36.998726+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/repository.ts

## Purpose
Repository for the audit log collection. It is deliberately append-and-read only: there is no update or delete, because an audit trail editable from the application isn't a trustworthy one. Expiry is handled by Mongo's TTL index on the model. The file wraps the shared repository factory and adds audit-specific scopes and read paths.

## Key elements
- **`auditLogRepository`**: the exported object. It spreads the `ledger` (`create`, `search`) and adds `windowScope`, `flagScope`, `ownEntriesPage`, `consultationsOf` and `consultationsPage`.
- **`AuditLogSearchFilters`**: the filter shape `search` accepts. Fields are `actor`, `action`, `outcome` (`'success' | 'failure'`), `since` (exclusive), `until` (inclusive), `target`, `subject`, `credential`, `flag`, `page` and `pageSize`. It mirrors the query parameters of `GET /observability/audit` and `GET /audit`.
- **`base`**: `createRepository(auditLogModel, …)` with `applyAuditLogTransform`. It declares six exact-match searchable fields: `actor`→`actorUserId`, `action`, `outcome`, `target`→`targetId`, `subject`→`subjectId` and `credential`→`actorCredentialId`.
- **`search`**: wraps `base.search`. It trims the `actor`, `target` and `subject` filters and passes them through `toStoredId`, so differently cased typed ids match stored ones.
- **`ledger`**: typed as `AppendOnlyLedger`, exposing only `create` and `search`. The type system refuses `save` and `deleteOne`.
- **`AUDIT_SORT`**: `{ timestamp: -1, _id: -1 }`, newest first with an `_id` tiebreaker.
- **`windowScope(since, until)`**: builds a `(since, until]` `timestamp` scope fragment using `$gt` and `$lte`. Both bounds share one `timestamp` key.
- **`flagScope(flag)`**: builds `{ 'metadata.<flag>': true }`, or `{}` when no flag is given.
- **`ownEntriesPage(actor, after, limit)`**: keyset-cursor pagination over one actor's own entries, used for the account data export. It uses no `countDocuments` or `skip`. It returns `{ items, next }`.
  - `OwnEntriesCursor` is `{ timestamp, seen[] }`, where `seen` holds the ids already returned at that timestamp.
  - `cursorAfter` builds the next cursor.
- **`consultationsOf(subject, actions, since)`**: all rows naming a subject, newest first. It returns `ConsultationRow[]` (`timestamp`, `action`, `targetType`, `targetId`).
- **`consultationsPage(...)`**: a paginated version of the same query. It returns `{ rows, meta }`, using `normalizePagination` and `buildPaginatedMeta`.
- **`CONSULTATION_SELECT` / `consultationFilter`**: the projection and filter shared by both consultation reads. The projection excludes `_id` and the actor.

## Relationships
- `create-repository.ts`: supplies `createRepository`, `toStoredId` and the `AppendOnlyLedger` type.
- `search.ts`: supplies `normalizePagination`, `buildPaginatedMeta` and `PaginatedMeta`, used by `consultationsPage`.
- `model.ts`: supplies `auditLogModel`, `applyAuditLogTransform` and `AuditLogDocument`.
- `src/types/index.ts`: supplies `AuditEntryItem`.
- `service.ts` is the module's service layer. The scope and page helpers, such as `windowScope`, `flagScope` and the export and consultation reads, are shaped for its use, and the controller parses the `Date` bounds. Neither file's contents are shown here.
- The listed unit, integration and contract tests (module-level and top-level) exercise this repository and its callers.

## Notes
- `AUDIT_SORT` is used instead of the shared `DEFAULT_SORT` because the model sets `timestamps: false` and uses its own `timestamp` field.
- `windowScope` is merged as scope after `buildWhere`, so the `Date` bounds reach Mongo unchanged. The spec's `ranges` would coerce them with `Number()`.
- `since` is exclusive and `until` is inclusive, so adjacent windows tile with no duplicate or missing rows.
- `outcome` and the other filters match exactly, never as a regex. A partial match such as `fail` hitting `failure` would make filtered views disagree with the totals.
- In `ownEntriesPage` the cursor is computed before `base.normalize`, because normalizing rewrites `timestamp` to a string and drops `_id` in place.
- `ownEntriesPage` sorts only on `timestamp`, and it relies on the `{ actorUserId, timestamp }` index and the `seen` ids for tie handling. `consultationsPage` sorts with `AUDIT_SORT`, and `consultationsOf` sorts on `timestamp` only.
- The consultation reads never select the actor, so it cannot appear in what the person is told.

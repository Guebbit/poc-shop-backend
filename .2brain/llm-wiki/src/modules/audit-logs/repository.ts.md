---
source: src/modules/audit-logs/repository.ts
source_sha256: abf7e03ee84f5a45801b60f6564ae286142d6e97c098cd02d78024fdb80db069
<<<<<<< HEAD
context_sha256: 77b77cbddcfdc54655c03d6126dbeea773ee7ed35a95b5c848d6d2a2c8bb4d5d
generated_at: 2026-12-14T12:14:04.000973+00:00
=======
context_sha256: cbb87fa830691ce2d0630f3bf3a1966f3958610353a52c7d26cff13a7f3827a5
generated_at: 2026-12-19T06:21:05.041562+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/repository.ts

## Purpose
<<<<<<< HEAD
Repository for the audit log collection. It is deliberately append-and-read only: there is no update or delete, so the application cannot edit the trail. Expiry is left to Mongo's TTL index on the model. The file also holds the audit trail's own query helpers: scope fragments, a keyset-paged read of an actor's own entries, and consultation reads.

## Key elements
- **`auditLogRepository`** (export): the object other modules use. It spreads `ledger` (`create` and the wrapped `search`) and adds `windowScope`, `flagScope`, `ownEntriesPage`, `consultationsOf` and `consultationsPage`.
- **`AuditLogSearchFilters`** (export): the filters `search` accepts: `actor`, `action`, `outcome`, `since`, `until`, `target`, `subject`, `credential`, `flag`, `page` and `pageSize`. They mirror the query parameters of `GET /observability/audit` and `GET /audit`.
- **`AUDIT_SORT`** (export): `{ timestamp: -1, _id: -1 }`, newest first. `_id` breaks ties so a paged read doesn't repeat or drop a document.
- **`base`** (internal): `createRepository` scoped to `auditLogModel`, using `applyAuditLogTransform`. Six filters are exact matches only: `actor`→`actorUserId`, `action`, `outcome`, `target`→`targetId`, `subject`→`subjectId`, `credential`→`actorCredentialId`.
- **`search`** (internal): wraps `base.search`. It runs `actor`, `target` and `subject` through `toStoredId(value.trim())`, so a typed id matches the stored spelling. Other filters pass through as typed.
- **`windowScope(since, until)`**: builds a `(since, until]` `timestamp` fragment, with `since` exclusive (`$gt`) and `until` inclusive (`$lte`). Both bounds sit under one `timestamp` key.
- **`flagScope(flag)`**: returns `{ 'metadata.<flag>': true }`, or `{}` when no flag is given.
- **`ownEntriesPage(actor, after, limit)`**: keyset-paged read of one actor's own entries. It returns `{ items, next }`. The `OwnEntriesCursor` is `{ timestamp, seen[] }`, where `seen` lists the ids already returned at that timestamp. `cursorAfter` builds the next cursor, and `next` is `undefined` once a page comes back short.
- **`consultationsOf(subject, actions, since)`**: every consultation row for a subject, newest first, as `ConsultationRow[]`.
- **`consultationsPage(...)`**: a paginated version of the same read. It uses `countDocuments`, `skip` and `limit` with `AUDIT_SORT`, and returns `{ rows, meta }`.
- **`ConsultationRow`** (export): `{ timestamp, action, targetType, targetId }`.
- **`ledger`**: typed as `AppendOnlyLedger<AuditLogDocument, AuditEntryItem>`, so the type itself rules out `save` and `deleteOne`.

## Relationships
- **`./model`**: supplies `auditLogModel`, `applyAuditLogTransform` and the `AuditLogDocument` type.
- **`@infrastructure/persistence/create-repository`**: supplies `createRepository`, `toStoredId` and the `AppendOnlyLedger` type.
- **`@infrastructure/persistence/search`**: supplies `normalizePagination`, `buildPaginatedMeta` and `PaginatedMeta`, which `consultationsPage` uses.
- **`@types`**: supplies `AuditEntryItem`.
- **`service.ts`** and the unit, integration and contract tests: consumers of `auditLogRepository`. Their contents aren't visible in this file.

## Notes
- `AUDIT_SORT` replaces the shared `DEFAULT_SORT` because the model sets `timestamps: false` and uses its own `timestamp` field.
- `windowScope` and `flagScope` produce scope fragments. Scope is merged after `buildWhere`, so the `Date` bounds are not run through the spec's `Number()` range coercion.
- `ownEntriesPage` takes the cursor before calling `base.normalize`, because normalize rewrites rows in place (`timestamp` becomes a string and `_id` is removed).
- `ownEntriesPage` sorts on `timestamp` only and relies on the `{ actorUserId, timestamp }` index. It avoids the count and skip that the shared `search` does on every page.
- `CONSULTATION_SELECT` leaves out the actor, so consultation reads never expose who looked. `consultationsOf` reads the `{ subjectId, timestamp }` index.
- `since` in `AuditLogSearchFilters` is exclusive, but `consultationFilter` uses `$gte`, which is inclusive.
- The `flag` name is validated upstream by the controller's schema against the contract's `AuditFlag` enum. This file does not check it.
=======
Repository for the audit log collection. It is deliberately append-and-read only: there is no update or delete, so the application can't edit the trail. Expiry is left to the TTL index on the model. The file also holds the audit trail's own query helpers (scopes, keyset paging, consultation reads).

## Key elements
- **`auditLogRepository`** (export): the single exported object. It spreads the `ledger` (`create`, `search`) and adds `windowScope`, `flagScope`, `ownEntriesPage`, `consultationsOf` and `consultationsPage`.
- **`AuditLogSearchFilters`** (export): the filter shape `search` accepts. Fields are `actor`, `action`, `outcome` (`'success' | 'failure'`), `since` (exclusive), `until` (inclusive), `target`, `subject`, `credential`, `flag`, `page` and `pageSize`.
- **`base`** (internal): built with `createRepository(auditLogModel, …)`. Its `exact` search fields map `actor`→`actorUserId`, `action`, `outcome`, `target`→`targetId`, `subject`→`subjectId` and `credential`→`actorCredentialId`. All are matched verbatim, never as regexes.
- **`search`** (internal, exposed via the ledger): wraps `base.search`. It runs `toStoredId` on the `actor`, `target` and `subject` filters after trimming, so a differently cased id still matches the stored one.
- **`AUDIT_SORT`** (export): `{ timestamp: -1, _id: -1 }`, newest first with `_id` as the tiebreaker.
- **`windowScope(since?, until?)`**: returns a scope fragment for `(since, until]`, using one shared `timestamp` key with `$gt`/`$lte`. It returns `{}` if neither bound is given.
- **`flagScope(flag?)`**: returns `{ 'metadata.<flag>': true }`, or `{}` if no flag is given.
- **`ownEntriesPage(actor, after, limit)`**: keyset-paginated read of one actor's own entries, used for the account data export. It returns `{ items, next }`. `OwnEntriesCursor` is `{ timestamp, seen[] }`, and `cursorAfter` builds it.
- **`consultationsOf(subject, actions, since)`**: all rows naming `subject` with an action in `actions`, newest first. It uses the actor-free `CONSULTATION_SELECT` projection and returns `ConsultationRow[]`.
- **`consultationsPage(...)`**: the same query, paged with `countDocuments`, skip and limit. It returns `{ rows, meta }`.
- **`ledger`**: typed as `AppendOnlyLedger<AuditLogDocument, AuditEntryItem>`, so the type itself refuses `save` and `deleteOne`.

## Relationships
- `model.ts`: provides `auditLogModel`, `applyAuditLogTransform` (used as the repository's transform) and the `AuditLogDocument` type.
- `create-repository.ts`: provides `createRepository`, `toStoredId` and the `AppendOnlyLedger` type.
- `search.ts`: provides `normalizePagination`, `buildPaginatedMeta` and `PaginatedMeta`, used by `consultationsPage`.
- `src/types/index.ts`: provides `AuditEntryItem`.
- `service.ts` and the controllers are the consumers. The comments mention `GET /observability/audit` and `GET /audit`.
- The unit, integration and contract tests listed as neighbors exercise this repository and its behavior.

## Notes
- `AUDIT_SORT` is used instead of the shared `DEFAULT_SORT` because the model sets `timestamps: false` and uses its own `timestamp` field.
- `windowScope` and `flagScope` results are merged into `scope` after `buildWhere`, so `Date` bounds reach Mongo uncoerced. The spec's `ranges` would apply `Number()` to them.
- In `ownEntriesPage`, the cursor is computed before `base.normalize`, because normalizing rewrites rows in place (`timestamp` becomes a string and `_id` is removed).
- `ownEntriesPage` avoids `countDocuments` and `skip`, and walks the `{ actorUserId, timestamp }` index. It sorts on `timestamp` only and uses `seen` ids to handle equal timestamps.
- `consultationsOf` and `consultationsPage` never select the actor, so it can't reach the answer. They read the `{ subjectId, timestamp }` index.
- `consultationFilter` uses an inclusive `$gte` for `since`. This differs from the exclusive `since` in `AuditLogSearchFilters`.
>>>>>>> core

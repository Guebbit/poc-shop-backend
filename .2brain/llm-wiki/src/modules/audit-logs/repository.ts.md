---
source: src/modules/audit-logs/repository.ts
source_sha256: abf7e03ee84f5a45801b60f6564ae286142d6e97c098cd02d78024fdb80db069
context_sha256: 77b77cbddcfdc54655c03d6126dbeea773ee7ed35a95b5c848d6d2a2c8bb4d5d
generated_at: 2026-12-14T12:14:04.000973+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/repository.ts

## Purpose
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

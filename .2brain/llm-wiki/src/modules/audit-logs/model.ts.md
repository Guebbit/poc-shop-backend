---
source: src/modules/audit-logs/model.ts
source_sha256: 95fbeca3cce206c321469d03f440ed72b38b895378209e861cbd33f02a6b95f1
context_sha256: fb5a929d0ba1db5a07280fa2bb4b1ec2ec755cf05ff91a49e1496eb494736080
generated_at: 2026-12-14T12:13:24.762247+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/model.ts

## Purpose
Defines the Mongoose model for the persisted audit trail. It is the durable counterpart to the audit logger in `@infrastructure/observability/audit`. The logger stays the compliance record. This collection exists so `GET /observability/audit` can answer "what has actor X done". Fields are camelCase and are returned verbatim as `AuditEntryItem` in `openapi.yaml`.

## Key elements
- `AUDIT_ENUMS_MATCH_CONTRACT`: a compile-time tuple of `SameMembers<...>` checks. It makes `tsc` fail if the emitter's role, outcome or level lists drift from the `AuditEntryItem` enums.
- `AuditLogDocument`: a document interface derived from `Omit<AuditEntry, 'action'>`. It widens `action` to `string`, because stored rows may carry actions from older builds that have since been renamed or retired.
- `AuditLogModel`: the `Model<AuditLogDocument>` type.
- `auditLogSchema`: the schema.
  - Enum-constrained fields are `actorRole`, `actorScope`, `outcome` and `level`.
  - `actorRoleName` is deliberately open (no enum).
  - `metadata` is `Mixed`.
  - `timestamp` is the entry's own time, so `timestamps: false`.
  - `bufferCommands: false` makes offline writes fail immediately.
  - Optional fields are `actorCredentialId`, `actorRoleName`, `ip`, `userAgent`, `requestId`, `traceId`, `targetType`, `targetId`, `subjectId` and `metadata`.
- Indexes, all compound with `timestamp: -1` because queries sort newest-first:
  - `actorUserId`, `action`, `targetId` and `subjectId`.
  - `actorCredentialId`, which also carries `_id: -1` to match the `AUDIT_SORT` sort of `{ timestamp: -1, _id: -1 }`.
  - A TTL index on `{ timestamp: 1 }` with `expireAfterSeconds = retentionDays * DAY_SECONDS`. It also serves the unfiltered listing.
- `applyAuditLogTransform`: calls `applySerialization` with `dropId: true` and `virtuals: false`. It converts `timestamp` to an ISO-8601 string.
- `auditLogModel`: the compiled `'AuditLog'` model.

## Relationships
- `@infrastructure/observability/audit` supplies `AuditEntry`, the role, outcome and level lists, and the related types. The import is type-only apart from the enum constants, so the sink is not a runtime dependency for the types.
- `@infrastructure/persistence/serialize` provides `applySerialization`.
- `./config` provides `auditLogsConfig().NODE_AUDIT_RETENTION_DAYS`, which is read once at import time.
- `@domain-primitives/time` provides `DAY_SECONDS`.
- `@types` provides `AUTHORIZATION_SCOPES`, the `AuditEntryItem*` enum types and `SameMembers`.
- The repository, service and index in the same module, along with the module's tests, consume this model and schema. This page does not show how they use it.

## Notes
- **Retention changes break boot.** Mongo will not alter an existing TTL index's `expireAfterSeconds`. Changing `NODE_AUDIT_RETENTION_DAYS` and restarting fails the boot, because `autoIndex` asks for conflicting options. `npm run db:sync` drops and rebuilds the index.
- **No per-entry id.** `_id` and `__v` are dropped on purpose, and `virtuals` is off so the `id` virtual does not return. No `GET /observability/audit/:id` endpoint exists, and none should.
- **Index coverage.** The four older indexes lack `_id` and still sort. They were not rebuilt.

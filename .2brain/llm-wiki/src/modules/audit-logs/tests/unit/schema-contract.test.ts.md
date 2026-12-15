---
source: src/modules/audit-logs/tests/unit/schema-contract.test.ts
source_sha256: fcb88d75bfe6ca33d39c43fe0e7e6ddf6efb1c9b1b8cdd7f4ed31c706331ec28
context_sha256: 7058b803c7a0d1f2cc4cacaa0d8fe8bc0253d34843057268d03d27b70487667f
generated_at: 2026-12-14T12:15:22.727822+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/tests/unit/schema-contract.test.ts

## Purpose
Unit tests that pin the contract of `auditLogSchema` (the audit-log Mongoose schema). The audit log is treated as a compliance artifact. The tests assert which fields are required, which values are restricted to closed sets, the schema options, and the index and TTL retention setup. They do this without a database connection, by inspecting the schema object.

## Key elements
- `RETENTION_SECONDS`: `NODE_AUDIT_RETENTION_DAYS` (default 180) from `currentEnvironment()`, converted to seconds. The TTL assertion compares against it instead of a literal.
- **"what an entry must carry"**
  - Required paths are exactly `action`, `actorRole`, `actorScope`, `actorUserId`, `level`, `outcome` and `timestamp`.
  - `actorRole` is restricted to `admin`, `user`, `anonymous` and `system`. `outcome` is `success` or `failure`. `level` is `info` or `warn`.
  - `anonymous` is a valid role, so unauthenticated events such as a failed login can still be attributed.
  - `actorRoleName` exists but is optional and has no enum. A renamed preset role must not fail a write.
- **"the credential behind an entry"**: `actorCredentialId` (the API-key id) exists and is not required.
- **"options"**
  - `timestamps` is `false`, and `timestamp` is required. The emitter stamps it, not the writer.
  - `bufferCommands` is `false`, so an unreachable database rejects the write instead of buffering it. The caller's fallback depends on that rejection.
- **"indexes and retention"**
  - Six indexes are expected. Five are compound, each ending in `timestamp` descending: `action`, `actorCredentialId` (which also has `_id` descending), `actorUserId`, `subjectId` and `targetId`.
  - The sixth is `timestamp_1`, ascending.
  - Only `timestamp_1` carries `expireAfterSeconds=${RETENTION_SECONDS}`. The others have no index options.
  - The test that asserts `timestamp_1` is ascending is there because a TTL index must be single-field ascending.

## Relationships
- `src/modules/audit-logs/model.ts`: provides `auditLogSchema`, the only schema under test. The retention default here is meant to mirror the model's own default.
- `tests/support/schema.ts` (imported as `@tests/schema`): provides the schema-introspection helpers `requiredPaths`, `enumOf`, `pathNames`, `optionsOf`, `indexSpecs` and `indexOptionSpecs`. All assertions go through them.
- `src/infrastructure/config/store.ts`: `currentEnvironment()` supplies `NODE_AUDIT_RETENTION_DAYS` for the expected TTL value.

## Notes
- `RETENTION_SECONDS` duplicates the model's `180`-day fallback. If the model's default changes while the env var is unset, this test must change too.
- Index specs are compared as exact, ordered strings (for example `action_1_timestamp_-1: action+1, timestamp-1`). Adding, removing or reordering an index breaks the tests.
- Comments in the file tie the `bufferCommands: false` choice to `auditSinkFailuresTotal`, and the `actorRoleName` choice to `AuditEvent.actorRoleName`.

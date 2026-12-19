---
source: src/modules/audit-logs/tests/integration/repository.test.ts
source_sha256: 8198dddea568998a15533089fc89cdef28fcbc6e0289b8e96673e2f0d1349e58
context_sha256: f175feb1c585b71b54dcb5c2c224d8a95ddfb8cc54b8d40e283ffaa1e7bf4164
generated_at: 2026-12-19T11:22:21.820567+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/tests/integration/repository.test.ts

## Purpose
Integration tests for `auditLogRepository`, run against the in-memory Mongo that `setupTestDb()` wires up. They cover appending entries, searching with each filter and with filter combinations, and a `deep paging` case. Per the module doc, a capped read fails that case without the fix.

## Key elements
- **`setupTestDb()`**: called at module level to provide the test database.
- **`SHIFT_MS` / `at(iso)`**: shift the fixture dates by whole days so they end a week before now. Mongo's TTL monitor uses mongod's own clock, which fake timers can't reach. Fixed dates would be deleted once they passed the retention window.
- **`makeEntry(overrides)`**: builds a complete `Partial<AuditLogDocument>` shaped like what `emitAuditEvent` hands the sink. Defaults are `user-1`, role `user`, scope `tenant`, outcome `success`, level `info`.
- **`search(filters, since?, until?)`**: wraps `auditLogRepository.search(filters, auditLogRepository.windowScope(since, until), AUDIT_SORT)`. It passes the window and sort explicitly because they are service policy, not repository defaults.
- **`describe('create')`**:
  - Stores every optional context field (ip, userAgent, requestId, traceId, target, metadata).
  - Keeps `actorCredentialId` through storage and search.
  - Rejects an entry missing required fields.
- **`describe('search')`**: seeds three entries over 2026-08-01 to 08-03 (shifted), then checks:
  - Default order is newest first, and `meta.totalItems` is correct.
  - Filters by `actor`, `action`, `outcome` and `target`, all matched verbatim.
  - **Capitalised ids**: `actor`, `target` and `subject` find the row when typed in capitals, with or without surrounding spaces. Text that isn't an id, such as `Target-9`, keeps its case and does not match.
  - **`credential`**: exact match, never a prefix (`sk_a1b2c3d4` vs `sk_a1b2c3d45`). It never matches rows without a key, and it combines with other filters.
  - **`since`/`until`**: `since` is an exclusive lower bound and `until` is an inclusive upper bound. A row one millisecond past `until` is excluded. `since` stays a `Date` rather than being coerced with `Number()`.

## Relationships
- Tests `auditLogRepository`, `AUDIT_SORT` and `windowScope` from `modules/audit-logs/repository`.
- Imports `auditLogService`, `OWN_ENTRIES_PAGE` and `setStaffReadPurposes` from `modules/audit-logs/service`. The visible portion doesn't show how they are used.
- Imports `auditLogsConfig` from `modules/audit-logs/config`. The visible portion doesn't show how it is used.
- Uses the `AuditLogDocument` type from `model` and `UNSCOPED` from `infrastructure/persistence/create-repository`. Neither is visibly used in the shown portion.
- Uses `coreAuditActions` and the `AuditEntry` type from `infrastructure/observability/audit` for fixture data.
- Uses `setupTestDb` (`@tests/setup-test-db`) for the database, and `asStub` (`@tests/stub`) to build a deliberately incomplete entry.
- `tests/support/spec-arbitraries.ts` is a graph neighbor, but no use of it is visible in the shown portion.

## Notes
- Fixtures use only `coreAuditActions` (the three security actions). The action vocabulary is a union built from the enabled modules, so referencing a domain action such as `admin.product.created` would stop compiling if that module were removed.
- `since` and `until` travel in the repository `scope`, not in the filters. The search spec's ranges coerce bounds with `Number()`, which breaks `Date` comparison in Mongo.
- The `since` exclusivity matches the `>` used by the ring buffer. Paging by "newest timestamp I already have" therefore can't return the same entry twice.

---
source: src/modules/audit-logs/tests/integration/repository.test.ts
source_sha256: 8198dddea568998a15533089fc89cdef28fcbc6e0289b8e96673e2f0d1349e58
context_sha256: f175feb1c585b71b54dcb5c2c224d8a95ddfb8cc54b8d40e283ffaa1e7bf4164
generated_at: 2026-12-14T12:15:14.187671+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/tests/integration/repository.test.ts

## Purpose
Integration tests for `auditLogRepository`, run against the in-memory Mongo that `setupTestDb()` sets up. They cover appending entries, searching with filter combinations, and time-window bounds. A `deep paging` describe block is also mentioned in the module doc, as a regression case for capped reads.

## Key elements
- **`setupTestDb()`**: called at module top level to wire up the test database.
- **`SHIFT_MS` / `at(iso)`**: shift the fixture dates by whole days so they end about a week before now. Mongo's TTL monitor runs on mongod's own clock, which fake timers can't reach. Fixed dates would be deleted once they passed the retention window.
- **`makeEntry(overrides)`**: builds a complete `Partial<AuditLogDocument>` shaped like what `emitAuditEvent` gives the sink. Its defaults are `user-1`, role `user`, scope `tenant`, outcome `success`, level `info`, and the `SECURITY_REAUTH_REQUIRED` action.
- **`search(filters, since?, until?)`**: a local helper. It calls `auditLogRepository.search(filters, auditLogRepository.windowScope(since, until), AUDIT_SORT)`. The repository exposes the base three-argument `search`, and the time window and sort are passed in explicitly.
- **`describe('create')`**: tests these cases:
  - storing every optional context field;
  - keeping `actorCredentialId` through the stored row and the search;
  - rejecting an entry that is missing required fields.
- **`describe('search')`**: seeds three entries on 3 consecutive days with `beforeEach`. It tests these cases:
  - newest-first ordering and `meta.totalItems`;
  - filters on `actor`, `action`, `outcome` and `target`;
  - ids typed in capitals, for `actor`, `target` and `subject`, including with surrounding spaces;
  - non-id text that keeps its case, so `Target-9` doesn't match `target-9`;
  - `credential` matched verbatim, never by prefix (`sk_a1b2c3d45` is a decoy for `sk_a1b2c3d4`), and combined with another filter;
  - `since` as an exclusive lower bound and `until` as an inclusive upper bound, including a one-millisecond edge case;
  - `since` staying a `Date` instead of being coerced with `Number()`.

## Relationships
- **`@modules/audit-logs/repository`**: the code under test. It supplies `auditLogRepository` and `AUDIT_SORT`.
- **`@modules/audit-logs/service`**: imports `auditLogService`, `OWN_ENTRIES_PAGE` and `setStaffReadPurposes`. The visible part of the file doesn't use them.
- **`@modules/audit-logs/model`**: supplies the `AuditLogDocument` type for fixtures.
- **`@modules/audit-logs/config`**: imports `auditLogsConfig`. The visible part of the file doesn't use it.
- **`@infrastructure/observability/audit`**: supplies `coreAuditActions` and the `AuditEntry` type.
- **`@infrastructure/persistence/create-repository`**: imports `UNSCOPED`. The visible part of the file doesn't use it.
- **`@tests/setup-test-db`** and **`@tests/stub`**: supply the DB lifecycle setup and `asStub`, which is used to build a deliberately incomplete entry.
- **`tests/support/spec-arbitraries.ts`**: a graph neighbor, but the visible part of the file has no import from it.

## Notes
- Fixtures use only `coreAuditActions` (the security actions), never a domain's actions. The action vocabulary is built from the enabled modules, so a domain action would stop compiling if that module were removed.
- The `since` and `until` bounds are applied through the repository's scope (`windowScope`). The search spec's range handling would coerce `Date` bounds with `Number()`, which Mongo can't compare.
- The `since` semantics match the `>` used by the ring buffer. Paging by the newest timestamp already held must not return that entry again.

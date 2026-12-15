---
source: tests/unit/infrastructure/observability/forbidden.test.ts
source_sha256: cfaee75aad9b559601b548ce8a4581b2d6f875c9a5c68a70247caa0369bb2108
context_sha256: 4e05baae9888655c7c665472e76a13f0a59c8758ce68033c5c14ae6215c7e6ac
generated_at: 2026-12-14T16:27:41.331175+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/forbidden.test.ts

## Purpose
Unit tests for `auditForbidden`, which records a "forbidden" (access refused) audit entry. The tests verify the shape of the emitted entry and that nothing is emitted when there is no request context.

## Key elements
- **`auditLogger.log` spy**: mocked at module level so tests never write audit output to disk.
- **`received` array**: collects `AuditEntry` objects delivered to a sink registered in `beforeEach`. The array is cleared before each test.
- **Test: failed `security.forbidden` row**: calls `auditForbidden` as a `manager` caller (`manager-1`) with `targetType: 'order'`, `targetId: 'order-9'` and a `metadata` object. Expects exactly one entry with:
  - `action: coreAuditActions.SECURITY_FORBIDDEN`
  - `outcome: 'failure'`
  - `level: 'warn'`
  - `actorUserId: 'manager-1'`
  - the target fields and metadata passed in
- **Test: missing target id**: when `targetId` isn't supplied, the entry has no `targetId` property at all.
- **Test: no request context**: calling `auditForbidden(undefined, ...)` produces no entries.

## Relationships
- Tests `auditForbidden` from `src/infrastructure/observability/forbidden.ts`.
- Uses `registerAuditSink`, `coreAuditActions` and the `AuditEntry` type from `src/infrastructure/observability/audit.ts` to capture and assert on emitted entries.
- Spies on `auditLogger` from `src/infrastructure/adapters/logger.ts`, replacing `log` with a stub that returns the logger.
- Uses `callerContextAs(role, userId)` from `tests/support/callers.ts` to build the caller context.

## Notes
- `registerAuditSink` is called in every `beforeEach` and the file never unregisters sinks. Any cleanup or deduplication is handled elsewhere, if at all, and isn't visible here.
- The first test's `metadata` (`reason: 'missing_permission'`, `permission: 'override:Order'`) shows the convention of recording why the refusal happened.

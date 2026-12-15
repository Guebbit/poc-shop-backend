---
source: tests/unit/kernel/tenant-caller.test.ts
source_sha256: 6202aeedf5d42265d09177a1721a10e725262c67dd9439e8ba790df04d913085
context_sha256: 307f5cdaf837a3ecc9cb4750ba65d66b6d52341bf40fcee41dc71899b819ae7a
generated_at: 2026-12-14T16:33:46.650846+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/tenant-caller.test.ts

## Purpose
Unit tests for the one-tenant invariant on `Caller`'s discriminated union. A stranger, the system actor, and any tenant-scope caller all carry the fixed `DEPLOYMENT_TENANT_ID`, never `null`. `null` is reserved for platform scope.

## Key elements
- **`anonymousCaller` tests**: an anonymous caller has `scope` `'tenant'` and `tenantId` equal to `DEPLOYMENT_TENANT_ID`.
- **`SYSTEM_ACTOR` test**: `SYSTEM_ACTOR.tenantId` equals `DEPLOYMENT_TENANT_ID`, not null.
- **`callerInScope` tests**:
  - With `asRole('customer')` and `'tenant'`, the result has `scope` `'tenant'` and `tenantId` equal to `TEST_TENANT_ID`, the resolved caller's own tenant id.
  - With `asOperator()` and `'platform'`, the result has `scope` `'platform'` and `tenantId` `null`, even though the operator also holds a site role.

## Relationships
- `src/kernel/permissions.ts`: supplies the code under test (`anonymousCaller`, `callerInScope`, `SYSTEM_ACTOR`).
- `src/kernel/access/tenant.ts`: supplies `DEPLOYMENT_TENANT_ID`, the expected tenant id for anonymous and system callers.
- `tests/support/callers.ts`: supplies the fixtures `asOperator`, `asRole` and `TEST_TENANT_ID`, used to build resolved callers and to give the expected tenant id for the tenant-scope case.

## Notes
- The tenant-scope test expects `TEST_TENANT_ID`, while the anonymous and system tests expect `DEPLOYMENT_TENANT_ID`. The file does not say whether these two constants are equal.

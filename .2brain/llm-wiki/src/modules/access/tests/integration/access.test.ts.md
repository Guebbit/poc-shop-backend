---
source: src/modules/access/tests/integration/access.test.ts
source_sha256: 0ad69d7bc9e518d44254656805efca7cca6f91d3d4ef39d20ccce8bc4b9f6f97
context_sha256: 89bb661353d787a386b401e5903803ae5d95d551b4e5cb0b7039546dc69188c4
generated_at: 2026-12-14T11:25:00.938807+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/tests/integration/access.test.ts

## Purpose
Integration tests for the access module's storage layer. They run against the in-memory Mongo that `setupTestDb` provides. They exercise the module's own writers (`accessService`, `membershipRepository`) and the invariants those writers enforce. The file complements the cross-cutting authorization-conformance suite, which checks that the two backends decide the same way. This file checks that the data those decisions are read from can be written, edited and refused correctly.

## Key elements
- **Mocking/setup**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`. `setupTestDb()` is called at module level, and `afterEach` calls `jest.restoreAllMocks()`.
- **`the preset roles`**: checks that `permissionsOfRole('support')` resolves with no database involved. Role permissions come from the shared YAML, so there is nothing to seed or edit.
- **`membership across tenants`**:
  - One person can hold a different role in each of two tenants.
  - There is one role per person per place, so a reassignment replaces the existing row.
  - The `tenant` and `platform` scopes are kept separate.
- **`the invariants`**:
  - `assignRole` rejects an undeclared role with `AccessInvariantError`.
  - It rejects a granter who lacks `assign:Role` with a privilege-escalation error. An empty granter key set is also rejected, and no membership is created.
  - A holder of `assign:Role` can grant an assignable role.
  - `revokeRole` removes even the last admin of a site.
  - `revokeRole` refuses callers who lack `assign:Role`, whether a moderator or an anonymous caller. The moderator case is audited as a `ROLE_REVOKED` failure.
  - A rejection from `membershipRepository.deleteById` surfaces to the caller instead of being lost.
- **`bootstrapAccess`**: creates the deployment tenant with no accounts, and is idempotent (the first insert's id and name are kept).
- **`a role lives in exactly one place`**: an account with no membership resolves to `null` roles. `assignRole` refuses the audience names `customer`, `unverified` and `guest` through an `it.each`. The rest of this block is not visible here.

## Relationships
- Drives `accessService`, `AccessInvariantError`, `assertCanGrant` and `DEPLOYMENT_TENANT_SLUG` from `src/modules/access/services/index.ts` (with grant logic in `src/modules/access/services/grants.ts`), and `membershipRepository` from `src/modules/access/repository.ts`.
- Uses `permissionsOfRole` from `src/kernel/permissions.ts` to supply granter key sets and check presets. It also imports `DEPLOYMENT_TENANT_ID` from `src/kernel/access/tenant.ts`.
- Uses `accessAuditActions` from `src/modules/access/audit.ts` to assert audit events. The audit port itself (`src/infrastructure/observability/audit.ts`) is mocked, and `observePort` from `tests/support/ports.ts` spies on `emitAuditEvent`.
- Uses `testCallerContext` and `callerContextAs` from `tests/support/callers.ts` to build revoking callers, and `setupTestDb` from `tests/support/setup-test-db.ts` for the database.
- Uses `seedMembership` and `membershipModel` from `src/modules/access/tests/factories.ts` to insert membership rows directly.
- `withTransaction` from `src/infrastructure/runtime/database.ts` is imported, but its use is not visible in the shown portion.

## Notes
- The audit port is replaced with a mock rather than spied on. See `tests/support/ports.ts` for the reason.
- The system-level companion is `tests/integration/access.test.ts`. It covers seeding the demo model and the cross-module invariant that roles live only in this collection.
- Tests assert specific failure modes, such as the privilege-escalation message and the unawaited-delete fix.

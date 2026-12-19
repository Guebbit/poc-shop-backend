---
source: src/modules/users/tests/integration/hierarchy.test.ts
source_sha256: 822c55c7bfb626b0611c98bde299508dff3cc207850b01d9063c3a94438fc5a3
context_sha256: ff7e1fc8767dfcf751bfb2e7974b7d4fc79ff8f248536f0a4a19c07217acd0f6
<<<<<<< HEAD
generated_at: 2026-12-14T14:44:24.789051+00:00
=======
generated_at: 2026-12-19T06:25:05.720195+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/hierarchy.test.ts

## Purpose
<<<<<<< HEAD
Integration tests for who may change whom through `userService`. They cover the refusals an admin write owes after the route's own permission key: protection of accounts that hold a staff role (only a holder of `assign:Role` may change one, including the caller's own account), and the same key for the role-assignment door. The tests call the service directly so each case names the caller's role and the role the target holds. The route-level matrix lives in a separate account-protection suite.

## Key elements
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `tests/support/ports.ts`, and `setupTestDb()` sets up the DB.
- **Helpers**:
  - `accountHolding(role, name)` creates a user with the given role and a distinct email and username.
  - `stored` / `activeOf` / `usernameOf` read the persisted account through `userRepository`.
  - `heldRole` reads the tenant role via `accessService.rolesOf(id, DEPLOYMENT_TENANT_ID)`.
  - `refusalCode` asserts that a result failed and returns the first error code.
  - `someoneElse(role)` builds a caller context for an account that is not the target's own.
=======
Integration tests for who may change whom through `userService`. They cover the extra refusals an admin write owes after the route's own permission check. One is protection of accounts that hold a staff role, where only a holder of `assign:Role` may change them, the caller's own account included. The other is the same permission for the role-assignment endpoints. The tests call the service directly so each case names the caller's role and the role the target holds. The route-level matrix lives in a separate account-protection suite.

## Key elements
- **Module setup**: `setupTestDb()` provides the database. `jest.mock` replaces the audit port with `auditPortMock()` from `@tests/ports`.
- **Helpers**:
  - `accountHolding(role, name)` creates a user with a distinct email and username holding a tenant role.
  - `stored`, `activeOf` and `usernameOf` read the persisted user.
  - `heldRole` reads the tenant role via `accessService.rolesOf` for `DEPLOYMENT_TENANT_ID`.
  - `refusalCode` asserts `success === false` and returns the first error code.
  - `someoneElse(role)` builds a caller context for an account that is not the target.
>>>>>>> core
- **`activate and deactivate`**:
  - A moderator can deactivate and an admin can activate.
  - Repeats return 409 with `USER_ALREADY_ACTIVE` or `USER_ALREADY_INACTIVE`.
  - A missing account returns 404.
<<<<<<< HEAD
  - A protected account is left unchanged for a caller without role management.
- **`the protection of staff accounts`**:
  - An `it.each` matrix of caller role against held role, expecting `allowed` or `ROLE_MANAGEMENT_REQUIRED`.
  - A refused update leaves the account unchanged and emits an audit event: `security.forbidden`, outcome `failure`, `reason: 'role_protected'`.
  - The caller's own account is judged like any other: an admin may edit theirs, support may not.
  - The platform operator's account (a `platform` membership with role `operator`) is refused to support and moderator callers and allowed to admin.
  - A role held in either scope (tenant or platform) protects the account.
  - The protection applies to soft delete, hard delete and restore.
  - A moderator can erase a customer.
- **`the role door`**:
  - `assignUserRole` and `revokeUserRole` are refused with `ROLE_MANAGEMENT_REQUIRED` for a caller without role management, and nothing is written.
  - An admin can grant a role and revoke it.
  - Assigning a different role replaces the held one (the last write wins).
  - A repeat of either move returns 409 with `USER_ROLE_ALREADY_ASSIGNED` or `USER_ROLE_NOT_ASSIGNED`, with no write and no audit event.

## Relationships
- Exercises `userService` (`src/modules/users/services/index.ts`) for activate, deactivate, `updateById`, `removeById`, `restoreById`, `assignUserRole` and `revokeUserRole`.
- Reads persisted state through `userRepository` and `createUser`, both from `src/modules/users/tests/factories.ts`.
- Reads held roles with `accessService` from `src/modules/access/index.ts`. `seedMembership` from `src/modules/access/tests/factories.ts` seeds platform memberships. `DEPLOYMENT_TENANT_ID` comes from `src/kernel/access/tenant.ts`.
- Uses `tests/support/setup-test-db.ts` for DB setup, `tests/support/ports.ts` for `observePort` and `auditPortMock`, and `tests/support/callers.ts` for `callerContextAs`.
- Uses the `ResponseReject` type from `src/infrastructure/http/response.ts` to read error codes.
- Asserts on `emitAuditEvent` from `src/infrastructure/observability/audit.ts`.

## Notes
- The audit port is replaced with a mock rather than spied on. Tests that assert "no audit" call `auditSpy.mockClear()` after seeding.
- The protection matrix uses a fixed `'someone-else'` caller id, so the caller is never the target. The self-edit test passes the target's own id.
- `refusalCode` asserts failure as a side effect, so calling it on a successful result fails the test.
=======
  - A caller without role management gets `ROLE_MANAGEMENT_REQUIRED` for a protected account, which is left unchanged.
- **`the protection of staff accounts`**:
  - A table-driven `it.each` of caller role × held role runs against `updateById`, expecting either `allowed` or `ROLE_MANAGEMENT_REQUIRED`.
  - A refused update leaves the account untouched and emits an audit event: `security.forbidden`, outcome `failure`, reason `role_protected`, `tenantRule: true`.
  - The caller's own account is judged like any other: an admin can edit theirs and support cannot.
  - A platform `operator` membership counts as a protected role, and only an admin gets through.
  - A role in either scope (tenant or platform) protects the account.
  - The protection covers soft delete, hard delete and restore.
  - A moderator can still erase a customer.
- **`the role door`**:
  - `assignUserRole` and `revokeUserRole` are refused for callers without role management, and nothing is written.
  - An admin can grant and revoke.
  - Assigning a different role replaces the held one.
  - Repeats return 409 (`USER_ROLE_ALREADY_ASSIGNED` or `USER_ROLE_NOT_ASSIGNED`) with no audit event.
  - The visible part of the file ends partway through a revoke-refusal test.

## Relationships
- Exercises `userService` from `@modules/users/services` and reads persisted state through `userRepository`. `createUser` and `userRepository` come from `@modules/users/tests/factories`.
- Uses `accessService` from `@modules/access` to read held roles, and `seedMembership` and `membershipModel` from `@modules/access/tests/factories` to seed a platform `operator` membership.
- Uses `DEPLOYMENT_TENANT_ID` from `@kernel/access/tenant`.
- Uses `ResponseReject` from `@infrastructure/http/response` to read error codes from refusals.
- Mocks `@infrastructure/observability/audit` and observes `emitAuditEvent` through `observePort`.
- Uses `setupTestDb`, `observePort` and `callerContextAs` from `tests/support` (`setup-test-db.ts`, `ports.ts`, `callers.ts`).

## Notes
- The audit module is replaced wholesale with a port mock rather than spied on. See `tests/support/ports.ts`.
- `auditSpy.mockClear()` is called after setup in the 409 test, so only the service calls under test are counted.
- The "own account" and "operator" tests use `Promise.all`. Each call targets a distinct account or caller, or only reads state.
- Role names in test data are plain strings. `'Support'` is passed in the repeat-assign test and still counts as already assigned.
>>>>>>> core

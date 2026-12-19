---
source: src/modules/users/tests/integration/hierarchy.test.ts
source_sha256: 822c55c7bfb626b0611c98bde299508dff3cc207850b01d9063c3a94438fc5a3
context_sha256: ff7e1fc8767dfcf751bfb2e7974b7d4fc79ff8f248536f0a4a19c07217acd0f6
generated_at: 2026-12-19T12:24:11.936715+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/hierarchy.test.ts

## Purpose
Integration tests for who may change whom through `userService`. They cover the refusals an admin write owes after the route's own permission check. One is protection of accounts holding a staff role: only a holder of `assign:Role` may change one, including the caller's own account. The other is the same permission requirement for the role-assignment door. Tests call the service directly so each case names the caller's role and what the target account holds. The route-level matrix lives in a separate cross-cutting account-protection suite.

## Key elements
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`. `setupTestDb()` sets up the test database.
- **Helpers**:
  - `accountHolding(role, name)` creates a user with that role and a distinct email and username.
  - `stored`, `activeOf` and `usernameOf` read the persisted account.
  - `heldRole` reads the tenant role through `accessService.rolesOf`.
  - `refusalCode` asserts a result failed and returns its first error code.
  - `someoneElse(role)` builds a caller context acting on an account that isn't their own.
- **`activate and deactivate`**:
  - A moderator can deactivate and an admin can activate.
  - A repeat returns 409 with `USER_ALREADY_ACTIVE` or `USER_ALREADY_INACTIVE`.
  - A missing account returns 404.
  - A caller without role management cannot deactivate a protected (admin) account, and the account stays active.
- **`the protection of staff accounts`**:
  - A table-driven `it.each` of caller role × held role, expecting `allowed` or `ROLE_MANAGEMENT_REQUIRED`.
  - A refused update leaves the account unchanged and emits a `security.forbidden` audit event with `reason: 'role_protected'` and `tenantRule: true`.
  - The caller's own account is judged like any other: an admin can edit theirs, a support user cannot.
  - A platform `operator` membership protects an account. Only an admin may edit it.
  - A role in either scope (tenant or platform) protects the account.
  - The protection applies to soft delete, hard delete and restore.
  - A moderator can erase a customer.
- **`the role door`** (`assignUserRole` / `revokeUserRole`):
  - A caller without role management is refused and nothing is written.
  - An admin can grant and revoke a role.
  - Assigning a different role replaces the held one.
  - Repeating either move returns 409 (`USER_ROLE_ALREADY_ASSIGNED` or `USER_ROLE_NOT_ASSIGNED`) with no audit event.
  - A caller without role management cannot revoke a role.

## Relationships
- Exercises `userService` from `@modules/users/services`. It reads state back through `userRepository` and creates users with `createUser`, both from `@modules/users/tests/factories`.
- Uses `accessService` from `@modules/access` and `DEPLOYMENT_TENANT_ID` from `@kernel/access/tenant` to check held roles. `seedMembership` from `@modules/access/tests/factories` adds platform memberships.
- Uses `setupTestDb`, `observePort` and `callerContextAs` from `tests/support` (`setup-test-db`, `ports`, `callers`) for the DB, the audit port spy and caller contexts.
- Imports the `ResponseReject` type from `@infrastructure/http/response` to read error codes.
- Observes `emitAuditEvent` from `@infrastructure/observability/audit`.

## Notes
- The audit port is replaced with a mock rather than spied on. `observePort` is used to assert on it.
- In the "409 repeat" test, `auditSpy.mockClear()` runs after the fixtures are created. This keeps their audit events out of the "nothing audited" assertion.
- Role names are matched case-insensitively. The repeat test assigns `'Support'` to an account already holding `support` and still gets `USER_ROLE_ALREADY_ASSIGNED`.
- Most cases pass `'someone-else'` as the acting user id. This keeps the caller from being the target, except in the test that covers the caller's own account.

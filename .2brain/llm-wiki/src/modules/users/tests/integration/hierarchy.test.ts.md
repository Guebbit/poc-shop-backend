---
source: src/modules/users/tests/integration/hierarchy.test.ts
source_sha256: a26f5533efed3e1b1e7d221cdce6334ae224752026193f25b4be37a405720468
context_sha256: ff7e1fc8767dfcf751bfb2e7974b7d4fc79ff8f248536f0a4a19c07217acd0f6
generated_at: 2026-12-14T14:44:24.789051+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/hierarchy.test.ts

## Purpose
Integration tests for who may change whom through `userService`. They cover the refusals an admin write owes after the route's own permission key: protection of accounts that hold a staff role (only a holder of `assign:Role` may change one, including the caller's own account), and the same key for the role-assignment door. The tests call the service directly so each case names the caller's role and the role the target holds. The route-level matrix lives in a separate account-protection suite.

## Key elements
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `tests/support/ports.ts`, and `setupTestDb()` sets up the DB.
- **Helpers**:
  - `accountHolding(role, name)` creates a user with the given role and a distinct email and username.
  - `stored` / `activeOf` / `usernameOf` read the persisted account through `userRepository`.
  - `heldRole` reads the tenant role via `accessService.rolesOf(id, DEPLOYMENT_TENANT_ID)`.
  - `refusalCode` asserts that a result failed and returns the first error code.
  - `someoneElse(role)` builds a caller context for an account that is not the target's own.
- **`activate and deactivate`**:
  - A moderator can deactivate and an admin can activate.
  - A repeat returns 409 with `USER_ALREADY_ACTIVE` or `USER_ALREADY_INACTIVE`.
  - A missing account returns 404.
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

---
source: src/modules/access/tests/unit/protection.test.ts
source_sha256: 52e01ebf8febc00c53818782cea9e6682313487617b9d9b66c331f46fe3af678
context_sha256: ddeded13a5156db8ba54b51975c3a0233e4aed93711d8695fec0ffd372bedd5b
generated_at: 2026-12-19T11:11:01.474882+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/tests/unit/protection.test.ts

## Purpose
Unit tests for staff-account protection in the access module. They cover how an account is judged to hold a staff role, and how only a holder of `assign:Role` may change such an account. Membership rows are a table held in memory, so each case is pure. The same rule is exercised through real routes and a real database in the integration users suite.

## Key elements
- **`Row` / `memberships`**: a `Map<string, Row[]>` of membership rows by user id. `Row` has `userId`, `tenantId` (`null` for a platform row), `role` and `scope` (`'tenant' | 'platform'`).
- **`jest.mock('../../repository')`**: replaces `membershipRepository` with `findByUserId` and `findByUserIds`, both reading `memberships`. `findByUserIds` filters by scope and tenant. `tenantRepository` is an empty object.
- **`jest.mock('@infrastructure/observability/audit')`**: keeps the real module but replaces `recordAudit` with a function that pushes the audit fields onto `recorded`.
- **`hold(userId, tenant, platform?)`**: seeds a user with a tenant role (under `DEPLOYMENT_TENANT_ID`) and/or a platform role.
- **`beforeEach`**: clears `memberships` and `recorded`.
- **`describe('holdsStaffRole')`**:
  - Every assignable tenant-scope role in `PRESET_ROLES` counts as staff.
  - A platform-only `operator` counts as staff.
  - A user with no membership does not.
- **`describe('staffHoldersAmong')`**: returns the set of staff holders in a page of ids, across both scopes.
- **`describe('mayChangeAccount')`**: the pure domain rule, as a truth table over (account holds a staff role, caller holds `assign:Role`).
  - A non-staff account can be changed by anyone.
  - A staff account can be changed only by a caller who holds `assign:Role`.
- **`describe('canChangeAccount')`**:
  - A table of caller role against owner role: support, moderator, admin and a platform-only operator.
  - The caller's own account is judged like any other.
  - The system actor skips the check.
  - An anonymous `testCallerContext` cannot change staff accounts.
- **`describe('roleProtectedRefusal')`**:
  - Returns `undefined` and records no audit row for a customer account.
  - Otherwise returns a 403 failure with code `ROLE_MANAGEMENT_REQUIRED`.
  - Records a failed `security.forbidden` audit row with `targetType: 'user'`, `targetId`, and metadata `{ reason: 'role_protected', tenantRule: true }`.

## Relationships
- Tests `accessService` from `src/modules/access/services/index.ts` (`holdsStaffRole`, `staffHoldersAmong`, `canChangeAccount`, `roleProtectedRefusal`).
- Tests `mayChangeAccount` from `src/modules/access/domain/index.ts`. The protection rule itself lives in `src/modules/access/domain/protection.ts`.
- Uses `PRESET_ROLES` and `systemCallerContext` from `src/kernel/permissions.ts` to build the role cases and the system actor.
- Uses `DEPLOYMENT_TENANT_ID` from `src/kernel/access/tenant.ts` as the tenant of seeded tenant-scope rows.
- Uses `callerContextAs` and `testCallerContext` from `tests/support/callers.ts` to build caller contexts.

## Notes
- The mocked repository is the only data source. The mocks for `../../repository` and the audit module are declared before use, relying on Jest hoisting.
- The `canChangeAccount` table treats the owner role `'operator'` specially. It seeds a platform-only membership, with no tenant role.
- The `it.each` for `holdsStaffRole` skips roles whose `assignable` is `false`.

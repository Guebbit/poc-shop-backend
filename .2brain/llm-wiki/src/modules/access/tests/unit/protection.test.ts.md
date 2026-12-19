---
source: src/modules/access/tests/unit/protection.test.ts
<<<<<<< HEAD
source_sha256: c332ffcbecd35d73af4396ea022bc439ad02891eeb23f9ca2f81b13b43264214
context_sha256: ddeded13a5156db8ba54b51975c3a0233e4aed93711d8695fec0ffd372bedd5b
generated_at: 2026-12-14T11:25:23.739093+00:00
=======
source_sha256: 52e01ebf8febc00c53818782cea9e6682313487617b9d9b66c331f46fe3af678
context_sha256: d48c15b2b0ff41fbb55558efd88da2347629117a8188ebb2cb9572c3e60105e5
generated_at: 2026-12-19T06:16:46.356074+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/tests/unit/protection.test.ts

## Purpose
<<<<<<< HEAD
Unit tests for staff-account protection in isolation. They cover how `holdsStaffRole` reads a role off an account's memberships, and how `canChangeAccount` and `roleProtectedRefusal` let only a holder of `assign:Role` change a staff account. Membership rows are an in-memory table, so each case is pure. The same rule is tested through real routes and a real database in the integration users suite.

## Key elements
- **`Row` / `memberships`**: a membership row shape (`userId`, `tenantId`, `role`, `scope`) and a `Map` keyed by user id. The mocked repository reads from this map.
- **`jest.mock('../../repository')`**: replaces `membershipRepository.findByUserId` and `findByUserIds`. The second filters by scope and tenant id. `tenantRepository` is stubbed as `{}`.
- **`jest.mock('@infrastructure/observability/audit')`**: keeps the real module but replaces `recordAudit` with a function that pushes the audit fields into `recorded`.
- **`hold(userId, tenant, platform?)`**: test helper that gives a user a tenant role (under `DEPLOYMENT_TENANT_ID`) and optionally a platform role (`tenantId: null`).
- **`beforeEach`**: clears `memberships` and `recorded`.
- **`holdsStaffRole` tests**:
  - Every preset tenant-scoped role with `assignable !== false` counts as staff.
  - A platform-only `operator` counts as staff.
  - A user with no membership does not.
- **`staffHoldersAmong` test**: given a page of user ids, returns the set of those holding a role in either scope.
- **`mayChangeAccount` table**: a pure domain check. A non-staff account can be changed by anyone. A staff account can be changed only if the caller holds `assign:Role`.
- **`canChangeAccount` tests**:
  - A table of caller role against owner role. Support and moderator callers are refused for staff, admin and platform-only accounts. Admin callers are allowed.
  - The caller's own account is judged like any other.
  - The system actor skips the check.
  - An unprivileged `testCallerContext` is refused for a staff account.
- **`roleProtectedRefusal` tests**:
  - Returns `undefined` and records no audit row when the account is a customer.
  - Otherwise returns a 403 with `ROLE_MANAGEMENT_REQUIRED`. It also records an audit row with `action: 'security.forbidden'`, `outcome: 'failure'`, `targetType: 'user'`, `targetId: 'owner'` and `metadata.reason: 'role_protected'`.

## Relationships
- **`src/modules/access/services/index.ts`**: provides `accessService`, the system under test (`holdsStaffRole`, `staffHoldersAmong`, `canChangeAccount`, `roleProtectedRefusal`).
- **`src/modules/access/domain/index.ts`** (and `src/modules/access/domain/protection.ts`): provides `mayChangeAccount`, the pure rule tested directly.
- **`src/kernel/permissions.ts`**: provides `PRESET_ROLES`, which drives the parameterised staff-role cases, and `systemCallerContext`.
- **`src/kernel/access/tenant.ts`**: provides `DEPLOYMENT_TENANT_ID`, used for tenant-scope rows.
- **`tests/support/callers.ts`**: provides `callerContextAs(role, userId)` and `testCallerContext` for building callers.
- `src/modules/inventory/services/allocate.ts` and `src/modules/orders/services/purchase-hold-records.ts` are not referenced in this file.

## Notes
- The repository is mocked at `../../repository`, so these tests never touch a database.
- The `'operator'` owner role is special-cased in the `canChangeAccount` table. It is held as a platform-scope membership with no tenant role.
=======
Unit tests for staff-account protection in the access module. They cover how `holdsStaffRole` reads a role off an account's memberships, and how `canChangeAccount` and `roleProtectedRefusal` let only a holder of `assign:Role` change a staff account. Membership rows are an in-memory table, so each case is pure. The same rule is tested end to end, with real routes and a real database, in the integration users suite.

## Key elements
- **`Row`** is the shape of one membership row as the repository returns it: `userId`, `tenantId` (`null` for a platform row), `role` and `scope` (`'tenant' | 'platform'`).
- **`memberships`** is a `Map<string, Row[]>` keyed by user id. The mocked repository reads from it.
- **`jest.mock('../../repository')`** replaces `membershipRepository` with `findByUserId` and `findByUserIds`. `findByUserIds` filters by scope and tenant. `tenantRepository` becomes an empty object.
- **`jest.mock('@infrastructure/observability/audit')`** keeps the real module but overrides `recordAudit`. The override pushes the audit fields into `recorded` instead of writing a row.
- **`hold(userId, tenant, platform?)`** seeds memberships. A tenant role goes under `DEPLOYMENT_TENANT_ID`, and an optional platform role goes under a `null` tenant.
- **`beforeEach`** clears `memberships` and `recorded`.
- **`describe('holdsStaffRole')`** runs a parameterized check over every `PRESET_ROLES` entry that is tenant-scoped and not `assignable: false`. Each must read as holding a staff role. It also checks that a platform-only `operator` counts as a holder and that a user with no membership does not.
- **`describe('staffHoldersAmong')`** checks that, for a list of ids, it returns the `Set` of those holding a role in either scope.
- **`describe('mayChangeAccount')`** is a truth table for the pure domain rule, `mayChangeAccount({ holdsAssignRole }, { holdsStaffRole })`:
  - A non-staff account can be changed by anyone.
  - A staff account can be changed only by a caller who holds `assign:Role`.
- **`describe('canChangeAccount')`** tests the service with a caller context built by `callerContextAs(role, id)`:
  - Support or a moderator cannot change a staff, admin or platform-only account.
  - An admin can change staff and other admins.
  - A caller's own account is judged like any other.
  - The system actor (`systemCallerContext('User')`) skips the check.
  - `testCallerContext`, the stranger caller, cannot change a staff account.
- **`describe('roleProtectedRefusal')`** checks two cases:
  - For a customer account it returns `undefined` and records no audit.
  - For a protected account it returns a failure with status 403 and code `ROLE_MANAGEMENT_REQUIRED`. It also records one audit entry: `security.forbidden`, outcome `failure`, `targetType: 'user'`, `targetId: 'owner'`, and metadata `{ reason: 'role_protected', tenantRule: true }`.

## Relationships
- **`src/modules/access/services/index.ts`** supplies `accessService`, the unit under test. It provides `holdsStaffRole`, `staffHoldersAmong`, `canChangeAccount` and `roleProtectedRefusal`.
- **`src/modules/access/domain/index.ts`** supplies `mayChangeAccount`, called directly. The rule itself lives in `src/modules/access/domain/protection.ts`, which the domain index exposes.
- **`src/kernel/permissions.ts`** supplies `PRESET_ROLES`, which drives the parameterized staff-role cases, and `systemCallerContext`.
- **`src/kernel/access/tenant.ts`** supplies `DEPLOYMENT_TENANT_ID`, the tenant id that `hold` uses for tenant rows.
- **`tests/support/callers.ts`** (imported as `@tests/callers`) supplies `callerContextAs` and `testCallerContext`.
- The repository and audit modules are mocked, so no database or audit writer is touched.

## Notes
- The `jest.mock` factories reference the module-level `memberships` and `recorded`. They only touch them lazily inside closures, so keep any access to them inside functions.
- A platform-only `operator` has no shop role but still counts as holding a staff role.
- In the `canChangeAccount` table, `null` as the owner role means a customer with no membership. The `'operator'` owner role is seeded as a platform membership, and the other owner roles as tenant memberships.
>>>>>>> core

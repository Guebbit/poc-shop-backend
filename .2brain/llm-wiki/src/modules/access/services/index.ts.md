---
source: src/modules/access/services/index.ts
source_sha256: 6cb1fd6ad45aea0fe0603fad4cd875c8fc33691d5ec30caf0fb9ec68e70632e6
context_sha256: 4757b04dde3e550bff864a3d8bc9186464305daf113468021f22cbd140de049a
<<<<<<< HEAD
generated_at: 2026-12-14T11:24:06.125449+00:00
=======
generated_at: 2026-12-19T06:16:12.419764+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/index.ts

## Purpose
<<<<<<< HEAD
Barrel file for the access service. It gathers the three implementation files (`grants`, `memberships`, `protection`) plus the audit helpers from `role-audit` behind one import point. It exposes every database-touching operation as the single `accessService` object. Constants, the error class and the pure grant and ownership checks are exported by name.

## Key elements
- **`accessService`**: an object bundling the database-reading and database-writing operations:
=======
The barrel file for the access service. It joins three implementation files into one public entry point: `grants` (who may hand out which role), `memberships` (who holds which role where) and `protection` (protection of staff accounts). Every operation that reads or writes the database is exposed through the `accessService` object. Constants, the error class and the pure grant and ownership checks are named exports.

## Key elements
- **`accessService`**: a plain object that gathers the module's database-touching operations:
>>>>>>> core
  - From `grants`: `grantRefusalAudited`.
  - From `memberships`: `assignRole`, `bootstrapAccess`, `ensureTenant`, `eraseMemberships`, `membersHolding`, `membershipIn`, `membershipsOf`, `revokeRole`, `rolesOf`, `rolesOfMany`.
  - From `protection`: `canChangeAccount`, `holdsStaffRole`, `roleProtectedRefusal`, `staffHoldersAmong`.
  - From `role-audit`: `auditRoleAssigned`, `auditRoleRevoked`.
- **Named re-exports from `grants`**: `AccessInvariantError`, `assertCanGrant`, `grantableRoles`, and the type `GrantRefusal`.
<<<<<<< HEAD
- **Named re-export from `memberships`**: `DEPLOYMENT_TENANT_SLUG`.
- **Named re-exports from `protection`**: `roleManagementRequired`, `ROLE_PROTECTED_REASON`, `TENANT_REFUSAL_REASONS`.

## Relationships
- Imports from and re-exports `./grants`, `./memberships`, `./protection` and `./role-audit`. It contains no logic of its own.
- The module's `src/modules/access/index.ts` and `src/modules/access/module.ts`, `src/modules/access/scripts/bootstrap-access.ts`, the integration and unit tests, and the `account` files (`src/modules/account/roles.ts`, `src/modules/account/services/two-factor-enrollment.ts`, `src/modules/account/session/auth-context.ts`, `src/modules/account/session/listing.ts`) are graph neighbors. So is `scenarios/access-model.ts`. They are probably consumers of this surface, but the file itself doesn't show which names each one uses.

## Notes
- `role-audit`'s `auditRoleChange` and the grant internals are deliberately not published. Only `auditRoleAssigned` and `auditRoleRevoked` are reachable, and only through `accessService`.
- `assertCanGrant`, `grantableRoles`, `roleManagementRequired` and the reason constants are named exports rather than `accessService` members. They are the pure checks and constants, which don't read or write the database.
- The file's header points to `docs/understand/authorization.md#where-it-lives` for background.
=======
- **Named re-exports from `memberships`**: `DEPLOYMENT_TENANT_SLUG`.
- **Named re-exports from `protection`**: `roleManagementRequired`, `ROLE_PROTECTED_REASON`.

## Relationships
- Imports and re-exports from `grants.ts`, `memberships.ts` and `protection.ts`. It imports only `auditRoleAssigned` and `auditRoleRevoked` from `role-audit.ts`.
- The wider module surface is `src/modules/access/index.ts` and `module.ts`, which sit in the same module as this file. The tests (`access.test.ts`, `grantable-roles.test.ts`, `protection.test.ts`), `src/modules/access/scripts/bootstrap-access.ts` and `scenarios/access-model.ts` are also graph neighbors, as are the account files `roles.ts`, `two-factor-enrollment.ts`, `auth-context.ts` and `listing.ts`. The index itself shows none of these interactions.

## Notes
- `auditRoleChange` from `role-audit` and the grant internals are deliberately not published. Only `auditRoleAssigned` and `auditRoleRevoked` are reachable, and only through `accessService`.
- The pure checks (`assertCanGrant`, `grantableRoles`, `roleManagementRequired`) are named exports, not part of `accessService`. Add new database-touching operations to the `accessService` object, and add pure helpers as named exports.
- The file has no logic of its own. It only imports, re-exports and assembles the object.
>>>>>>> core

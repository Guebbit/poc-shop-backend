---
source: src/modules/access/services/index.ts
source_sha256: 7c7c7a1a90e86a1b2f726fc906609ed6bf0d8546289ef348956c6931250f732d
context_sha256: 4757b04dde3e550bff864a3d8bc9186464305daf113468021f22cbd140de049a
generated_at: 2026-12-14T11:24:06.125449+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/index.ts

## Purpose
Barrel file for the access service. It gathers the three implementation files (`grants`, `memberships`, `protection`) plus the audit helpers from `role-audit` behind one import point. It exposes every database-touching operation as the single `accessService` object. Constants, the error class and the pure grant and ownership checks are exported by name.

## Key elements
- **`accessService`**: an object bundling the database-reading and database-writing operations:
  - From `grants`: `grantRefusalAudited`.
  - From `memberships`: `assignRole`, `bootstrapAccess`, `ensureTenant`, `eraseMemberships`, `membersHolding`, `membershipIn`, `membershipsOf`, `revokeRole`, `rolesOf`, `rolesOfMany`.
  - From `protection`: `canChangeAccount`, `holdsStaffRole`, `roleProtectedRefusal`, `staffHoldersAmong`.
  - From `role-audit`: `auditRoleAssigned`, `auditRoleRevoked`.
- **Named re-exports from `grants`**: `AccessInvariantError`, `assertCanGrant`, `grantableRoles`, and the type `GrantRefusal`.
- **Named re-export from `memberships`**: `DEPLOYMENT_TENANT_SLUG`.
- **Named re-exports from `protection`**: `roleManagementRequired`, `ROLE_PROTECTED_REASON`, `TENANT_REFUSAL_REASONS`.

## Relationships
- Imports from and re-exports `./grants`, `./memberships`, `./protection` and `./role-audit`. It contains no logic of its own.
- The module's `src/modules/access/index.ts` and `src/modules/access/module.ts`, `src/modules/access/scripts/bootstrap-access.ts`, the integration and unit tests, and the `account` files (`src/modules/account/roles.ts`, `src/modules/account/services/two-factor-enrollment.ts`, `src/modules/account/session/auth-context.ts`, `src/modules/account/session/listing.ts`) are graph neighbors. So is `scenarios/access-model.ts`. They are probably consumers of this surface, but the file itself doesn't show which names each one uses.

## Notes
- `role-audit`'s `auditRoleChange` and the grant internals are deliberately not published. Only `auditRoleAssigned` and `auditRoleRevoked` are reachable, and only through `accessService`.
- `assertCanGrant`, `grantableRoles`, `roleManagementRequired` and the reason constants are named exports rather than `accessService` members. They are the pure checks and constants, which don't read or write the database.
- The file's header points to `docs/understand/authorization.md#where-it-lives` for background.

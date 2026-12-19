---
source: src/modules/access/services/index.ts
generated_at: 2026-12-19T11:10:31.129453+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/index.ts

## Purpose
Barrel and single entry point for the access service. It brings together the three implementation files: `grants` (who may hand out which role), `memberships` (who holds which role where), and `protection` (staff-account protection). Together with `role-audit`, they sit behind one object, `accessService`. Constants, the error class and the pure grant and ownership checks are separate named exports.

## Key elements
- **`accessService`**: object grouping every operation that reads or writes the database:
  - From `grants`: `grantRefusalAudited`.
  - From `memberships`: `assignRole`, `revokeRole`, `bootstrapAccess`, `ensureTenant`, `eraseMemberships`, `membersHolding`, `membershipIn`, `membershipsOf`, `rolesOf`, `rolesOfMany`.
  - From `protection`: `canChangeAccount`, `holdsStaffRole`, `roleProtectedRefusal`, `staffHoldersAmong`.
  - From `role-audit`: `auditRoleAssigned`, `auditRoleRevoked`.
- **Re-exported from `grants`**: `AccessInvariantError`, `assertCanGrant`, `grantableRoles`, and the type `GrantRefusal`.
- **Re-exported from `memberships`**: `DEPLOYMENT_TENANT_SLUG`.
- **Re-exported from `protection`**: `roleManagementRequired`, `ROLE_PROTECTED_REASON`.

## Relationships
- Delegates to `services/grants.ts`, `services/memberships.ts`, `services/protection.ts` and `services/role-audit.ts`. It contains no logic of its own.
- The module's wider surface (`src/modules/access/index.ts`, `src/modules/access/module.ts`) and `src/modules/access/scripts/bootstrap-access.ts` sit alongside it in the access module. The graph lists the account files (`src/modules/account/roles.ts`, `src/modules/account/services/two-factor-enrollment.ts`, `src/modules/account/session/auth-context.ts`, `src/modules/account/session/listing.ts`) and `scenarios/access-model.ts` as neighbors. The file itself only shows what it exports, not how each neighbor uses it.
- The unit and integration tests under `src/modules/access/tests/` are also graph neighbors. They exercise grantable roles, protection and the access service.

## Notes
- `auditRoleChange` from `role-audit` and the grant internals are intentionally not published. Only `auditRoleAssigned` and `auditRoleRevoked` are exposed, and only through `accessService`.
- Convention: anything that touches the database goes through `accessService`. The pure checks (`assertCanGrant`, `grantableRoles`, `roleManagementRequired`) and the constants are imported directly.
- Further documentation is referenced at `docs/understand/authorization.md#where-it-lives`.

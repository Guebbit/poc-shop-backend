---
source: src/modules/access/services/memberships.ts
source_sha256: 9c7329fc2536aaba3450db116ba38e057b4472312328553ef1982f7c0dfdbd8a
context_sha256: 67d15d8f37ae2705bf438b70435fa8308d9c4024bc43ebd64f46c6156198c4bf
generated_at: 2026-12-14T11:24:16.871344+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/memberships.ts

## Purpose
The membership half of the access model: tenants, who holds which role in which place, and the writes that change it. A role lives in exactly one place, the membership row. The user document holds none. This file wraps the tenant and membership repositories with grant validation, revoke checks and audit calls.

## Key elements
- `ensureTenant(slug, name, id?)`: upserts a tenant by lowercased slug. Only `bootstrapAccess` passes `id`.
- `membershipsOf(userId)`: every membership row the user has.
- `membershipIn(userId, tenantId, scope)`: the user's membership in one place, or `null`.
- `assignRole(userId, tenantId, scope, roleName, granter, context?, session?)`: validates the grant with `validateGrant`, lowercases the role name, then upserts the membership.
  - `granter` is required, so there is no way to skip the check.
  - Errors surface as promise rejections, not synchronous throws.
  - With a `context`, a failed grant is audited as a failure under `ROLE_ASSIGNED`.
  - A success is audited here only when no `session` was passed.
- `revokeRole(userId, tenantId, scope, context, session?)`: runs `assertCanRevoke(context)`, finds the membership and deletes it.
  - Revoking a membership that doesn't exist is a no-op.
  - Failures are audited as `ROLE_REVOKED` failures.
  - A success is audited only when a role was actually removed and no `session` was passed.
- `eraseMemberships(userId, session)`: deletes all of a user's memberships, in tenant and platform scope, inside the erasure transaction. It is the `personalData.erase` hook of the module's `roles` section.
- `rolesOf(userId, tenantId)`: returns `{ tenant, platform }` role names, with `null` where no membership exists. There is no fallback role.
- `rolesOfMany(userIds, tenantId, scope='tenant')`: the batch version, using one query. It returns a `Map<userId, role>`, and an empty input returns an empty map without a query.
- `DEPLOYMENT_TENANT_SLUG`: the constant `'default'`.
- `bootstrapAccess(name)`: ensures the single deployment tenant exists, using the fixed `DEPLOYMENT_TENANT_ID`. It is idempotent.
- `membersHolding(tenantId, sets)`: returns the ids of tenant members whose role grants any of the named permission sets, plus those with unrestricted roles.

## Relationships
- `../repository`: all persistence goes through `membershipRepository` and `tenantRepository`.
- `../model`: supplies the `MembershipDocument` and `TenantDocument` types.
- `./grants`: `validateGrant` gates `assignRole`, and `assertCanRevoke` gates `revokeRole`.
- `./role-audit`: `auditRoleAssigned`, `auditRoleRevoked` and `auditRoleChange` write the audit entries.
- `../audit`: `accessAuditActions` supplies the `ROLE_ASSIGNED` and `ROLE_REVOKED` action names.
- `@kernel/permissions`: `PRESET_ROLES` and `isUnrestrictedRole` are used by `membersHolding`.
- `@kernel/access/tenant`: `DEPLOYMENT_TENANT_ID` is used by `bootstrapAccess`.
- `@types`: `AuthorizationScope` and `CallerContext`.
- `./index` presumably re-exports this module's API. That is not visible in this file.

## Notes
- When a `session` is passed to `assignRole` or `revokeRole`, only failures are audited. The caller must audit the success after commit, using `auditRoleAssigned` or `auditRoleRevoked`.
- Seeders and test fixtures with no granter to check against should write memberships through the module's `factories.ts` instead of `assignRole`.
- Revoking or erasing the last administrator of a place is allowed on purpose.
- In `revokeRole`, a caller refused at `assertCanRevoke` never reaches the lookup, so the failure audit row carries no `role`.
- `membersHolding` matches roles in memory against the preset roles and queries the database once for the matching roles' members. It skips roles with `assignable === false`, such as `system`. An empty `sets` array returns administrators only.

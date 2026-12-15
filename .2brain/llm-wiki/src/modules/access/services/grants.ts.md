---
source: src/modules/access/services/grants.ts
generated_at: 2026-12-14T11:23:54.425683+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/grants.ts

## Purpose
Defines the rules for who may hand out which role. A grant is refused if the role isn't a declared, assignable preset in the target scope, or if the granter lacks `assign:Role`. The rules are enforced by throwing or returning refusals, not left as documentation. The file only decides and audits. It writes no memberships.

## Key elements
- `ASSIGN_RULE` (`'assign:Role'`): the permission that lets someone grant a staff role or change an account that holds one.
- `AccessInvariantError`: extends `ConflictError`. The HTTP error interpreter maps it to 409 via `instanceof`.
- `GrantRefusal`: `{ kind: 'not_granter' | 'unknown_role', message }`. `not_granter` maps to a 403 and `unknown_role` to a 422 on the `role` field. The message is internal only.
- `checkGrant` (private): the non-throwing core, returning `{ lowered }` or `{ refusal }`. Its checks run in this order:
  1. The granter must hold `assign:Role`. This runs first, so a non-granter learns nothing about which role names exist.
  2. `findRole(lowered)` must return a role whose `scope` matches the requested scope.
  3. The role must not have `assignable === false`.
- `validateGrant(scope, roleName, granter)`: throws `AccessInvariantError` on a refusal. Otherwise it returns the lowercased role name.
- `grantableRoles(scope, granter)`: returns the names of `PRESET_ROLES` in that scope that `checkGrant` would accept. Clients use it to build role pickers. It has no authority of its own, because the write path re-checks.
- `assertCanGrant`: a dry run of `validateGrant` that returns nothing. Callers use it to validate before committing other state.
- `grantRefusalAudited(scope, roleName, granter, context, userId?)`: returns the `GrantRefusal`, or `undefined` if the grant is acceptable. On a refusal it first writes a failure audit row for `ROLE_ASSIGNED`.
- `assertCanRevoke(context)`: the revoke counterpart. It passes for the system actor or a holder of `assign:Role`, and otherwise throws `AccessInvariantError`.

## Relationships
- `@kernel/permissions` supplies `findRole`, `PRESET_ROLES` and `PermissionRuleId`. These are the source of role scope and `assignable` data.
- `@kernel/ability` supplies `holds`, used in `assertCanRevoke`.
- `@kernel/access/tenant` supplies `DEPLOYMENT_TENANT_ID`. It is the tenant ID in the audit row when the scope is `tenant`.
- `@infrastructure/http/errors` supplies `ConflictError`, which `AccessInvariantError` extends.
- `../audit` supplies `accessAuditActions`. `./role-audit` supplies `auditRoleChange`. Both are used for the failed-grant audit.
- `@types` supplies `AuthorizationScope` and `CallerContext`.
- The doc comments say account create and update call `grantRefusalAudited`, and they point to `saveWithRole` in `users/services/update.ts` as a caller of the grant checks. The `assignRole` the comments refer to is not defined in this file. `src/modules/access/services/index.ts` is a neighbor, but this file's content doesn't show how it uses it.

## Notes
- The `granter` argument is required. The code comments say a check that fails open on an omitted argument is no protection. Seeders write through `factories.ts` instead.
- Audiences such as `customer`, `unverified` and `guest` are computed, never granted. Grants of those names are refused as `unknown_role`.
- A role's permissions come only from the generated preset YAML, with no caller-supplied list. The file therefore doesn't re-validate permission keys. The comments say `tests/cross-cutting/authorization-keys.test.ts` covers that.
- The role name is lowercased before lookup, and the audit row also records it lowercased.

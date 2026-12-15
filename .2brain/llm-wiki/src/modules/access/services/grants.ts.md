---
source: src/modules/access/services/grants.ts
source_sha256: 0331a580cc648cf8ffb84e48fd525ea7a5ef8787972accf55cb5e7da52c748d7
context_sha256: f041ea93111874f8e6ef693dc74be966d46f2ac13c187d00edf66a212222f200
generated_at: 2026-12-15T06:07:40.767198+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/grants.ts

## Purpose
Defines the rules for who may hand out which role. A grant is refused when the role name isn't declared in the requested scope (or isn't assignable), or when the granter lacks the `assign:Role` permission. The rules are executed as refusals, not left as documentation. The file also provides the matching check for revoking a role.

## Key elements
- `ASSIGN_RULE` is the `'assign:Role'` permission id that gates granting and revoking staff roles.
- `AccessInvariantError` extends `ConflictError`. `databaseErrorInterpreter` maps it to HTTP 409 by `instanceof`.
- `GrantRefusal` has the shape `{ kind: 'not_granter' | 'unknown_role', message }`. `not_granter` is meant to become a 403 and `unknown_role` a 422 on the `role` field. The message is internal only and is never sent to a client.
- `checkGrant` (not exported) is the non-throwing core. It returns `{ lowered }` or `{ refusal }`, and checks in this order:
  1. The granter holds `assign:Role`.
  2. `findRole(lowercased name)` exists and its `scope` matches.
  3. The role's `assignable` is not `false`.
- `validateGrant(scope, roleName, granter)` calls `checkGrant`. It throws `AccessInvariantError` on refusal and otherwise returns the lowercased role name.
- `grantableRoles(scope, granter)` returns the names of `PRESET_ROLES` in that scope that would pass `checkGrant`. Clients build role pickers from it, so the picker and the write path agree.
- `assertCanGrant(scope, roleName, granter)` is a dry-run `validateGrant` that returns nothing. It lets callers check before committing other state.
- `grantRefusalAudited(scope, roleName, granter, context, userId?)` returns the `GrantRefusal` instead of throwing. On refusal it first writes a failed `ROLE_ASSIGNED` audit entry through `auditRoleChange`. It returns `undefined` when the grant would be accepted.
- `assertCanRevoke(context)` passes for the system actor or a caller where `holds(caller, 'assign', 'Role')`. Otherwise it throws `AccessInvariantError`.

## Relationships
- `@kernel/permissions` (`src/kernel/permissions.ts`) supplies `findRole`, `PRESET_ROLES` and the `PermissionRuleId` type.
- `@kernel/ability` (`src/kernel/ability.ts`) supplies `holds`, which `assertCanRevoke` uses.
- `@kernel/access/tenant` (`src/kernel/access/tenant.ts`) supplies `DEPLOYMENT_TENANT_ID`. The audit row uses it for the `tenant` scope and `null` for other scopes.
- `@infrastructure/http/errors` (`src/infrastructure/http/errors.ts`) supplies the `ConflictError` base class.
- `../audit` (`src/modules/access/audit.ts`) supplies `accessAuditActions`.
- `./role-audit` (`src/modules/access/services/role-audit.ts`) supplies `auditRoleChange`, which writes the failed-grant audit row.
- `@types` (`src/types/index.ts`) supplies `AuthorizationScope` and `CallerContext`.
- The source comments refer to `assignRole`, which this file does not define. They also name the `saveWithRole` caller, which validates a role change before saving the rest of the document.

## Notes
- `granter` is a required argument on purpose. An omitted argument would have to mean "no check", which would fail open. Seeders that have no one to escalate from write through `factories.ts` instead.
- The permission is checked before the role name. A caller without `assign:Role` learns nothing about which role names exist.
- Role names are lowercased before lookup.
- Roles come only from the generated presets (`shared/rules/authorization-roles.generated.yaml`). There is no role editor, so declared permission keys are not re-checked on each grant. `tests/cross-cutting/authorization-keys.test.ts` covers that check once.
- `customer`, `unverified` and `guest` are computed audiences and are never granted.

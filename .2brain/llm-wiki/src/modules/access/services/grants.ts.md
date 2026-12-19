---
source: src/modules/access/services/grants.ts
generated_at: 2026-12-19T11:10:19.826270+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/grants.ts

## Purpose
Defines the rules for who may hand out which role. A grant is refused if the role isn't declared or isn't assignable in the requested scope. It is also refused if the granter lacks the `assign:Role` permission. Each rule is enforced as an executed refusal, not left as documentation. The file also supplies the matching revoke check and a list of grantable roles for client pickers.

## Key elements
- `ASSIGN_RULE` — the `'assign:Role'` permission id, which gates granting and revoking staff roles.
- `AccessInvariantError` — extends `ConflictError` (name `'AccessInvariantError'`), so the infrastructure error interpreter maps it to 409 by `instanceof`.
- `GrantRefusal` — `{ kind: 'not_granter' | 'unknown_role', message }`. `not_granter` is meant for a 403 and `unknown_role` for a 422 on the `role` field. The message is internal and never sent to a client.
- `checkGrant` (private) — the non-throwing core. It lowercases the role name and checks in this order:
  1. The granter must hold `assign:Role`.
  2. `findRole` must return a role whose `scope` matches the requested scope.
  3. The role must not have `assignable === false`.

  It returns `{ lowered }` or `{ refusal }`.
- `validateGrant(scope, roleName, granter)` — throws `AccessInvariantError` on refusal, otherwise returns the lowered role name.
- `grantableRoles(scope, granter)` — returns the names of the `PRESET_ROLES` in that scope that `checkGrant` would accept. It is meant for building role pickers, so the picker and the write path agree. It has no authority of its own.
- `assertCanGrant` — a `validateGrant` that returns nothing. Callers use it as a dry run before committing other state.
- `grantRefusalAudited(scope, roleName, granter, context, userId?)` — returns the `GrantRefusal` instead of throwing. Before returning it, it audits a failed role-assigned attempt via `auditRoleChange`. It returns `undefined` when the grant would be accepted.
- `assertCanRevoke(context)` — passes for the system actor or a caller who `holds(caller, 'assign', 'Role')`. Otherwise it throws `AccessInvariantError`.

## Relationships
- `src/kernel/permissions.ts` provides `findRole`, `PRESET_ROLES` and `PermissionRuleId`.
- `src/kernel/ability.ts` provides `holds`, used by `assertCanRevoke`.
- `src/kernel/access/tenant.ts` provides `DEPLOYMENT_TENANT_ID`, recorded on audit rows for tenant-scope refusals.
- `src/infrastructure/http/errors.ts` provides `ConflictError`, the base of `AccessInvariantError`.
- `src/modules/access/audit.ts` provides `accessAuditActions`, whose `ROLE_ASSIGNED` action is recorded for refused grants.
- `src/modules/access/services/role-audit.ts` provides `auditRoleChange`, called when a refusal is audited.
- `src/types/auth-context.ts` and `src/types/index.ts` relate to the `AuthorizationScope` and `CallerContext` types imported from `@types`.

## Notes
- `granter` is a required argument on purpose. An omitted one would have to mean "no check", which would fail open. Per the docs, seeders skip this check by writing through the access module's test `factories.ts`.
- The permission check runs before the role lookup. A caller without `assign:Role` learns nothing about which role names exist.
- Role names are lowercased before lookup.
- Roles such as `customer`, `unverified` and `guest` are audiences. They are computed, never granted, so they are refused.
- Role permissions come only from presets in `shared/rules/authorization-roles.generated.yaml`. This file does not re-validate permission keys on each grant. The comments say `tests/cross-cutting/authorization-keys.test.ts` proves it for every preset.
- The audit row for a refused grant uses `DEPLOYMENT_TENANT_ID` for `tenant` scope and `null` otherwise.
- The doc comments say `assertCanGrant` is used by `saveWithRole` in `users/services/update.ts` to validate a role change before saving the rest of the document.

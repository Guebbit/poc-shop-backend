---
source: src/modules/access/services/protection.ts
<<<<<<< HEAD
source_sha256: 0f633e1845e76c56d099c5b710840d76ff143b3c00ae9c1332de577cdb791396
context_sha256: db51e2c22c88854ed9983d3d80ab3d46b21d0d8bb5638393ea226f3be4b92cf4
generated_at: 2026-12-14T11:24:31.964788+00:00
=======
source_sha256: 32ebdb0e6192c86ec2193c8af129ce5a2bca9b5386cb027d6ceb4860cf9e42a2
context_sha256: bf3be3893dfd3acdb778aec05439dcbfecf75dfc8e8343d1f6804529d6b8166a
generated_at: 2026-12-19T06:16:27.878482+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/protection.ts

## Purpose
<<<<<<< HEAD
Implements "protection of people" rules: an account that holds a staff role may only be changed by a caller holding `assign:Role`. It provides the lookups, the permission check, and the ready-made `403 ROLE_MANAGEMENT_REQUIRED` refusal (with an audit row) that services use before modifying an account.

## Key elements
- `ROLE_PROTECTED_REASON` (`'role_protected'`): the `metadata.reason` written on a `security.forbidden` row for this refusal.
- `TENANT_REFUSAL_REASONS`: the list of reasons that count as tenant business (currently only `ROLE_PROTECTED_REASON`), which the platform operator's incident view leaves out.
- `holdsStaffRole(userId)`: true if the person has any membership rows, in the site or over the installation. It reads membership rows fresh, not a session, because the account's owner isn't the one making the request.
- `staffHoldersAmong(userIds)`: batched version of `holdsStaffRole`. It runs two queries (tenant-scoped and platform-scoped) and returns the set of ids that hold a staff role.
=======
Enforces "protection of people": an account that holds a staff role may only be changed by a holder of `assign:Role`. It provides the checks and the refusal envelope services use before modifying another account. The module header also mentions flagging a money step on one's own order in the audit trail, but no code for that is in this file.

## Key elements
- `ROLE_PROTECTED_REASON` (`'role_protected'`): the `metadata.reason` value written on the `security.forbidden` audit row for this refusal.
- `holdsStaffRole(userId)`: true if the user has any membership rows (site or installation). It reads membership rows fresh instead of using a session, because it is asked about the account's owner, who is not the one making the request.
- `staffHoldersAmong(userIds)`: the batched version of `holdsStaffRole`. It runs two queries, one for the deployment tenant and one for the platform, and returns a `Set` of the ids that hold a staff role.
>>>>>>> core
- `canChangeAccount(context, accountId)`: decides whether the caller may change the account.
  - It returns `true` without a lookup for the system actor or for a holder of `assign:Role`.
  - Otherwise it looks up whether the target holds a staff role and passes that to `mayChangeAccount`.
  - The caller's own account is judged like any other.
<<<<<<< HEAD
- `roleManagementRequired()`: builds the `403` `ROLE_MANAGEMENT_REQUIRED` reject envelope with a translated message.
- `roleProtectedRefusal(context, accountId)`: returns `undefined` if the change is allowed. Otherwise it calls `auditForbidden` (target type `user`, reason `role_protected`) and returns the 403 envelope.

## Relationships
- **`src/modules/access/domain/protection.ts`** (via `../domain`): supplies the pure rule `mayChangeAccount`, which this file feeds with caller and target facts.
- **`src/modules/access/services/memberships.ts`**: `membershipsOf` and `rolesOfMany` provide the membership data behind the staff-role checks.
- **`src/kernel/ability.ts`**: `holds(caller, 'assign', 'Role')` checks the caller's permission.
- **`src/kernel/access/tenant.ts`**: `DEPLOYMENT_TENANT_ID` scopes the tenant-role query in `staffHoldersAmong`.
- **`src/infrastructure/observability/forbidden.ts`**: `auditForbidden` records the failed attempt.
- **`src/infrastructure/http/response.ts`** and **`src/infrastructure/i18n/index.ts`**: `generateReject` and `t` build the localized error envelope.
- **`src/types/auth-context.ts`** (via `@types`): supplies the `CallerContext` type.
- **Role and audit modules** (`src/modules/users/services/role.ts`, `src/modules/users/services/role-refusal.ts`, `src/modules/audit-logs/service.ts`): these are graph neighbors of this file. The file's content shows no direct interaction with them.

## Notes
- The caller context is required on purpose. A missing caller would have to answer yes or no, and a default "yes" would make the protection fail open. Paths with no request behind them, such as self-erasure, don't call this check.
- The check runs after the route's own permission key. A moderator who may erase accounts can erase customers, but not the administrator.
- A key never changes its minter's account, and a staff member without `assign:Role` cannot change their own account.
- `auditForbidden` is not awaited or chained, so the audit write is fire-and-forget here.
=======
- `roleManagementRequired()`: builds the `403 ROLE_MANAGEMENT_REQUIRED` response with the i18n message `generic.error-role-management-required`.
- `roleProtectedRefusal(context, accountId)`: wraps `canChangeAccount`. It resolves to `undefined` if the change is allowed. Otherwise it calls `auditForbidden` (target type `user`, with `reason: 'role_protected'` and `tenantRule: true`) and resolves to the 403 envelope.

## Relationships
- `src/modules/access/domain/index.ts` (which exposes `mayChangeAccount`) and `src/modules/access/domain/protection.ts`: `mayChangeAccount` holds the actual decision rule. This file supplies its inputs: `holdsAssignRole` and `holdsStaffRole`.
- `src/modules/access/services/memberships.ts`: `membershipsOf` and `rolesOfMany` provide the membership data.
- `src/kernel/ability.ts`: `holds(caller, 'assign', 'Role')` checks the permission.
- `src/kernel/access/tenant.ts`: `DEPLOYMENT_TENANT_ID` scopes the tenant-role query in `staffHoldersAmong`.
- `src/infrastructure/observability/forbidden.ts`: `auditForbidden` records the refusal.
- `src/infrastructure/http/response.ts`: `generateReject` and `ResponseReject` build the 403.
- `src/infrastructure/i18n/index.ts`: `t` translates the error message. `src/infrastructure/i18n/context.ts` is a neighbor of the i18n layer.
- `src/types/index.ts` and `src/types/auth-context.ts`: provide the `CallerContext` type.
- `src/modules/users/services/role.ts`, `src/modules/users/services/role-refusal.ts` and `src/modules/access/services/index.ts` sit in the neighbor graph. This file does not import them, so any dependency is on their side.

## Notes
- The check runs after the route's own permission check. For example, a moderator who may erase accounts can erase customers but not the administrator.
- The caller is deliberately required, not optional, so the protection cannot fail open. Paths with no request behind them, such as self-erasure, do not call it.
- The `tenantRule: true` marker is what the platform operator's incident view (audit-logs) uses to leave these rows out. It does not key on `reason`.
- A staff member without `assign:Role` cannot change their own account. An API key cannot change the account of the person who minted it.
>>>>>>> core

---
source: src/modules/access/services/protection.ts
source_sha256: 32ebdb0e6192c86ec2193c8af129ce5a2bca9b5386cb027d6ceb4860cf9e42a2
context_sha256: bf3be3893dfd3acdb778aec05439dcbfecf75dfc8e8343d1f6804529d6b8166a
generated_at: 2026-12-19T11:10:46.323975+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/services/protection.ts

## Purpose
Implements the "protection of people" rule. An account that holds a staff role can be changed only by a holder of `assign:Role`. The file also supplies the 403 refusal, and an audit record, for callers who fail that check. Its module doc also mentions flagging a money step on one's own order in the audit trail, but no code for that is in this file.

## Key elements
- `ROLE_PROTECTED_REASON` (`'role_protected'`): the `metadata.reason` value written on the `security.forbidden` audit row.
- `holdsStaffRole(userId)`: returns true if the user has any membership rows. It reads them fresh instead of using a session, because it is asked about the account's owner and not about the current requester.
- `staffHoldersAmong(userIds)`: the batched version of `holdsStaffRole`. It runs two queries, one for tenant roles in `DEPLOYMENT_TENANT_ID` and one for platform roles, and returns the set of ids that hold a staff role.
- `canChangeAccount(context, accountId)`: decides whether the caller may change the account.
  - It answers yes without a lookup for the system actor or for a holder of `assign:Role`.
  - Otherwise it looks up whether the target holds a staff role and passes that to the domain rule `mayChangeAccount`.
  - The caller's own account is judged like any other.
- `roleManagementRequired()`: builds the `403 ROLE_MANAGEMENT_REQUIRED` reject envelope with a localized message.
- `roleProtectedRefusal(context, accountId)`: returns `undefined` if the change is allowed. If not, it calls `auditForbidden` and returns the 403 envelope. The audit row has `targetType: 'user'`, `targetId: accountId`, and metadata `{ reason: 'role_protected', tenantRule: true }`.

## Relationships
- `src/modules/access/domain/index.ts` (with the rule in `src/modules/access/domain/protection.ts`): supplies the pure rule `mayChangeAccount`. This file collects the inputs (`holdsAssignRole`, `holdsStaffRole`) and delegates the decision to it.
- `src/modules/access/services/memberships.ts`: `membershipsOf` and `rolesOfMany` provide the staff-role lookups.
- `src/kernel/ability.ts`: `holds(caller, 'assign', 'Role')` checks the permission.
- `src/kernel/access/tenant.ts`: `DEPLOYMENT_TENANT_ID` scopes the tenant-role query.
- `src/types/index.ts` (with `src/types/auth-context.ts`): `CallerContext` is the caller type, imported from `@types`.
- `src/infrastructure/http/response.ts`: `generateReject` and `ResponseReject` build the 403 response.
- `src/infrastructure/i18n/index.ts` (and `context.ts`): `t` localizes the error message.
- `src/infrastructure/observability/forbidden.ts`: `auditForbidden` records the failed attempt.
- `src/modules/access/services/index.ts` and the users services (`src/modules/users/services/role.ts`, `src/modules/users/services/role-refusal.ts`): these are listed as graph neighbors, probably as consumers or re-exporters. This file does not show them.

## Notes
- `canChangeAccount` is meant to be asked after the route's own permission check. A moderator who may erase accounts can erase customers but not the administrator.
- The caller is deliberately required. A missing caller would force a yes or no answer, and a default "yes" would make the protection fail open. Paths with no request behind them, such as self-erasure, do not call this check.
- `tenantRule: true` marks the refusal as the tenant's own business. The platform operator's incident view (audit-logs) leaves such rows out, and it keys on this marker, not on `reason`.
- A key never changes the account of the person who minted it.

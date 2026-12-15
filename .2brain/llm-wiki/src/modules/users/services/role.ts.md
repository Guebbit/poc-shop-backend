---
source: src/modules/users/services/role.ts
source_sha256: 4e6f2874f434c777d388b4ba334661d3b3776c8f7d691332a8cc7c0f6bab47c5
context_sha256: 86203b09acc641b0081c15c695b71ab18ee2bfd44eb2c36d7baedc1931a83779
generated_at: 2026-12-14T14:41:45.854884+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/role.ts

## Purpose
The "role door" for users: `assignUserRole` and `revokeUserRole` are the only way an existing account is given or loses a staff role. Each is a state change with its own check and audit row, so a repeat yields a 409 rather than a second success. Authorization is judged by the `assign:Role` grant, not by `access`'s protection of staff accounts. Concurrent callers naming different roles both succeed and the last write wins, since there is no `If-Match` fencing.

## Key elements
- `assignUserRole(id, role, context)`: loads the user and returns 404 if missing. It then asks `accessService.grantRefusalAudited` whether the grant is refused (a refusal is audited as a failed `access.role.assigned` and mapped by `roleRefusalReject`). If the account already holds the role (compared lower-cased) it returns 409 `USER_ROLE_ALREADY_ASSIGNED`. Otherwise it writes the role and audits `auditRoleAssigned` after the commit, returning 200 with the saved user.
- `revokeUserRole(id, context)`: loads the user and returns 404 if missing. It re-checks `assign:Role` (unless `caller.system`), returning `roleManagementRequired()` on failure. It returns 409 `USER_ROLE_NOT_ASSIGNED` if no role is held. Otherwise it calls `accessService.revokeRole`, audits `auditRoleRevoked` with the previously held role, and returns 200.
- `writeRole` (private): runs in one `withTransaction`. It calls `markModified('updatedAt')` and saves the user so the edit stamp moves, then runs the membership write in the same session. The stamp has to be forced because the role lives in the membership, which Mongoose would not see change.
- `heldRoleOf` (private): resolves the account's tenant role (or `null`) via `accessService.rolesOf` for `DEPLOYMENT_TENANT_ID`.
- `conflict` (private): builds a 409 reject with an error code and a localized message.

## Relationships
- `@modules/access` (`accessService`, `roleManagementRequired`): the source of role lookup, grant-refusal auditing, assign/revoke writes and the audit calls. `src/modules/access/services/protection.ts` is not used directly. The module header says this door is judged by the grant rather than by that protection.
- `../repository` (`userRepository`) and `../model` (`UserDocument`): load the user (`findById`) and save it inside the transaction.
- `./role-refusal` (`roleRefusalReject`): turns a grant refusal into the HTTP reject.
- `@infrastructure/runtime/database` (`withTransaction`): provides the transaction session shared by the user save and the membership write.
- `@infrastructure/http/response` (`generateReject`, `generateSuccess`): build all return values.
- `@infrastructure/i18n` (`t`): localizes the 404 and 409 messages.
- `@kernel/ability` (`holds`) and `@kernel/access/tenant` (`DEPLOYMENT_TENANT_ID`): the permission check on revoke, and the single tenant under which roles are read and written.
- `@types` (`CallerContext`): the caller's permissions and `system` flag.
- `@api/error-codes`: `ERROR_CODES` and `ErrorCode` for the 409 codes.

## Notes
- Misses are returned as rejects, not thrown, because a thrown miss cannot be told apart from a database error.
- The audit rows are written only after the transaction commits.
- The id written and audited is the loaded account's (`user.id`), never the caller's text.
- `revokeUserRole` re-checks `assign:Role` even though the route already refuses and audits this case, so the door cannot be reached around the route. `assignUserRole` gets its permission check through `grantRefusalAudited`, which is passed `context.caller.permissions`.
- `writeRole` is internal and not exported, so nothing else can re-role an account without going through a door's checks.
- Held roles are stored lower-cased, so the already-assigned comparison lower-cases the requested role.

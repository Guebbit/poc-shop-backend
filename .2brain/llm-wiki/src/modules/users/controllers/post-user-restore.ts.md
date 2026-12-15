---
source: src/modules/users/controllers/post-user-restore.ts
source_sha256: 1e602a5bb158282cafe9b7aa19f1782a3cb5f6b3e827bedd8a64bc13fbaeb80a
context_sha256: c7e0631d6baedb65bd770cb50f7ebb305fb48a7b11ad2a64c44fe818b07f826c
generated_at: 2026-12-14T14:34:07.393614+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/controllers/post-user-restore.ts

## Purpose
Controller for `POST /users/:id/restore`, which undoes an admin soft delete of a user. It configures a generic restore controller for the `user` entity rather than implementing the HTTP handling itself.

## Key elements
- `restoreUsers`: the exported controller, built with `createRestoreController`. Its configuration:
  - `entity: 'user'`
  - `restore`: calls `userService.restoreById(id, callerContextOf(request))`.
  - `present`: converts the restored user with `userService.toUserContract(user, callerContextOf(request).caller)`.
  - `notFoundKey: 'users.not-found'`
  - `basePath: '/users'`

## Relationships
- `src/infrastructure/surfaces/create-restore-controller.ts`: provides the `createRestoreController` factory that this file configures.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, which extracts the caller context from the request for both the restore and present steps.
- `src/modules/users/services/index.ts`: provides `userService`, whose `restoreById` and `toUserContract` methods are used here.
- `src/modules/users/routes.ts`: presumably where `restoreUsers` is bound to the route.

## Notes
- Per the doc comment, the endpoint returns 409 when the account is not deleted.
- `userService.restoreById` owns the `ADMIN_USER_RESTORED` audit emit, so the controller does not emit it.
- The module doc points to `docs/modules/users.md#soft-delete-vs-erasure`.

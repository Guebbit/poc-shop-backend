---
source: src/modules/users/controllers/get-user.ts
source_sha256: 0b7025f4ed09d1655e1bea944d0076c472cc9e719c129a7527fb13c486084b67
context_sha256: 9da3226a4b24e79e76e2bd46ac4a434162ca184061cb12bfad9b03ba2f5068c9
generated_at: 2026-12-14T14:33:50.068620+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/controllers/get-user.ts

## Purpose
Controller for `GET /users/:id`, which returns a single user by path id and is admin only. It builds the endpoint from the shared item-controller factory and adds a staff-read audit record and contract mapping.

## Key elements
- `getUserItem`: the exported controller, created with `createItemController` using `entity: 'user'` and `notFoundKey: 'users.not-found'`.
  - Its `fetch(id, request)` callback calls `userService.getById(id)`.
  - If no user is found, it returns `undefined`, so the factory handles the not-found response with the configured key.
  - If a user is found, it calls `recordStaffRead` with `key: 'read:User'`, `action: usersAuditActions.ADMIN_USER_VIEWED`, `targetType: 'user'`, and `targetId` and `subjectId` both set to the requested id.
  - It then returns `userService.toUserContract(user, callerContextOf(request).caller)`.

## Relationships
- `src/infrastructure/surfaces/create-item-controller.ts`: provides `createItemController`, which wraps the `fetch` callback and handles the not-found response.
- `src/modules/users/services/index.ts`: provides `userService`, used for `getById` and `toUserContract`.
- `src/kernel/staff-read.ts`: provides `recordStaffRead`, which records the admin read against the request.
- `src/modules/users/audit.ts`: provides `usersAuditActions`, whose `ADMIN_USER_VIEWED` action is recorded for the read.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, which extracts the caller from the request.
- `src/modules/users/routes.ts`: a graph neighbor of this file. The route wiring is not shown here, so the exact binding is not described.

## Notes
- The staff read is recorded only when the user exists. A missing id produces no audit record.
- `toUserContract` reads the caller's current role from the membership store on each call. The user document holds no role. This costs one extra indexed lookup per read.
- Further pipeline details are referenced in `docs/modules/users.md#the-pipeline`.

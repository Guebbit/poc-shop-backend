---
source: src/modules/users/controllers/update-user.ts
source_sha256: 5667381b96b4329cb0fb5d8f281d272f88697182700ee5f58aac44a8c8ba9129
context_sha256: 794c903c96f56593f8668e67df1ef5e15139df328a2d8f3532f0b552942cd702
generated_at: 2026-12-14T14:34:45.642784+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/controllers/update-user.ts

## Purpose

Defines the HTTP controllers for `PUT /users/:id` (replace) and `PATCH /users/:id` (merge). Both are produced by the shared `createUpdateController` factory and delegate to `userService.updateById`, which merges the fields and audits the change itself.

## Key elements

- `replaceUser` and `updateUser`: exported handlers destructured from the `replace` and `update` results of `createUpdateController`.
- Factory config:
  - `versioned: true`, `entity: 'user'`, `notFoundKey: 'users.not-found'`.
  - `replaceSchema` / `patchSchema`: the generated `ReplaceUserByIdBody` and `UpdateUserByIdBody` schemas, each with `locale` overridden by `wellFormedLocale(...)` applied to the original locale field.
  - `keptWhenOmitted: ['imageUrl']`: a PUT that omits `imageUrl` keeps the current avatar, because a client cannot send it back.
  - `update(id, changes, request)`: wraps `userService.updateById` in `writeWithUploadedImage`. The call receives `{ ...changes, ...image }` and `callerContextOf(request)`.
  - `present(user, request)`: formats the response with `userService.toUserContract(user, callerContextOf(request).caller)`.

## Relationships

- `src/infrastructure/surfaces/create-update-controller.ts`: supplies the factory that builds both handlers.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`, used to pass the caller to the service and the presenter.
- `src/infrastructure/http/uploads.ts`: provides `writeWithUploadedImage`, which handles the uploaded image around the service write.
- `src/infrastructure/http/schemas.ts`: provides `wellFormedLocale`, applied to the `locale` field.
- `src/modules/users/services/index.ts`: provides `userService` (`updateById`, `toUserContract`).
- `src/modules/users/routes.ts`: a neighbor in the graph. The file itself does not import it, so the relationship is inferred as the route wiring for these controllers.

## Notes

- `active` is deliberately not updatable here. `POST /users/:id/activate` and `/deactivate` own that change.
- Further background is in `docs/modules/users.md#the-pipeline`.

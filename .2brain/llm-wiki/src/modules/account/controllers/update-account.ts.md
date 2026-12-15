---
source: src/modules/account/controllers/update-account.ts
source_sha256: 89ee263185f54b3dca7900f4d5ec70af440cf08fc287efff9d6c2c2a2d33c97b
context_sha256: d313ecfdafafbeb8ff40b7dd46484d33e5f440da088281b025bc9ba524e899c5
generated_at: 2026-12-14T11:29:37.392916+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/update-account.ts

## Purpose
Defines the HTTP controllers for `PUT /account` (replace) and `PATCH /account` (merge). Both act on the caller's own account. The request carries no id, so the id comes from `request.authContext.id`. The file configures the shared `createUpdateController` factory and doesn't implement update logic itself. Email is not editable here. It changes only through `POST /account/email-change`.

## Key elements
- **`replaceAccount`** and **`updateAccount`**: handlers destructured from `createUpdateController(...)`, for PUT and PATCH respectively.
- **Schemas**: `ReplaceAccountBody` and `UpdateAccountBody` from `@api/schemas.zod`, each with `locale` wrapped in `wellFormedLocale(...)`.
- **`versioned: true`, `entity: 'account'`**: options passed to the factory.
- **`input.booleans: ['analyticsConsent']`**: this boolean arrives as a string when an edit carries an avatar (multipart).
- **`keptWhenOmitted: ['imageUrl']`**: a PUT that omits the avatar keeps the current one, because clients can't send it back.
- **`idFrom`**: returns `request.authContext!.id`. The non-null assertion relies on every mount running after `isAuth`.
- **`update`**: calls `accountService.updateProfile(id, { ...changes, ...image }, callerContextOf(request))`, wrapped in `writeWithUploadedImage` to handle an uploaded avatar.
- **`present`**: maps the updated user through `accountUserService.toAccount(user, request.authContext!.roles.tenant)`.

## Relationships
- **`src/infrastructure/surfaces/create-update-controller.ts`**: supplies the factory that produces both handlers.
- **`src/infrastructure/http/request.ts`**: provides `callerContextOf`, which builds the caller context passed to the service.
- **`src/infrastructure/http/uploads.ts`**: provides `writeWithUploadedImage`, which handles the avatar upload around the service call.
- **`src/infrastructure/http/schemas.ts`**: provides `wellFormedLocale`, used to extend both body schemas.
- **`src/modules/account/services/index.ts`**: exports `accountService`, whose `updateProfile` merges the fields and audits the change.
- **`src/modules/users/friends/account.ts`**: exports `accountUserService`, whose `toAccount` shapes the response.
- **`src/modules/account/routes.ts`**: the neighbor that mounts these handlers. The file states they always run after `isAuth`.

## Notes
- The role comes from the already-resolved auth context, as in `get-account.ts`. A profile edit never changes it, so `present` does no second lookup.
- The body schemas refuse `email`.
- `updateProfile` handles merging and auditing, so the controller adds neither.

---
source: src/modules/account/controllers/get-account.ts
source_sha256: 6f46e6aef083bd4795178c7509a2d9c75a3b7aeec467ee374d604bcc7680bb7c
context_sha256: 5a36d0f5e612c268c8035dd95a9951736cde524e1e10917ea8ec46f84b55e766
generated_at: 2026-12-14T11:27:27.457801+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/get-account.ts

## Purpose
Express controller for `GET /account`. It is a thin HTTP adapter over `accountService.getOwnProfile`. It returns the authenticated user's full profile, read fresh from the users collection. The JWT only carries id, email, username and admin, so echoing it would drop `verifiedAt` and `locale`. The response also includes the caller's abilities and idle clock, so a signed-in page reload needs no second call.

## Key elements
- `getAccount(request, response): void`: the only export. Its flow:
  1. Responds 401 if `request.authContext` is missing.
  2. Calls `accountService.getOwnProfile(authContext.id, callerContextOf(request))`.
  3. Responds 401 if no user is found. The file treats this as a dead session, not a server fault.
  4. Calls `setEtag(response, user)`.
  5. Builds the body with `accountViewOf(user, authContext)` and sends it with `successResponse<AccountView>`.
  6. Routes any rejected promise to `catchAs(response, 'getAccount')`.

## Relationships
- `src/infrastructure/http/response.ts`: provides `rejectResponse` (401s) and `successResponse` (typed `AccountView` body).
- `src/infrastructure/http/request.ts`: `callerContextOf` derives the caller context passed to the service.
- `src/infrastructure/http/controller.ts`: `catchAs` is the promise-rejection handler.
- `src/infrastructure/http/preconditions.ts`: `setEtag` sets the ETag header.
- `src/modules/account/services/index.ts`: exports `accountService`, whose `getOwnProfile` does the actual profile read.
- `src/modules/account/session/account-view.ts`: `accountViewOf` builds the response view from the user and the auth context.
- `src/types/index.ts`: supplies the `AccountView` type (imported as `@types`).
- `src/modules/account/routes.ts`: wires this handler to the route. The file itself does not show the mounting.

## Notes
- The handler is not `async`. It uses a promise chain and returns `void`.
- The ETag has two parts. The edit part is the stored document's revision, which a role change moves (see `src/modules/users/services/update.ts`). The body part changes on every read because of `lastActiveAt`. The file says `no-store` makes that harmless.
- The caller's role comes from the already-resolved `authContext`. It was read from the membership store once, at token verification, so the handler does no second lookup.

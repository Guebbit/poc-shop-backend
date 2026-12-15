---
source: src/modules/users/routes.ts
source_sha256: 76fd87dbde07f3d2a7b6e35b4d69023ed4b8164fbd330fba4bfc4710122a34c2
context_sha256: 08792d92a2baaf3af4aa6cc0010ca084c3dd90eefab2b7152ab575060a2ca66d
generated_at: 2026-12-14T14:37:48.470211+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/routes.ts

## Purpose
Defines the admin-only `/users` Express router: search, list, read, create, replace, update, soft/hard delete, restore, and activate/deactivate. It declares the middleware pipeline (auth, permission, rate limit, upload, fresh-auth, cache headers) for each route and delegates the work to controllers.

## Key elements
- `router`: the exported Express `Router`. `router.use(getAuth, isAuthOrCredential)` applies to every route, so an `sk_...` API key may also reach it. Each route then states its own permission via `requirePermission`.
- `changesPowers(request)`: guard predicate for `POST /`. It returns true only if the caller holds `assign:Role` and the body sets a `role` or `active` is `false`/`'false'`. It must run after `upload.image()` so multipart bodies are populated.
- `switchesAccount(request)`: guard predicate for activate/deactivate. It returns true when the caller holds `assign:Role`.
- Routes:
  - `POST /search` (`read:User`, `noStore`, `getUsers`). It is declared before `/:id` so "search" is not treated as an id.
  - `GET /` (`read:User`, `privateNoCache`, `getUsers`).
  - `POST /` (`create:User`, `uploadLimiter`, `upload.image()`, fresh-auth `'critical'` when `changesPowers`, `createUser`).
  - `GET /:id` (`read:User`, `privateNoCache`, `getUserItem`).
  - `PUT /:id` (`update:User`, `uploadLimiter`, `upload.image()`, `replaceUser`).
  - `PATCH /:id` (`update:User`, `uploadLimiter`, `upload.image()`, `updateUser`).
  - `DELETE /:id` (`delete:User`, `deleteUsers`). It is a soft delete unless `?hardDelete=true`.
  - `POST /:id/activate` and `POST /:id/deactivate` (`ban:User`, fresh-auth `'critical'` when `switchesAccount`, `postActivate`/`postDeactivate`).
  - `POST /:id/restore` (`delete:User`, `restoreUsers`).
  - `DELETE /:id/hard` (`delete:User`, `routeFlag('hardDelete')`, `deleteUsers`).

## Relationships
- `src/kernel/middlewares/authorizations.ts`: supplies `getAuth`, `isAuthOrCredential`, `requirePermission` and `requireFreshAuthWhen`.
- `src/kernel/ability.ts`: `holds` checks whether the caller has `assign:Role` inside the two guard predicates.
- `src/infrastructure/http/middlewares/rate-limit.ts`: `uploadLimiter` on routes that accept uploads (POST, PUT, PATCH).
- `src/infrastructure/http/middlewares/upload.ts`: the `upload` export's image handling parses image/multipart bodies on create, replace and update.
- `src/infrastructure/http/middlewares/cache.ts`: `noStore` and `privateNoCache` set the cache headers.
- `src/infrastructure/http/middlewares/route-flag.ts`: `routeFlag('hardDelete')` on `DELETE /:id/hard` so it runs the same `deleteUsers` controller with the flag set by path.
- `src/modules/users/controllers/*`: `get-users`, `get-user`, `post-user`, `update-user` (`replaceUser`, `updateUser`), `delete-users`, `post-user-restore` and `post-user-activation` (`postActivate`, `postDeactivate`) are the handlers.
- `src/modules/users/module.ts` is a graph neighbor, and `src/modules/users/tests/unit/routes.test.ts` is the unit test for this router. This file does not show how either one interacts with it.

## Notes
- Permissions are set per route, not router-wide. Different roles hold different keys (for example `manager` reads and `support` reads and updates), so a single gate would lock one of them out.
- Responses are never cached in Redis. Admin-only answers must not sit in a shared cache (RFC 9111 §3.5). POST routes use `noStore`; GETs use `privateNoCache`.
- Fresh-auth is only demanded of callers holding `assign:Role`. Other callers are refused by the service with an audited 403 `ROLE_MANAGEMENT_REQUIRED`. `PUT`/`PATCH` have no fresh-auth guard here, because role changes on existing accounts go through a separate `assign-role` endpoint.
- Activate and deactivate answer 409 if the account is already in the requested state.
- Details are documented in `docs/modules/users.md#the-pipeline`.

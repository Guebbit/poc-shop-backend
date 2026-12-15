---
source: src/modules/notes/tests/unit/routes.test.ts
source_sha256: a627d6997026ef416be75405d9af595c56a1970a0675bf3ac9f1e8df09653c80
context_sha256: e016e02c1fa204d3bbfa63631f0bcbe63149d655ad0a564f8059ea0ebfc5843e
generated_at: 2026-12-14T13:06:56.763434+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/unit/routes.test.ts

## Purpose
Unit tests that pin the note router's route table. Everything below `router.use(getAuth, isAuth)` in `routes.ts` is signed-in purely by position, and a route typed in the wrong half looks fine either way. These tests therefore assert the exact endpoints, their order, and the guards on each one.

## Key elements
- **Module mocks**: `jest.mock` replaces the `cache`, `rate-limit` and `upload` middlewares with `cacheMock()`, `securityMock()` and `storageMock()` from `@tests/routes`. The factories are loaded lazily with `jest.requireActual`.
- **`note routes: what is mounted`**: checks that `routeSignatures(router)` equals the exact ordered list of 11 endpoints. They run from `GET /:id` through `POST /search`, the CRUD routes, publish/archive/unarchive and `DELETE /:id`, ending with `PUT /:id/cover`.
- **`note routes: the positional guard`**:
  - `GET /:id` has `getAuth` but no identity guard (`identityGuardIndex === -1`) and no `requirePermissionGuard`. The caller is resolved but not required.
  - The other 10 routes, run through `it.each`, must have `getAuth`, an identity guard (index >= 0) and `requirePermissionGuard`.
  - `GET /:id` must stay first, so the gate can't be moved above it.
  - `POST /search` must be declared before `PUT /:id`, so "search" is never read as an id.
- **`note routes: what runs before the write`**:
  - `POST /` must have `note-create` in its chain, ahead of the last handler (the controller). A refused request then costs no write.
  - `PUT /:id/cover` must have `upload.image` in its chain, ahead of the controller.

## Relationships
- Imports `router` from `src/modules/notes/routes.ts` and inspects it without making requests.
- Uses `chainOf`, `routeSignatures`, `guardsOn`, `identityGuardIndex` and the mock factories from `tests/support/routes.ts` (imported as `@tests/routes`).

## Notes
- The mocks must be registered before `router` is imported. That is why the `jest.mock` calls sit between the two import blocks.
- The controller is assumed to be the last handler in a chain, whatever its name. The ordering checks compare against `chain.length - 1`.

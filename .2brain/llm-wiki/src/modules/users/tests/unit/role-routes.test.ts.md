---
source: src/modules/users/tests/unit/role-routes.test.ts
source_sha256: 58f0259fe93bb4f65b3f07d54860701c6b996a3af20f3f7e6c9511252ddff4d6
context_sha256: ac192cce63575ad6c6590fd248f84d89f2ea76bbc57c1c7f5a0cd235fcf7038e
generated_at: 2026-12-14T14:48:33.413980+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/role-routes.test.ts

## Purpose
Unit test that pins the route table and auth guard chain of the role door router. Per the module doc, `assign:Role` is `credential: false`, so these endpoints must be reachable by a session only. The test checks that no credential-based auth guard is used and that a permission guard follows session auth.

## Key elements
- **`ALL`**: the expected endpoint signatures, in mount order: `POST /:id/assign-role` and `POST /:id/revoke-role`.
- **Test "mounts exactly the two doors"**: asserts `routeSignatures(router)` equals `ALL`, so adding, removing or reordering routes fails the test.
- **Parameterized test (`it.each(ALL)`)**: for each signature, gets `guardsOn(router, signature)` and asserts:
  - `isAuthOrCredential` is not in the chain.
  - `getAuth` is present and comes before `isAuth`.
  - `isAuth` comes before `requirePermissionGuard`.
- **`jest.mock` calls**: replace the `cache`, `route-flag` and `upload` middleware modules under `@infrastructure/http/middlewares/` with the mocks `cacheMock()`, `routeFlagMock()` and `storageMock()` from `@tests/routes`.

## Relationships
- **`src/modules/users/role-routes.ts`**: the module under test. Its `router` export is imported after the mocks are registered, and the test inspects its routes and guards.
- **`tests/support/routes.ts`** (imported as `@tests/routes`): provides the helpers `routeSignatures` and `guardsOn`, plus the mock factories `cacheMock`, `routeFlagMock` and `storageMock`.

## Notes
- The mocks load the helpers through `jest.requireActual`. This avoids referencing out-of-scope variables inside hoisted `jest.mock` factories.
- The `router` import comes after the `jest.mock` calls, so the router is built against the mocked middlewares.
- The guard-order assertions use `indexOf`. Only the relative order of `getAuth`, `isAuth` and `requirePermissionGuard` is checked, not that the chain is exactly these guards.
- `getAuth` is only checked with `>= 0`. If `isAuth` were missing (index -1), the `getAuth` < `isAuth` assertion would fail.

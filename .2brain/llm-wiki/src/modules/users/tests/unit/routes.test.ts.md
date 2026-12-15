---
source: src/modules/users/tests/unit/routes.test.ts
source_sha256: 22f7160599bf13e240009ed15267e42369045a6cd74634e69b96768612511533
context_sha256: 467c63ba44b6662bc7c0541fccc9387611cffd487d663c99aaac4b0688e369b0
generated_at: 2026-12-14T14:48:46.398711+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/routes.test.ts

## Purpose
Unit test that pins the shape and guard chain of the user-administration router (`@modules/users/routes`). It checks which endpoints are mounted, that every one carries an identity guard followed by a permission guard, and that caching and upload middleware are wired correctly. The checks are per endpoint, so a route added above the router's `use(getAuth, isAuthOrCredential)` still fails. Without a permission guard, any logged-in customer could read the whole user directory.

## Key elements
- `ALL`: the 11 documented endpoints in mount order: `POST /search`, `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `PATCH /:id`, `DELETE /:id`, `POST /:id/activate`, `POST /:id/deactivate`, `POST /:id/restore`, `DELETE /:id/hard`.
- **"what is mounted"**
  - The router's signatures must equal `ALL` exactly, in order.
  - `/search` must be declared before `/:id`.
- **"authorization"**
  - For each endpoint, the guards must contain `getAuth`, an identity guard and `requirePermissionGuard`, in that order.
  - No endpoint may lack `requirePermissionGuard`, so there are no public endpoints.
- **"caching and uploads"**
  - `GET /` and `GET /:id` must use `privateNoCache` and no `setCache*` entry (no shared Redis cache).
  - `POST /search` must use `noStore` and no `setCache*` entry.
  - `POST /`, `PUT /:id` and `PATCH /:id` must include `upload.image`, `validateUploadedImages` and `quarantineUploadedImages`.
  - `DELETE /:id/hard` must include `routeFlag(hardDelete)`, and `DELETE /:id` must not.

## Relationships
- `src/modules/users/routes.ts`: provides the `router` under test. It is imported after the middleware mocks are registered, so the mocked middleware is in place.
- `tests/support/routes.ts` (imported as `@tests/routes`): supplies the helpers `routeTable`, `routeSignatures`, `guardsOn`, `identityGuardIndex` and `chainOf`. It also supplies the mock factories `cacheMock`, `routeFlagMock` and `storageMock`. These replace the `cache`, `route-flag` and `upload` middleware modules under `@infrastructure/http/middlewares/`.

## Notes
- The mock factories are loaded through `jest.requireActual('@tests/routes')` inside each `jest.mock` callback.
- The identity guard here is `isAuthOrCredential`, which lets an API key use the directory. The test only requires that `identityGuardIndex` finds an identity guard.
- The module comment says `manager` and `support` hold different `User` rules, so each mount needs its own key. This file only asserts that a permission guard is present, not which rule it names.
- Adding an endpoint means updating `ALL`. The order and exact-match assertions fail otherwise.

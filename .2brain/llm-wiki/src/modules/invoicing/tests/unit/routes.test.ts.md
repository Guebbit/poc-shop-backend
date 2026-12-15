---
source: src/modules/invoicing/tests/unit/routes.test.ts
source_sha256: f0c210a1f2d9b87ab8cd219a6f9ffd4e81821fa85eac70e9779b9bdd26a490db
context_sha256: 7bce5ab8317f657bd44d7386d443df724c952c730e50b7087d5e99c1d0c0e7b4
generated_at: 2026-12-14T12:51:24.153720+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/unit/routes.test.ts

## Purpose
Unit tests for the invoicing route table. They check which routes the invoicing router mounts, which guards protect them, and which rate-limit namespace each route uses. The router is mounted at `/orders` and shares that path with the `orders` module's own router (see `src/modules/site/module.ts` and `src/modules/orders/tests/unit/routes.test.ts`).

## Key elements
- **`jest.mock` of `@infrastructure/http/middlewares/rate-limit`**: replaces the rate-limit middleware with `securityMock()` from `@tests/routes`. It loads the helper through `jest.requireActual`, so the mock factory can use it.
- **`invoicing routes — what is mounted`**: asserts that `routeSignatures(router)` equals exactly `GET /:id/invoice`, `GET /:id/credit-notes` and `GET /:id/credit-notes/:creditNoteId`, in that order.
- **`invoicing routes — authorization`**: runs two checks on all three routes with `it.each`:
  - `guardsOn` must contain `isAuth`.
  - `guardsOn` must not contain `requirePermissionGuard`. Any logged-in caller can read these routes, and the controller does the scoping.
- **`invoicing routes — rate limiting`**: uses `chainOf` to check the middleware chains.
  - The invoice route and the single credit-note route both include the `invoicing-render` namespace.
  - The credit-note list does not include it, because it renders nothing.

## Relationships
- **`src/modules/invoicing/routes.ts`**: provides the `router` under test. It is imported after the rate-limit mock is registered.
- **`tests/support/routes.ts`**: imported through the `@tests/routes` alias. It provides `routeSignatures`, `guardsOn`, `chainOf` and `securityMock`, which the tests use to inspect the router.

## Notes
- The `jest.mock` call has to run before the `router` import. The test relies on the mock being in place when the routes module loads.
- The tests only check the route table and its middleware. They don't exercise controller behavior, including the per-caller scoping that the authorization tests mention.

---
source: tests/cross-cutting/write-routes-are-guarded.test.ts
source_sha256: 132e24b57eb2267cb2881a6d9cf0ef9e9cae2e4f8900e8053b2687ffd472d808
context_sha256: 499a40ed4650c40133c62d53531b5096fe661c6f1861e98dfcd1f6f32cdb292f
generated_at: 2026-12-14T15:32:20.642177+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/write-routes-are-guarded.test.ts

## Purpose
An app-wide Jest guard asserting that every write route (POST/PUT/PATCH/DELETE) in every routed module is authenticated by default and sits behind a `requirePermission` key, unless it is explicitly listed in `WRITE_EXCEPTIONS` with a reason. It lives here, not in per-module `routes.test.ts` files, because per-module statements enforce nothing for a module that has no such test. Stated once across all routed modules, a new module inherits the rule automatically.

## Key elements
- **`WRITE_METHODS`**: set of the four state-changing HTTP methods the guard applies to.
- **`WriteException`** (interface): `requiresAuth` says whether the route still needs a session despite the exemption. `reason` is a plain-words justification.
- **`WRITE_EXCEPTIONS`**: a record keyed `` `${module} ${METHOD} ${path}` `` (e.g. `'cart POST /items'`). It is the single place every deliberately keyless write is listed. The listed modules include `tasks`, `products`, `orders`, `returns`, `account`, `addresses`, `wishlist`, `cart`, `notifications` and `stock-alerts`.
- **`jest.mock(...)` calls**: replace the `cache`, `route-flag`, `upload` and `rate-limit` middlewares with `cacheMock`, `routeFlagMock`, `storageMock` and `securityMock` from `@tests/routes`, so routers can be loaded without real infrastructure.
- Imports `effectiveRouteTable`, `guardsOn` and `identityGuardIndex` (route-table and guard inspection helpers), `ROUTED_MODULES` and `MODULES_ROOT`. The part of the file that uses them is not visible in the excerpt available.

## Relationships
- `tests/support/routes.ts`: provides the middleware mocks and the route-table and guard helpers (`effectiveRouteTable`, `guardsOn`, `identityGuardIndex`).
- `tests/support/routed-modules.ts`: supplies `ROUTED_MODULES`, the set of modules the guard covers.
- `tests/support/paths.ts`: supplies `MODULES_ROOT`, the modules directory location. It is used alongside `fs` (`existsSync`, `readdirSync`) and `path` imports.
- `docs/understand/defences/authorization.md`: the authorization documentation this app-wide rule belongs to.

## Notes
- The exceptions fall into two kinds:
  - `requiresAuth: false`: reserved for routes that have no session to require. Either none exists yet (login, signup), or a token in the request is itself the credential (emailed reset/verify/confirm links, refresh and logout cookies, the 2FA challenge token).
  - `requiresAuth: true`: authenticated but keyless, because the write is scoped to the caller's own resource (cart, wishlist, address book, profile, sessions, notifications).
- Some entries are reads sent as POST, such as `products POST /search`, `orders POST /search` and `account POST /export`. The stated reasons are cache-key visibility and `requireFreshAuth` needing a body-free request.
- Adding a new keyless write route means adding an entry with a reason here. Otherwise the guard presumably fails it, though the assertion logic is not shown in the available excerpt.

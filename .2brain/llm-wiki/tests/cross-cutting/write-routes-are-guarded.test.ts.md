---
source: tests/cross-cutting/write-routes-are-guarded.test.ts
source_sha256: 132e24b57eb2267cb2881a6d9cf0ef9e9cae2e4f8900e8053b2687ffd472d808
context_sha256: d492e14e8a1fcc689ce560059ee540504f10c2a25772f734500c86c2d2aefbbd
generated_at: 2026-12-19T12:34:15.700706+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/write-routes-are-guarded.test.ts

## Purpose
An app-wide Jest guard asserting that every write route (POST/PUT/PATCH/DELETE) in every routed module is authenticated by default and sits behind a `requirePermission` key, unless it is listed in `WRITE_EXCEPTIONS` with a stated reason. It is written once here, rather than per module, so a module with no `routes.test.ts` is still covered and a new module inherits the rule automatically.

## Key elements
- **`WRITE_METHODS`**: set of the state-changing HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`) the guard applies to.
- **`WriteException`**: interface with `requiresAuth` (does the route still need a session?) and `reason` (plain-words justification).
- **`WRITE_EXCEPTIONS`**: record keyed `` `${module} ${METHOD} ${path}` `` listing every write route exempt from the default key gate. Entries fall into two groups:
  - `requiresAuth: true`: authenticated but keyless, because the write acts on the caller's own resource. Examples are cart, wishlist, addresses, notifications, stock-alerts, profile, sessions, 2FA, `orders POST /:id/cancel` and `returns POST /`.
  - `requiresAuth: false`: no session needed, either because none exists yet (login, signup) or because a token in the request is the credential (emailed reset, verify, confirm, restore links, refresh and logout cookies). Also here: the visitor contact form (`tasks POST /`) and `products POST /search`.
- **Module mocks**: `jest.mock` calls replace the cache, route-flag, upload and rate-limit middlewares with `cacheMock`, `routeFlagMock`, `storageMock` and `securityMock` from `@tests/routes`.
- The test body is not visible in the provided excerpt. It uses `effectiveRouteTable`, `guardsOn`, `identityGuardIndex`, `ROUTED_MODULES`, `MODULES_ROOT`, `existsSync`/`readdirSync`, `path`, and the express `Router` type.

## Relationships
- **`tests/support/routes.ts`**: provides `effectiveRouteTable`, `guardsOn` and `identityGuardIndex` for inspecting routers. It also provides the four mock factories (`cacheMock`, `routeFlagMock`, `storageMock`, `securityMock`) used in the middleware mocks.
- **`tests/support/routed-modules.ts`**: supplies `ROUTED_MODULES`, the list of modules the guard covers.
- **`tests/support/paths.ts`**: supplies `MODULES_ROOT`, the modules directory on disk.

## Notes
- Adding a write route that needs no key means adding an entry to `WRITE_EXCEPTIONS` with a reason. Otherwise the guard flags it.
- Several entries are reads sent as POST (`products POST /search`, `orders POST /search`, `account POST /export`), with the reasons given in the entry (cache key, `requireFreshAuth`).
- `requiresAuth: false` is meant to be rare: only for routes with no session to have, or where a request token is itself the credential.

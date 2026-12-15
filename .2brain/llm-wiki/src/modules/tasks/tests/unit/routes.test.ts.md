---
source: src/modules/tasks/tests/unit/routes.test.ts
source_sha256: c273ebe80d7ac24cab34206b838b42a68ed778c2b7840bd9251e7a84e6836ba5
context_sha256: 3a14df6a60fda980ba24543f2b1ba33cbef30ffd343866aeddf4033e14216660
generated_at: 2026-12-14T14:31:25.272918+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/routes.test.ts

## Purpose
Unit tests for the tasks module's route table. They check which endpoints `router` mounts, in what order, and which middleware each route carries. The assertions are positional because `routes.ts` mounts one public route (the visitor contact form, `POST /`) and then applies `router.use(getAuth, isAuthOrCredential)` plus a per-route `requirePermission('tasks.*')`. Everything below that mount is protected only by its position, so a wrong ordering would pass silently without these tests.

## Key elements
- **`what is mounted`**: asserts `routeSignatures(router)` equals the exact 12-route list in order: `POST /`, `POST /search`, `GET /`, `GET /summary`, `GET /:id`, then the `POST /:id/*` actions (`resolve`, `mark-spam`, `reopen`, `assign`, `unassign`, `notes`), then `DELETE /:id`.
- **`the positional guard`**:
  - `POST /` has no identity guard and no `requirePermissionGuard`.
  - `POST /` includes `getAuth` before `postTask`. `getAuth` resolves the session but is not an identity guard, so anonymous posts still go through.
  - A `it.each` over the 11 other routes requires `getAuth`, an identity guard (`identityGuardIndex >= 0`) and `requirePermissionGuard`.
  - `POST /` must be first in the table.
  - A sweep requires every route except `POST /` to carry `requirePermissionGuard`, so a future route added above the gate fails.
- **`caching`**: `GET /` has `privateNoCache` and no `setCache*` entry, so it is never Redis-cached (RFC 9111 §3.5). `POST /search` has `noStore` and no `setCache*`.
- **`submission rate limiting`**: the `POST /` chain's `submission*` entries must be exactly `['submissions', 'submission-identity', 'submission-block']`, with `submissions` before `postTask`. No other route may carry a `submission*` limiter.
- **`human-challenge gate (rung 3)`**: `humanChallengeGate` must be on `POST /`, after `submission-block`, and on no other route.

## Relationships
- **`src/modules/tasks/routes.ts`**: provides the `router` under test.
- **`tests/support/routes.ts`** (imported as `@tests/routes`): supplies the helpers `routeSignatures`, `guardsOn`, `identityGuardIndex` and `chainOf`. It also supplies `cacheMock()` and `securityMock()`, which replace `@infrastructure/http/middlewares/cache` and `@infrastructure/http/middlewares/rate-limit`. The file's header points to `effectiveRouteTable` in this support module as the basis for the positional approach.

## Notes
- The `jest.mock` calls come before the `router` import, and their factories load the support module via `jest.requireActual`. This is needed because `jest.mock` is hoisted above the imports.
- Middleware is identified by name strings in the chain, such as `'getAuth'`, `'requirePermissionGuard'` and `'submission-block'`. The mocks presumably produce these names, but that is not visible in this file.
- The order-only test and the guard test work as a pair. Moving the `router.use` gate to the top would still pass the order check but would fail the guard assertion on `POST /`.

---
source: src/modules/orders/tests/integration/rate-limit-429.test.ts
source_sha256: de5ef4b90e8c57687ed216480e2ede0ba9108545923f19753acfe264088e3149
context_sha256: 442e6adaebb01396964593ea9e1fb8f3069abf8652a7aceb4996dff550ab1045
generated_at: 2026-12-14T13:32:33.996153+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/rate-limit-429.test.ts

## Purpose
Integration test that checks the orders module's two rate-limit budgets, CSV export (`GET /orders/export`) and staff note (`POST /orders/{id}/timeline/notes`). Once an account has spent its budget, the limiter must return a real HTTP 429, and the budget is tracked per account. The test mounts each limiter on a trivial Express handler. It tests the limiter itself, not the real routes. The file's own comment says the real routes' mount is covered by a separate `routes.test.ts` under `tests/unit/`.

## Key elements
- `asAccountOfHeader`: middleware that stands in for `getAuth`. It sets `request.authContext` to a stubbed `AuthContext` whose `id` is the `x-account` header, or `'anonymous'` if the header is missing. Only `.id` is needed, because that is all `accountIdOf` reads.
- `describe.each` over two budgets:
  - `export`: env var `NODE_ORDER_EXPORT_RATE_LIMIT_MAX`, limiter `ordersExportLimiter`.
  - `note`: env var `NODE_ORDER_NOTE_RATE_LIMIT_MAX`, limiter `ordersNoteLimiter`.
- Test case "answers 429 once the account has spent it, and leaves another account its own":
  - It reloads `@modules/orders/rate-limits` with the budget env var set to `'2'`.
  - It builds an Express app that uses `asAccountOfHeader` and a `POST /route` handler guarded by the reloaded limiter. The handler returns 200 `{ success: true }`.
  - It sends 4 requests as account `one` and expects `[200, 200, 429, 429]`.
  - It then sends a request as account `two` and expects 200.
  - Requests are made with `supertest`.

## Relationships
- `tests/support/rate-limit-harness.ts`: provides `withReloadedRateLimits` (imported as `@tests/rate-limit-harness`). It takes a module importer, env overrides and a limiter selector. The test uses it to get a limiter built with the overridden max.
- `tests/support/stub.ts`: provides `asStub` (imported as `@tests/stub`), used to build the partial `AuthContext`.
- `src/types/auth-context.ts` and `src/types/index.ts`: supply the `AuthContext` type, imported from `@types` (type-only).
- `@modules/orders/rate-limits`: the module under test, which exports `ordersExportLimiter` and `ordersNoteLimiter`. It is not in the neighbor list.

## Notes
- The limit is overridden to 2 through env vars on a reloaded module. The limiter is not built from the module's default configuration.
- The route path is a generic `/route` and the method is always POST, for both budgets, including export. The real export route is `GET`.
- The limiter has to read `request.authContext.id` for the per-account assertion to pass.

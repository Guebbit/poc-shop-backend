---
source: tests/integration/availability-route-order.test.ts
source_sha256: f66b90cfae1d44f87809ff13b241e726a4d9bebf4f332bd88cd647cadc33c400
context_sha256: de9a1d51da4b5ce8d6809f334eb4430510f66f57d1a50077821f1bc2cb9dbfbf
generated_at: 2026-12-14T15:33:51.127966+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/availability-route-order.test.ts

## Purpose
Regression test guarding the mount order of two modules that both register routers at `/products`. `GET /products/availability` must be handled by inventory's router. If the registry ever lists products first, products' `/:id` route would treat `availability` as an id and return 404, silently breaking stock signals for the storefront. The test runs against the whole app so the order tested is the order actually mounted.

## Key elements
- `setupTestDb()` — called at module level to set up the test database.
- Test 1, "is answered by inventory…": creates a product with `createProduct({ onHand: 2 })`, calls `GET /products/availability?id=<product id>`, and expects status 200 and `response.body.items` of length 1. Only inventory's router returns that shape.
- Test 2, "is declared by a module the registry lists ahead of products": maps `enabledModules` to names and asserts `inventory` is present and its index is lower than `products`.

## Relationships
- `src/modules.ts` — supplies `enabledModules`, whose order (inventory before products) is asserted directly in test 2 and determines routing behavior in test 1.
- `src/modules/products/tests/factories.ts` — provides `createProduct`, used to seed a product with stock.
- `tests/support/http.ts` — provides `api()`, the HTTP client used to issue the request against the app (imported as `@tests/http`).
- `tests/support/setup-test-db.ts` — provides `setupTestDb` (imported as `@tests/setup-test-db`).
- `tests/support/api.ts` — a graph neighbor, but not imported directly by this file.

## Notes
- The two tests cover the same risk at different levels: one checks observable behavior end to end, the other checks the registry order that causes it.
- Test 2 uses `toBeGreaterThanOrEqual(0)` on the inventory index so a missing module fails explicitly rather than passing via `-1 < index`.

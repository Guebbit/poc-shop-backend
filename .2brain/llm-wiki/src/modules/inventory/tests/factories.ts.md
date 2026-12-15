---
source: src/modules/inventory/tests/factories.ts
source_sha256: d2f65825268b9c10ece2e4e047d691dc8cd53de138e374f26f820eb254f3d5fc
context_sha256: fbaf761d13187108afade6f2dea059b1281baeace3396f6762ec43cd9b3fac21
generated_at: 2026-12-14T12:42:03.607184+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/factories.ts

## Purpose
The test-side entry point into the `inventory` module's storage, for tests in sibling modules. Those modules' import boundaries forbid reaching `../repository` or `../model` directly. This file lets them read stock rows and force stock state without breaking that boundary.

## Key elements
- `removeLevel` (re-export from `../services/levels`): erases a product's level row, for testing a product that has none. It isn't on `inventoryService`. In production only the module's own `product.deleted` listener runs it.
- `stockLevelRepository`, `reservationRepository` (re-exports from `../repository`): give direct access to the stock rows and holds, so tests can assert on what the ledger holds.
- `forceStockLevel(productId, onHand, reserved)`: calls `stockLevelModel.updateOne` to overwrite a level row's `onHand` and `reserved`. It also sets `available` to `onHand - reserved`. It skips all stock rules, so a test can move stock "behind a cart's back".

## Relationships
- Imports `stockLevelModel` from `src/modules/inventory/model.ts`.
- Re-exports from `src/modules/inventory/repository.ts` and `src/modules/inventory/services/levels.ts`.
- Used by integration and contract tests in other modules:
  - cart: `api.contract.test.ts`, `backorder.test.ts`, `checkout-interleavings.test.ts`, `checkout-stock-moved.test.ts`, `product-removal-protects-orders.test.ts` and `stock.test.ts`.
  - delivery: `lost-parcel.test.ts`.
  - orders: `hold-doors.test.ts`.
  - payments: `reconcile.test.ts`.
- Inventory's own integration tests also use it: `availability-cache.test.ts`, `live-availability.test.ts` and `top-up.test.ts`.

## Notes
- `forceStockLevel` is test-only. Every real stock write goes through a conditional movement, and this helper skips that check.
- The `available` field is stored, not computed. `forceStockLevel` keeps it consistent by setting `onHand - reserved` itself.
- The module header points to `docs/reference/tests.md#the-suites`.

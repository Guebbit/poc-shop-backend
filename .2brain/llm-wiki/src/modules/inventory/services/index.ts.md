---
source: src/modules/inventory/services/index.ts
source_sha256: dacc24b66de3a26b370dc39edbd18c0dff6984a314632953b4ea5acb15c9dba1
context_sha256: 0bdfc976e54ef899cdf6778384d7948e587b0eed5610cf9445bca346ba3852d6
generated_at: 2026-12-14T12:40:44.802800+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/services/index.ts

## Purpose
Barrel file for the inventory module's service layer. It imports the per-flow functions from sibling files and exposes them as a single `inventoryService` object, along with the module's public types. The header comment states the module's rule: stock counters only change together with a ledger row, both inside `applyTransition`, which every function goes through.

## Key elements
- `inventoryService`: the single service handle, a plain object of functions grouped by source file:
  - **Reserve and top-up** (`./reserve`, `./top-up`): `reserveForOrder`, `reserveMoreForOrder`.
  - **Hold lifecycle** (`./holds`): `commitForOrder`, `retakeReleasedForOrder`, `shipForOrder`, `shipLinesForOrder`, `releaseLinesForOrder`, `releaseTopUpForOrder`, `releaseForOrder`, `releaseCommittedForOrder`, `forgetAvailabilityForOrder`, `extendHoldForOrder`, `isStockBoundToOrder`, `isHoldReleased`.
  - **Returns** (`./returns`): `restockReturnedLines`.
  - **Sweep** (`./sweep`): `runReservationSweep`.
  - **Reads** (`./levels`, `./availability`): `availableFor`, `availabilityOfProducts`, `liveAvailabilityOf`, `getLevel`, `listLevels`, `listPreorders`, `lowStockCount`, `listMovements`.
  - **Admin** (`./admin`): `receive`, `adjust`, `setBackorderLimit`.
  - **Availability cache** (`./availability`): `forgetAvailability`.
- Re-exported types: `RetakeOutcome` (from `./holds`), `LiveAvailability` (from `./availability`), and `StockLine`, `TopUp`, `StockShortfall`, `ReserveOutcome`, `StockPosition`, `LevelFilters`, `MovementFilters` (from `./types`).

## Relationships
The neighbors listed are consumers of this file's exports. The file only re-exports and contains no logic of its own.
- **Cart services** (`checkout.ts`, `items.ts`, `shelf.ts`, `view.ts`) are in the module's dependency neighborhood and use the inventory service handle.
- **Cart integration tests** (`backorder`, `checkout-expected-total`, `merge`, `preorder`, `stock-flag`, `stock`) exercise stock behavior through it.
- **Delivery tests** (`factories.ts` and the `backorder`, `lost-parcel`, `override-sync`, `preorder-board` integration tests) depend on it too.

## Notes
- The convention is one file per flow. Add new operations in the matching flow file, then register them here.
- Transactions are used only where a partial write would be wrong. These are a hold's claim and commit (`holds.ts`), a delivery with its preorder allocation (`admin.ts`), and a hold's release with its announcement (`sweep.ts`). Other operations are conditional single-document writes.
- The header points to `docs/modules/inventory.md` and `docs/understand/layers.md` for more detail.

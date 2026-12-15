---
source: src/modules/inventory/services/types.ts
source_sha256: 1539d944e20878e1de503839399a61d084ed58703cd5b3170f678e84e828d99a
context_sha256: 338ba173b21e952b384726a94df0a09a151c5f976771e65f81d735d992d981af
generated_at: 2026-12-14T12:41:31.801466+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/services/types.ts

## Purpose
Type-only module defining the input and output shapes of the inventory stock operations (reserve, top-up, levels, ledger reads). It holds no runtime logic. It gives the service files and their callers one shared vocabulary for stock lines, shortfalls, hold outcomes and read filters.

## Key elements
- `StockLine`: a line being held or given back. It has `productId` (string; the repository converts), `quantity`, and an optional `kind` (`HoldKind`, defaulting to `stock`; the alternative is `backorder`). The same product can appear under both kinds in one hold, so callers giving back or shipping a line must name which. The optional `spill` flag is read only by a reserve. It takes the shelf units that exist and claims the rest against the backorder cap. The catalogue decides whether it is set, never this module.
- `StockShortfall`: a line a hold could not cover (`productId`, `title`, `requested`, `quantityAvailable`). For preorder lines, `quantityAvailable` is the remaining allowance, including room under the cap for products open to backorder. It is the shopper-facing number from `GET /products/{id}/availability`, not the raw shelf count.
- `ReserveOutcome`: a discriminated union on `held`.
  - `held: true` carries `expiresAt` and `owed`, a per-product list of units owed rather than on the shelf (empty when none).
  - `held: false` carries `shortfalls: StockShortfall[]`.
- `TopUp`: the result for one product when a hold is topped up after a lost parcel. `shelf` is the units reserved from the free shelf. `owed` is the units claimed as backorder because the shelf could not cover them.
- `StockPosition`: `available` is everything a line may ask for. `shelf` is only the units on the shelf.
- `LevelFilters`: extends `PaginationInput` with `lowOnly?` for stock-board reads.
- `MovementFilters`: optional `productId` and `reason` (`StockMovementReason`) for ledger reads.

## Relationships
- Imports `StockMovementReason` from `src/types/index.ts` (the `@types` alias).
- Imports `HoldKind` from `src/modules/inventory/domain/index.ts`, for the optional `kind` field on `StockLine`.
- Imports `PaginationInput` from `src/infrastructure/persistence/search.ts`, which `LevelFilters` extends.
- The sibling service files (`reserve.ts`, `allocate.ts`, `holds.ts`, `top-up.ts`, `levels.ts`) and `src/modules/inventory/services/index.ts` are the likely consumers of these types. The order services `src/modules/orders/services/place.ts` and `src/modules/orders/services/fulfillment.ts` and `src/modules/inventory/domain/transitions.ts` also sit in its graph neighborhood. The file content shows only the declarations, so check those files for exact usage.

## Notes
- `ReserveOutcome.expiresAt` is documented as the same value the reservation was written with. Callers should use it and not recompute a deadline from `holdMinutes`.
- A refusal's `shortfalls` are described as read back at the moment of refusal, not from a stale pre-flight check.
- `StockPosition.shelf` is how a caller tells a line the shelf covers fully from one that spills into the cap.
- The `kind` default (`stock`) is documented in comments only. This file does not enforce it.

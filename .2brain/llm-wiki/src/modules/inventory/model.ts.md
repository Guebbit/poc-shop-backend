---
source: src/modules/inventory/model.ts
source_sha256: 8d80b44a989e5f68b78794678865f5aceca8f6207f9d704e4d5885f9e46c458d
context_sha256: 8f63c4c00db9fd9e63a9633aed432ee1c9937502eeeb4b458d0dc8064bf9881b
generated_at: 2026-12-14T12:39:04.347616+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/model.ts

## Purpose
Defines the three Mongoose collections the inventory module owns: the stock level (the only place `onHand`/`reserved` live, since the product record holds no stock), the stock-movement ledger, and the reservation (hold). It holds the schemas, document types, indexes, serialization transforms and model instances. Queries live in `./repository` and rules in `./services`.

## Key elements
- **`MOVEMENT_REASONS`**: array of the contract's `StockMovementReason` values, used as the schema's `enum:` so the two can't drift.
- **`StockMovementDocument` / `StockMovementModel` / `stockMovementSchema` / `stockMovementModel`**: the ledger, collection `StockMovement`.
  - Types derive from the contract's `StockMovement`. Only `productId` (an `ObjectId`) and the timestamps (`Date`s) are restated.
  - Stores one delta column per counter (`onHandDelta`, `reservedDelta`, `backorderedDelta`, each defaulting to 0). Summing a column over a product's rows reproduces that counter.
  - Also has `reason`, an optional `reference` (the order) and an optional operator `note`.
  - Indexes: `stockmovements_productId_createdAt` and `stockmovements_createdAt`.
- **`applyStockMovementTransform`**: serialization transform (`_id` → `id`, drops `__v`) that the repository factory's lean reads need.
- **`StockLevelDocument` / `StockLevelModel` / `stockLevelSchema` / `stockLevelModel`**: one row per product, collection `StockLevel`.
  - Counters: `onHand`, `reserved`, `available` (stored `onHand - reserved`), `backordered`, `backorderLimit` (`0` closes backordering, `null` means no cap) and `version`.
  - `productId` is unique.
  - Indexes: `stocklevels_available__id`, `stocklevels_backorderLimit` and `stocklevels_backordered`.
- **`applyStockLevelTransform`**: serialization transform for stock levels.
- **`ReservationItem`**: a claimed line with `productId`, `quantity` and an optional `kind` (`HoldKind`, read as `stock` when absent).
- **`ReservationStatus`** (`held | committed | shipped | released`): the states a hold can be in.
- **`OPEN_RESERVATION_STATUSES`**: `held` and `committed`, the states where a hold still sets units aside.
- **`ReservationDocument` / `ReservationModel` / `reservationSchema`**: the hold. It has `orderId` (unique), embedded `items`, `status`, `expiresAt` and an optional `committedAt`. Part of the schema falls outside the visible content.

## Relationships
- **`./repository`**: holds the queries over these models. Its `applyDelta` `$inc` writes and `conditionFor` guards are what enforce the counter floors. `stockBoard` relies on the stored `available` column.
- **`./services` (`allocate`, `reserve`, `holds`)**: hold the rules. The comments mention `reserve`/`adjust` guards, and the `released → held` transition in `src/modules/inventory/services/holds.ts`.
- **`./domain` (`index`, `transitions`)**: supplies the `HoldKind` type. The comments say `applyTransition` is the writer of the counters.
- **`@infrastructure/persistence/serialize`**: `applySerialization` builds the transforms.
- **`@types`**: supplies `StockMovementReason` and `StockMovement`.
- **`src/modules/inventory/index.ts`, the tests and factories, `scenarios/flows/backdate.ts`, `src/infrastructure/persistence/serialize.ts`**: graph neighbors. The visible content doesn't show how they use this file.

## Notes
- None of the three stock counters (`onHand`, `reserved`, `available`) has `min: 0`. Their writes go through `$inc`, which Mongoose doesn't validate. The real floor is a `$gte` guard in the update filter. `backorderLimit` does have `min: 0`.
- Index names are given explicitly. Mongo fails at startup if the same key is requested under a different name.
- The unique `orderId` on the reservation is what makes reserving happen exactly once: a retried checkout's insert fails and no counter moves.
- The unique `productId` on the stock level makes the `openLevel` upsert (from the `PRODUCT_CREATED` listener) safe to retry.
- Reservations are deliberately not backed by a contract type, because they are never serialized to a client.
- Each hold copies the items it claimed. This avoids a dependency cycle with `orders` and returns exactly what was taken.
- `reservationItemSchema`'s `kind` enum is `['stock', 'backorder']`, while the doc comments on `ReservationItem.kind` and `StockLevelDocument.backordered` say `preorder`.

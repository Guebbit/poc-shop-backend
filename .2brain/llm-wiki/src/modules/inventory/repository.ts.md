---
source: src/modules/inventory/repository.ts
source_sha256: ca0f0376265c4412e1d7421cf196a212e0aa7b3ff8374f4b8acbcd3b148c8df6
context_sha256: b398070a2fbe3c8a81453a2a67aa1c12da4e9ca77121ae5399d8fce6497b4d5a
generated_at: 2026-12-14T12:39:55.153622+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/repository.ts

## Purpose
Persistence layer for the three collections the inventory module owns: stock levels, stock movements (a ledger), and reservations. It wraps the Mongoose models with repositories, applies every stock write as a conditional update, and keeps `available` in step with the counters. Business rules live in `./services`. Exported types are written out explicitly because inferred Mongoose generics are too large for TypeScript to serialize at an export boundary (TS7056).

## Key elements
- `conditionFor(reason, quantity, kind)` (private): maps each `StockMovementReason` to the Mongo filter that must match for the transition to apply.
  - `reserve` needs `available >= quantity`.
  - `ship` needs `onHand` and `reserved` both `>= quantity`.
  - `release` and `expire` check `reserved`, or `backordered` when the hold kind is `backorder`.
  - `backorder` is allowed when `backorderLimit` is stored as `null` (no cap), or when `backordered + quantity <= backorderLimit`. A missing limit counts as 0, which is closed.
  - `owed`, `receive` and `restock` have no condition. `owed` ignores the cap because it is not a new sale.
  - `allocate` needs both `backordered` and `available`.
  - `adjust` requires that `onHand + quantity` does not drop below `reserved`.
- `StockLevelRow`: a stock board row with counters only and no product fields.
- `PreorderLevelRow`: a preorder board row with `backorderLimit`, `backordered`, `ordered` (lifetime claimed), `held` (unpaid) and `paid` (committed).
- `storedCap`: restores the stored meaning of a lean read's cap. `undefined` becomes 0 (closed) and `null` stays "no cap".
- `toReservationItems`: converts hold lines to storage shape, with real `ObjectId`s and `kind` defaulting to `'stock'`.
- `orderedByProduct`: aggregates the ledger's `backorder` rows per product, summing `$backorderedDelta`, to give lifetime units claimed.
- `outstandingByProduct`: aggregates open reservations' `backorder` items, split into `held` and `paid` per product.
- `stockLevelRepository`: built on `createRepository` with `applyStockLevelTransform`, and extended with:
  - `insertIfAbsent`: an upsert with `$setOnInsert` zeros that returns whether this call created the row.
  - `findManyByProductIds`, `findByProductId` and `deleteByProductId`.
  - `applyDelta(productId, reason, quantity, delta, session?, kind?)`: the conditional counter move, returning a boolean.
  - `setBackorderLimit`.
  - `preorderBoard` and `stockBoard`: paged boards with `items` and `totalItems`. `stockBoard` takes an optional `maxAvailable`.
  - `lowAvailabilityProductIds(threshold)`.
  - `sumReserved()`.
- The file also imports the stock movement and reservation models and transforms, plus `AppendOnlyLedger`, `isDuplicateKey` and `withAdded`. The rest of the file, including the movement and reservation repositories, is not shown here.

## Relationships
- `./model` supplies the Mongoose models, transforms, document types and `OPEN_RESERVATION_STATUSES`.
- `./domain` (`hold-lines`, `transitions`, `index`) supplies `CounterDelta`, `HoldKind` and `withAdded`. `conditionFor` is meant to stay aligned by hand with `counterDeltaFor`'s reason-to-deltas table in the domain code.
- `@infrastructure/persistence/create-repository` supplies `createRepository`, `toObjectId` and the `Repository`, `Lean`, `Wire` and `AppendOnlyLedger` types.
- `@infrastructure/persistence/conditional-status` supplies `updateStatusIfIn`, imported as `conditionalStatus`.
- `@infrastructure/persistence/mongo-errors` supplies `isDuplicateKey`.
- The cart and delivery integration and unit tests listed as neighbors exercise this repository's behavior. This page does not show how they use it.
- `metrics.ts`, `module.ts` and `presenter.ts` are graph neighbors. The visible part of the file shows no direct interaction with them.

## Notes
- `QueryFilter` is imported only in this file, on purpose. Services can ask the repository to move counters but cannot pass a raw Mongo condition.
- The link between `conditionFor` and `counterDeltaFor` is a manual invariant. `src/modules/inventory/tests/unit/transitions.test.ts` covers `counterDeltaFor` only, not `conditionFor`.
- `backorder` distinguishes a stored `null` limit (no cap) from a missing field (closed). It uses `$type: 'null'` and `$ifNull` for this, because `{ backorderLimit: null }` would also match an absent field.
- Newly inserted levels start with `backorderLimit: 0`, so preorders are closed by default.
- `insertIfAbsent` relies on the unique `productId` index, so concurrent calls are safe. The boolean result lets a redelivered `PRODUCT_CREATED` book opening stock only once.
- `orderedByProduct` counts every claim, including ones given back. That makes it "ever ordered", unlike `backordered`, which is "still owed".

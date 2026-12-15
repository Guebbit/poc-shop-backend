---
source: src/modules/stock-alerts/model.ts
source_sha256: 7ff94165b155f1aca9e6a0f17b67a3c60da5e0d3074bfe8a14677e1b5dcdd261
context_sha256: 4113af0ea5d525858c5239a6bd32e22844190792a02a43cf628a2291e39575dd
generated_at: 2026-12-14T14:19:35.659764+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/model.ts

## Purpose
Defines the Mongoose model for a back-in-stock request: one row per user and product, used once. It stores only who asked (`userId`), about what (`productId`), and when (timestamps), representing the buyer's consent for a single notification mail.

## Key elements
- `StockAlertDocument`: interface extending Mongoose `Document` with `userId` and `productId` (both `ObjectId`) and optional `createdAt`/`updatedAt`.
- `StockAlertModel`: type alias for `Model<StockAlertDocument>`. The comment says queries live in `./repository` and rules in `./service`.
- `stockAlertSchema`: the schema. `userId` references `User` and `productId` references `Product`, both required. `timestamps: true` is enabled.
- Indexes:
  - Unique compound index on `{ userId, productId }`, so an upsert on this pair cannot create a second request.
  - Index on `{ productId }`, so everyone waiting on one product can be found.
- `applyStockAlertTransform`: result of `applySerialization(stockAlertSchema)`. Per its comment, it maps `_id` to `id` and dates to ISO strings.
- `stockAlertModel`: the registered Mongoose model, named `'StockAlert'`.

## Relationships
- `src/infrastructure/persistence/serialize.ts`: provides `applySerialization`, which this file uses to build the serialization transform.
- `src/modules/stock-alerts/repository.ts`: the file's comments place queries there, against this model.
- `src/modules/stock-alerts/index.ts`, `src/modules/stock-alerts/presenter.ts`: sibling module files in the dependency graph. This file's content does not show how they use it.
- `src/modules/stock-alerts/tests/integration/stock-alerts.test.ts`, `src/modules/stock-alerts/tests/unit/schema-contract.test.ts`, `tests/integration/erasure-shop.test.ts`: tests related to this model in the graph. This file's content does not show what they assert.

## Notes
- The unique `{ userId, productId }` index is what enforces "asking twice is the same request". Code that depends on this should use upsert semantics.
- The module doc links to `docs/modules/stock-alerts.md#the-story` for background.

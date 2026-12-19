---
source: src/modules/orders/repository.ts
source_sha256: 3ae672b3a5bdcca5a9c8919b2fd7e8003d6ed6f38441c26552f2ae460827f8fc
context_sha256: b52323b87b17823b41cbc5f1ce1bf57dd6ae1f9ea4bb913dfe600c088f2fc750
generated_at: 2026-12-19T11:44:15.374399+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/repository.ts

## Purpose
Order repository. It builds on the shared `createRepository` factory for plain CRUD. It overrides search and adds other read paths that go through the Mongo aggregation framework. Orders embed a product snapshot, so filtering on `items.product._id` is a pipeline concern. The file also holds the order-specific write helpers, such as encrypted insert and conditional status moves.

## Key elements
- `ORDER_SORTABLE`: maps wire sort fields to columns (`createdAt`, `status`, `email`, `payBy`, `paidAt`). `totalPrice` is derived at serialisation, so it is not sortable.
- `base`: the `createRepository<OrderDocument, Order>` instance. It is configured with `applyOrderTransform` and a `searchable` spec:
  - ObjectId filters: `id`, `userId` and `productId` (mapped to `items.product._id`).
  - Exact filters: `email`, `status`, `paymentMethod` and `orderNumber`.
  - `deletedAt` soft-delete handling.
  - Date ranges: `createdAt` and `paidAt`.
  - The sortable map above.
- `create(data, session?)`: the single insert path for new orders. It assigns `_id` if absent, because the id is part of the AAD. It encrypts PII through `encryptOrderPii` before calling `base.create`.
- `aggregate(pipeline, collation?)`: runs a pipeline on `orderModel`, with optional collation.
- `withNormalizedEmailFilter` and `withProjectionFilters`: build the `$match` input.
  - The first normalizes the `email` filter with `normalizeEmail`.
  - The second combines `base.buildWhere` with the derived `paymentStatusFilter` and `returnStatusFilter` under `$and`.
- `search(filters, scope)`: an async filter → count → page → normalize flow. It uses `withScope` for the match and `DEFAULT_SORT` as the tie-breaker. The count and the page are two separate `aggregate` calls that share one collation.
- `countMatching(filters, scope)`: counts orders using the same `$match` as `search`. It is used for export refusal.
- `streamMatching(filters, scope)`: an async generator over an aggregate cursor with `batchSize: 500`. Rows are normalized like list rows.
- `findByIdScoped(id, scope)`: a single `findOne({ _id, ...scope })`. The scope is part of the same query as the id.
- `ownerScope(userId)`: returns `{ userId: ObjectId }`.
- `updateStatusIfIn(id, from, ...)`: an atomic status move. The allowed source statuses are in the filter, not a prior read. It takes an optional `scope` and `session`. The file visible here only shows its start. It imports the shared `updateStatusIfIn` from `conditional-status` as `sharedUpdateStatusIfIn`.

## Relationships
- **`src/infrastructure/persistence/create-repository.ts`**: supplies `createRepository`, `toObjectId`, `withScope` and the `Repository`, `AppendOnlyLedger` and `Wire` types.
- **`src/infrastructure/persistence/search.ts`**: supplies pagination (`normalizePagination`, `buildPaginatedMeta`), sorting (`DEFAULT_SORT`, `sortCollation`, `sortOf`) and the `SORT_COLLATION`, `PaginatedMeta` and `PaginationResult` types.
- **`src/infrastructure/persistence/normalize-email.ts`**: used by `withNormalizedEmailFilter`.
- **`src/infrastructure/persistence/conditional-status.ts`**: the shared conditional status update, imported as `sharedUpdateStatusIfIn`.
- **`src/infrastructure/persistence/changes.ts`**: `setAndUnset` is imported.
- **`src/infrastructure/persistence/versioning.ts`**: `checkedDelete` and the `DeleteOutcome` type are imported.
- **`src/infrastructure/persistence/mongo-errors.ts`**: `isDuplicateKey` is imported.
- **`src/infrastructure/persistence/yearly-counter.ts`**: `incrementYearlyCounter` is imported, alongside `orderNumberCounterModel`.
- **`src/infrastructure/security/reencrypt.ts`**: `reencryptOf` and the `ReencryptSpec` and `ReencryptReport` types are imported.
- **`src/kernel/outbox.ts`**: `announceInTransaction` is imported, alongside `ORDER_REDACTED` from `./events`.
- **`src/modules/orders/domain/index.ts`**: provides `paymentStatusFilter`, `returnStatusFilter`, and types such as `DeliveryClock`, `FulfillmentSummary` and `OrderTimelineType`.
- **`src/modules/orders/domain/anonymization.ts`**: supplies `ANONYMIZED_EMAIL`.
- **`src/modules/orders/domain/fulfillment.ts`**: this file does not import it directly in the visible portion.
- **`src/infrastructure/adapters/logger.ts`**: it is a graph neighbor, but the visible portion does not show it being used.
- **`src/modules/cart/tests/integration/stock.test.ts`**: it is a graph neighbor, but the visible portion does not show how it relates.
- **Local modules**: `./model` (order, event, hold and counter models, plus transforms) and `./pii` (`encryptOrderPii`).

## Notes
- `$match` in an aggregation does not cast values the way `find()` does. That is why ids and emails are coerced or normalized before the pipeline is built. A raw string id would silently match nothing.
- `search` and `findByIdScoped` are `async` on purpose. A synchronous throw on a malformed id, from `buildWhere` or `toObjectId`, becomes a rejection instead of bypassing the caller's `.catch()`.
- Scope is the authorization boundary. It is combined with the filter through `withScope`, not an object spread, so a client filter cannot overwrite it. For reads by id it rides in the same query as the id, so ownership is never checked after the read.
- `DEFAULT_SORT` is applied so that ties in `createdAt` do not duplicate or skip rows across the separately queried count and page.
- `countMatching` and `streamMatching` reuse `search`'s `$match` so exports and list pages agree.

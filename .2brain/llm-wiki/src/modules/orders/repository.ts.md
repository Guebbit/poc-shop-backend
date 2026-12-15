---
source: src/modules/orders/repository.ts
source_sha256: 6fbfc962d935dec0cbedae30a501b33786509daac1dcd1c20e93137757ed5fbe
context_sha256: b52323b87b17823b41cbc5f1ce1bf57dd6ae1f9ea4bb913dfe600c088f2fc750
generated_at: 2026-12-14T13:23:46.879551+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/repository.ts

## Purpose
Order repository. It wraps the Mongoose order model with the shared repository factory, which supplies plain CRUD. Unlike the other collections, it overrides `search` to read orders through the aggregation framework. An order embeds a product snapshot, so filtering on `items.product._id` is a pipeline concern.

## Key elements
- `base`: the `createRepository<OrderDocument, Order>` instance. It declares the searchable spec:
  - object ids: `id`, `userId`, and `productId` (mapped to `items.product._id`)
  - exact fields: `email`, `status`, `paymentMethod`, `orderNumber`
  - `deletedAt` soft delete
  - date ranges on `createdAt` and `paidAt`
  - the sortable map
- `ORDER_SORTABLE`: maps the wire sort fields `createdAt`, `status`, `email`, `payBy` and `paidAt` to columns. `totalPrice` is derived at serialisation, so it is not sortable.
- `create(data, session?)`: the single write path for a new order. It assigns `_id` if absent, because `_id` is part of the AAD. It encrypts PII with `encryptOrderPii` before delegating to `base.create`.
- `aggregate(pipeline, collation?)`: runs a pipeline on `orderModel`, with optional collation.
- `withNormalizedEmailFilter` / `withProjectionFilters`: `$match` does not cast the way `find()` does. The first lowercases or normalises the `email` filter. The second builds the declared `$match` with `base.buildWhere`. It then `$and`s in the derived `paymentStatus` and `returnStatus` filters, so their keys cannot overwrite each other.
- `search(filters, scope)`: an `async` function that runs a count and then a page as two aggregations. It returns `{ items, meta }` using `normalizePagination`, `buildPaginatedMeta` and `base.normalize`.
- `countMatching(filters, scope)`: counts with the same `$match` as `search`. It exists so an export can be refused before any rows are read.
- `streamMatching(filters, scope)`: an async generator. It reads the same match and sort through a server-side cursor (`batchSize: 500`) and yields normalized orders.
- `findByIdScoped(id, scope)`: a single `findOne({ _id, ...scope })`. The scope is in the same query as the id, so ownership is not checked after the read.
- `ownerScope(userId)`: returns `{ userId: ObjectId }`. A raw string silently matches nothing inside `$match`.
- A conditional-status update is documented in the visible text. The atomic status move only applies from expected statuses, with the condition in the filter and scope and session support. Its definition is cut off in the visible content.

## Relationships
- `@infrastructure/persistence/create-repository`: provides `createRepository`, `toObjectId`, `withScope`, and the `Repository`, `AppendOnlyLedger` and `Wire` types.
- `@infrastructure/persistence/search`: provides pagination, `DEFAULT_SORT`, `sortOf`, `sortCollation` and the meta types.
- `@infrastructure/persistence/normalize-email`: `normalizeEmail`, used on the email filter.
- `@infrastructure/persistence/conditional-status`: imported as `sharedUpdateStatusIfIn`, for the atomic status transition.
- `@infrastructure/persistence/changes`: `setAndUnset` is imported.
- `@infrastructure/persistence/versioning`: `checkedDelete` and `DeleteOutcome` are imported.
- `@infrastructure/persistence/mongo-errors`: `isDuplicateKey` is imported.
- `@infrastructure/persistence/yearly-counter`: `incrementYearlyCounter` is imported. `orderNumberCounterModel` is imported alongside it.
- `@infrastructure/security/reencrypt`: `reencryptOf` and the `ReencryptSpec` and `ReencryptReport` types are imported.
- `@kernel/outbox`: `announceInTransaction` is imported and is used with `ORDER_REDACTED` from `./events`.
- `./domain`: provides `paymentStatusFilter` and `returnStatusFilter` for the derived-status filters, plus the timeline, fulfillment and stamped-status types.
- `./domain/anonymization`: provides `ANONYMIZED_EMAIL`.
- `./pii`: provides `encryptOrderPii`.
- `./model`: provides the order, order-event, hold and counter models, plus the transform functions.
- `src/infrastructure/adapters/logger.ts` and `src/modules/orders/domain/fulfillment.ts` are listed as graph neighbors. No use of them is visible in the shown portion.
- `src/modules/cart/tests/integration/stock.test.ts` is a graph neighbor. No interaction is visible in the shown portion.

## Notes
- Every read path takes a `scope` and combines it with the filters through `withScope`, not a spread. This stops a client filter on `userId`, or on a scope `$or`, from overriding the authorization boundary.
- Sorting always falls back to `DEFAULT_SORT`, which has a tiebreaker. Count and page are separate `aggregate()` calls, so ties would otherwise duplicate or skip orders across pages.
- `search`, `findByIdScoped` and similar functions are `async`. A synchronous throw from `buildWhere` or `toObjectId` on a malformed id then becomes a rejection instead of bypassing the caller's `.catch()`.
- The same collation is applied to both the count and the page.

---
source: src/modules/orders/repository.ts
source_sha256: 3ae672b3a5bdcca5a9c8919b2fd7e8003d6ed6f38441c26552f2ae460827f8fc
context_sha256: fe4357db2d5438dfccab02f3fc282b9a74edba8c04e66ea25c51996b688d59dd
generated_at: 2026-12-15T06:21:09.310052+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/repository.ts

## Purpose
Data-access layer for orders. It builds on the shared `createRepository` factory for plain CRUD, then adds an aggregation-based `search` (needed because filtering on the embedded product snapshot, `items.product._id`, is a pipeline concern), encrypted inserts, scoped reads, and conditional status updates.

## Key elements
- **`ORDER_SORTABLE`**: maps wire sort fields (`createdAt`, `status`, `email`, `payBy`, `paidAt`) to columns. `totalPrice` is derived at serialisation, so it is not sortable.
- **`base`**: the `createRepository` instance. It declares the searchable spec: object-id fields (`id`, `userId`, `productId` → `items.product._id`), exact fields (`email`, `status`, `paymentMethod`, `orderNumber`), soft delete via `deletedAt`, and date ranges for `createdAt` and `paidAt`.
- **`create(data, session?)`**: the single write path for new orders. It assigns `_id` if absent (the id is part of the AAD) and encrypts PII with `encryptOrderPii` before inserting.
- **`aggregate(pipeline, collation?)`**: runs a pipeline on `orderModel`, with optional collation.
- **`withNormalizedEmailFilter` / `withProjectionFilters`**: normalise the email filter, then build the `$match` from `base.buildWhere`. Derived `paymentStatus` and `returnStatus` filters are combined with it through `$and`.
- **`search(filters, scope)`**: builds the `$match` with `withScope`, sorts by the chosen sort or `DEFAULT_SORT`, then runs a `$count` aggregate and a `$skip`/`$limit` page aggregate. It returns normalized `items` plus pagination `meta`. It is `async`, so a malformed id becomes a rejection.
- **`countMatching(filters, scope)`**: counts orders with the same `$match` as `search`. It is used to refuse an export before reading rows.
- **`streamMatching(filters, scope)`**: an async generator that streams matching orders through a server-side cursor (`batchSize: 500`). It uses the list's sort order and normalizes each row like a list row.
- **`findByIdScoped(id, scope)`**: `findOne({ _id, ...scope })`. The scope is in the same query as the id, and the function is `async`.
- **`ownerScope(userId)`**: returns `{ userId: ObjectId }`, because a raw string silently matches nothing in `$match`.
- **`updateStatusIfIn(id, from, …)`**: an atomic status transition whose expected-status condition (and optional `scope`/`session`) is part of the filter. The loser of a race gets `null`. The file excerpt cuts off in the middle of this function.

The imports also show that the file works with order events, purchase holds, order-number counters, yearly counters, outbox announcements, re-encryption, address/billing types, anonymization and delete/versioning helpers. The excerpt does not show their implementations.

## Relationships
- Imports the `orderModel`, `orderEventModel`, `purchaseHoldModel` and `orderNumberCounterModel` models and their transforms from `./model`. It imports the `paymentStatusFilter` and `returnStatusFilter` helpers and related types from `./domain`. It imports `encryptOrderPii` from `./pii`, and `ORDER_REDACTED` from `./events`.
- Builds on the shared persistence helpers: `create-repository`, `search`, `normalize-email`, `conditional-status`, `changes`, `versioning`, `mongo-errors` and `yearly-counter`. It also uses `@infrastructure/security/reencrypt` and `@kernel/outbox`.
- The `services/*` neighbors (`place`, `crud`, `cancel`, `actions`, `address`, `billing`, `digest`, `export`, `fulfillment`, `guarantee`, `order-numbering`, `override`, `purchase-hold`, `purchase-hold-records`) are the order services that depend on this repository. The visible code names `placeOrder` and the admin create as callers of `create`, and the export flow as the user of `countMatching` and `streamMatching`. It also describes a cancel that moves status, hold and stock in one transaction. The other service-to-function links are not visible in the excerpt.
- `src/modules/cart/tests/integration/stock.test.ts` is a related integration test.

## Notes
- The scope is the authorization boundary. It is merged with `withScope`, not a spread, so a client filter cannot overwrite the scope's keys or its `$or`.
- `$match` does not cast ids or emails the way `find()` does. Ids are coerced with `toObjectId`, and emails are normalised first.
- `search` always falls back to `DEFAULT_SORT` for a deterministic tiebreak. The count and the page are separate queries, so ties would otherwise duplicate or skip orders across pages.
- Status transitions put the expected-from-status condition in the filter. This avoids read-then-write races.

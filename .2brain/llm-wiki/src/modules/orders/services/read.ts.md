---
source: src/modules/orders/services/read.ts
source_sha256: 02f6db65add77bff88815c8545cfb780168569ca53875dcc5ac00c9859425283
context_sha256: 077db2ed41aa701acd5c4fbcacf50db18d4569fd62a804b04a38a266750b504d
generated_at: 2026-12-19T11:45:57.347127+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/read.ts

## Purpose
Read side of the orders service. It covers order search, narrow id and brief reads for sibling modules, single-order lookup by id, and a few counters and lookups used by checkout and payments. Writes live elsewhere (`./crud`, `./remove`).

## Key elements
- `withFulfillmentFilter(request, scope)`: rewrites the two non-column filters into repository conditions.
  - `fulfillmentStatus` becomes `fulfillmentStatusFilter(...)`.
  - `orderNumber` is canonicalised with `parseOrderNumber`. A value that isn't an order number becomes `{ _id: { $in: [] } }`, which returns an empty page instead of an error.
  - The conditions are ANDed with the scope. It returns the `[request, scope]` arguments for `orderRepository.search`.
- `search(search, scope, context?)`: runs `orderRepository.search` with the rewritten filters. It then resolves current images for the whole page in one batch via `resolveCurrentImages`. If `context` is given, it emits an `ORDERS_VIEWED` analytics event. It returns `{ items: ExportOrder[], meta }`.
- `ownOrderIds(userId)`: all order ids for an account, soft-deleted ones included.
- `ownLiveOrderIds(userId)`: the same, but excluding soft-deleted orders.
  - Both use the private `orderIdsWhere`, which pages through `orderRepository.search` with `readAll`.
- `OrderBrief` and `orderBriefsByIds(ids)`: a minimal `{ id, orderNumber, userId?, email, paidAt? }` per order, fetched in one `findByIds` query. It returns a `Map`, and ids that match nothing are absent. `userId` comes from `buyerIdOf`.
- `findOwnOrders(userId)`: every order the account placed, in wire shape, for the data export. It goes through `search` with `deleted: 'include'` and no `context`, so no analytics event fires.
- `getById(id, scope?)`: returns the hydrated `OrderDocument` via `findByIdScoped`. It returns `undefined` for a falsy id or a missing order.
- `getForCaller(id, authContext)`: `getById` behind `callerScope(authContext)`. A missing, malformed or foreign order all give `undefined`.
- `billingAddressOf(order)` and `shippingAddressOf(order)`: decrypt the stored address ciphertext with `decryptOrderAddress`. They return `undefined` if the order has no such address.
- `openUnpaidOrderIds(userId)`: ids of the account's open, unpaid orders (`findOpenUnpaidIdsOf`). Checkout's open-order cap counts these.
- `findManyByIds(ids)`: `OrderReference[]` (number and email) for the given ids. It short-circuits to `[]` on empty input.

## Relationships
- **`../repository`**: the only data access. It supplies `search`, `findByIds`, `findByIdScoped`, `findOpenUnpaidIdsOf` and `findManyReferences`.
- **`./current`**: `resolveCurrentImages` enriches search results.
- **`./scope`**: `callerScope`, `ownerScope` and `ownLiveScope` build the access scopes. This file isn't in the neighbor list.
- **`./order-numbering`**: `parseOrderNumber`. This file isn't in the neighbor list either.
- **`../domain`**: `buyerIdOf` and `fulfillmentStatusFilter`.
- **`../pii`**: `decryptOrderAddress`.
- **`../analytics`** and **`@infrastructure/observability/analytics`**: the `ORDERS_VIEWED` event name, plus `emitAnalyticsEvent` and `buildAnalyticsBase`.
- **`@infrastructure/persistence/search`**: `readAll`, `MAX_CONFIGURED_PAGE_SIZE` and `PaginatedMeta`.
- **`../model`**: the `OrderDocument` and `OrderReference` types.
- **Consumers named in the comments**:
  - checkout uses `openUnpaidOrderIds`.
  - payments uses `findManyByIds`.
  - the invoice issuer uses `billingAddressOf`.
  - `delivery` uses `shippingAddressOf`.
  - export, erasure and timeline use `ownOrderIds`.
  - an admin board uses `orderBriefsByIds`.

## Notes
- Hydrated `OrderDocument`s hold encrypted addresses and only `toJSON` decrypts them. Use `billingAddressOf` and `shippingAddressOf` when plaintext is needed.
- `findOwnOrders` goes through `search`, which applies image resolution. `ownOrderIds` calls the repository directly and skips it.
- `getById` always returns the hydrated document, whether or not a scope is passed.

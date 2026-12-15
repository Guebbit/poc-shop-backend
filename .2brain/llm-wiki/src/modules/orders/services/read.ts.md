---
source: src/modules/orders/services/read.ts
source_sha256: 02f6db65add77bff88815c8545cfb780168569ca53875dcc5ac00c9859425283
context_sha256: 6074de66116b222d360e2ce643594a3cfff82f4a1895298d2ce4dc7a83260974
generated_at: 2026-12-15T06:22:27.690929+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/read.ts

## Purpose
Read-side service for orders. It covers search, narrow id/brief/reference reads that sibling modules (payments, checkout, delivery, admin boards, account export) ask for, single-order lookup by id, and plaintext address accessors. Writes live elsewhere (`./crud`, `./remove`, per the module header).

## Key elements
- `withFulfillmentFilter(request, scope)`: rewrites the two non-column filters before the repository search.
  - `fulfillmentStatus` becomes a condition built by `fulfillmentStatusFilter` from the domain table that serializes that status.
  - `orderNumber` is canonicalised via `parseOrderNumber`. A value that isn't an order number becomes `{ _id: { $in: [] } }`, so the result is an empty page, not an error.
  - The conditions are ANDed into the scope.
- `search(search, scope, context?)`: runs `orderRepository.search` with the rewritten filters. It then calls `resolveCurrentImages` once for the whole page. It emits `ORDERS_VIEWED` analytics only when `context` is given. It returns `{ items: ExportOrder[], meta }`.
- `ownOrderIds(userId)`: every order id for the account, soft-deleted included. It pages internally with `readAll`.
- `ownLiveOrderIds(userId)`: the same, with soft-deleted orders excluded.
- `OrderBrief` and `orderBriefsByIds(ids)`: one query returns `{ id, orderNumber, userId?, email, paidAt? }` per order, as a `Map`. Ids that match nothing are absent, and an empty input returns an empty map without querying.
- `findOwnOrders(userId)`: all of the account's orders in wire shape, soft-deleted included, for data export. It goes through `search` with no `context`, so no analytics event fires.
- `getById(id, scope?)`: returns the hydrated `OrderDocument`, or `undefined` for a falsy id or no match.
- `getForCaller(id, authContext)`: `getById` behind `callerScope`. Missing, malformed and not-yours all return `undefined`.
- `billingAddressOf(order)` and `shippingAddressOf(order)`: decrypt the stored address ciphertext with `decryptOrderAddress`. They return `undefined` if the order has no such address.
- `openUnpaidOrderIds(userId)`: ids of the account's open, unpaid orders, which checkout's open-order cap counts.
- `findManyByIds(ids)`: returns `OrderReference[]` (number and email). An empty input returns `[]` without querying.

## Relationships
- `../repository` (`orderRepository`): the data source for every read here (`search`, `findByIds`, `findByIdScoped`, `findOpenUnpaidIdsOf`, `findManyReferences`).
- `@infrastructure/persistence/search`: provides `readAll`, `MAX_CONFIGURED_PAGE_SIZE` and `PaginatedMeta` for internal paging.
- `@infrastructure/observability/analytics` and `../analytics`: `emitAnalyticsEvent`, `buildAnalyticsBase` and the `ORDERS_VIEWED` event name.
- `./current`: `resolveCurrentImages` enriches search results.
- `./scope`: `callerScope`, `ownerScope` and `ownLiveScope` build the access filters.
- `../domain`: `buyerIdOf` and `fulfillmentStatusFilter`.
- `./order-numbering`: `parseOrderNumber`.
- `../pii`: `decryptOrderAddress`.
- `../model`: the `OrderDocument` and `OrderReference` types.
- The doc comments name these consumers: invoice issuing (`billingAddressOf`), `delivery` (`shippingAddressOf`), `payments` (`findManyByIds`), checkout (`openUnpaidOrderIds`) and admin boards (`orderBriefsByIds`).

## Notes
- `getById` and `getForCaller` return the hydrated document, which holds encrypted addresses. Only `toJSON` decrypts, so use `billingAddressOf` or `shippingAddressOf` when plaintext is needed.
- `ownOrderIds` and `ownLiveOrderIds` call `orderRepository.search` directly. They skip image resolution and analytics. `findOwnOrders` goes through `search` instead, so it does resolve images.
- Analytics are opt-in. Without a `context` argument, `search` emits nothing.

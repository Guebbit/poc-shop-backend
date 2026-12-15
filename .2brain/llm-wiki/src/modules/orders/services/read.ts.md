---
source: src/modules/orders/services/read.ts
source_sha256: 02f6db65add77bff88815c8545cfb780168569ca53875dcc5ac00c9859425283
context_sha256: 077db2ed41aa701acd5c4fbcacf50db18d4569fd62a804b04a38a266750b504d
generated_at: 2026-12-14T13:26:53.753503+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/read.ts

## Purpose
Read-side service for orders: searching, fetching one order by id, narrow id/reference/brief lookups for sibling modules, and plaintext address accessors. Writes live elsewhere (`./crud`, `./remove`, per the module doc).

## Key elements
- `withFulfillmentFilter(request, scope)` — rewrites a search into repository arguments. It turns the derived `fulfillmentStatus` into a filter via `fulfillmentStatusFilter` and canonicalises `orderNumber` with `parseOrderNumber`. An unparseable order number becomes `{ _id: { $in: [] } }`, which returns an empty page instead of an error. Conditions are `$and`-ed with the scope.
- `search(request, scope, context?)` — runs `orderRepository.search` with the rewritten arguments, then resolves current images for the whole page in one batch. Emits an `ORDERS_VIEWED` analytics event only when `context` is given. Returns `{ items: ExportOrder[], meta }`.
- `ownOrderIds(userId)` — all of an account's order ids, soft-deleted included.
- `ownLiveOrderIds(userId)` — the same, excluding soft-deleted orders.
- `orderBriefsByIds(orderIds)` — returns a `Map` of `OrderBrief` (`id`, `orderNumber`, `email`, optional `userId` and `paidAt`) for an admin board. It makes one `findByIds` query, and an empty input skips the query.
- `OrderBrief` — the interface for that brief.
- `findOwnOrders(userId)` — all of an account's orders in wire shape, including deleted ones, for data export. It goes through `search` without `context`, so no analytics event fires.
- `getById(id, scope?)` — returns the hydrated `OrderDocument` via `findByIdScoped`, or `undefined` for a falsy id or no match.
- `getForCaller(id, authContext)` — `getById` behind `callerScope`. A missing, malformed or foreign order all return `undefined`.
- `billingAddressOf(order)` and `shippingAddressOf(order)` — return the decrypted address, or `undefined` if the order has none.
- `openUnpaidOrderIds(userId)` — ids of the account's open, unpaid orders, which checkout's open-order cap counts.
- `findManyByIds(ids)` — returns `OrderReference[]` (number and email). An empty input skips the query.

## Relationships
- **`../repository`** (`orderRepository`) — the only data access: `search`, `findByIds`, `findByIdScoped`, `findOpenUnpaidIdsOf`, `findManyReferences`.
- **`@infrastructure/persistence/search`** — provides `readAll` and `MAX_CONFIGURED_PAGE_SIZE` for internal paging, and the `PaginatedMeta` type.
- **`@infrastructure/observability/analytics`** — `emitAnalyticsEvent` and `buildAnalyticsBase` for the view event.
- **`../analytics`** — `ordersAnalyticsEvents`, the source of the `ORDERS_VIEWED` event name.
- **`./current`** — `resolveCurrentImages` on search results.
- **`./scope`** and **`./order-numbering`** — `callerScope`, `ownerScope`, `ownLiveScope` and `parseOrderNumber`. Neither file is in the neighbor list.
- **`../domain`** — `buyerIdOf` and `fulfillmentStatusFilter`.
- **`../pii`** — `decryptOrderAddress`.
- **`../model`** — the `OrderDocument` and `OrderReference` types.
- **Consumers named in comments:** checkout (`openUnpaidOrderIds`), `payments` (`findManyByIds`), the invoice issuer (`billingAddressOf`), and `delivery` (`shippingAddressOf`). Account export, erasure and timeline are named as users of the own-order reads.

## Notes
- `ownOrderIds` and `ownLiveOrderIds` call `orderRepository.search` directly and skip image resolution and analytics. `findOwnOrders` goes through `search`, so it does resolve images.
- A hydrated `OrderDocument` holds encrypted addresses and only `toJSON` decrypts. Use the `*AddressOf` helpers to get plaintext.
- `getById` ignores `scope` unless one is passed, so callers handling user input should use `getForCaller`.

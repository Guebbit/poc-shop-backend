---
source: src/modules/delivery/tests/integration/release-date-impact.test.ts
source_sha256: 268b8eec0c6d917a6f74a4bd863cbefcbaf4ba40903f2728646f073b866a239d
context_sha256: 516ff3eb442314876e7680cd7400420d7f246cea3f28fa74bbee627fd530c892
generated_at: 2026-12-14T12:36:28.400079+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/release-date-impact.test.ts

## Purpose
Integration test checking that the delivery module's release-date preview (`previewDateImpact`) agrees with what actually happens when a product's release date is moved. For each case in a table, the previewed `notify` count must equal the number of distinct orders that get a `fulfillment_order.delayed` outbox event after the real save. It runs against real Mongo and a real outbox, with the mailer mocked at its queue. It references `docs/modules/delivery.md#preorders-and-a-moved-date`.

## Key elements
- **Setup**: `setupTestDb()`. Before each test, `resetDomainEvents()`, `deliveryModule.subscribe()` and `markDomainEventsWired()`. After each test, `resetDomainEvents()` and `jest.clearAllMocks()`. `@infrastructure/adapters/mailer` is mocked, with `enqueueEmail` as a `jest.fn()`.
- **`moveDate(productId, to)`**: calls `productService.updateById` with `releaseDate` set to `shopDayOf(to)` (or `null`), then `settleOutboxNudges()`.
- **`delayedEvents()`**: reads `fulfillment_order.delayed` events from `outboxEventModel`, sorted by `_id`, and returns their payloads.
- **`countOf(before)`**: counts the distinct `orderId`s among events written after the `before` index and returns `{ notify }`.
- **`preview(productId, to)`**: calls `deliveryService.previewDateImpact(productId, 'preorder', to ?? undefined)`. It throws if the result is not a success and returns `data` otherwise.
- **`preorder(...dates)`**: creates one paid preorder order with one line per date, via `paidPreorderOrder`, then creates its fulfillment orders via `fulfillmentOrdersOf`.
- **`currentDate(productId)`**: reads the stored `releaseDate` through `productService.findByIdRaw`.
- **Test groups**:
  - *The preview matches what the save then does*: an `it.each` table of 11 cases. They cover later, earlier, same-day, next-day, cleared, repeated-clear, unchanged and grouped moves, and a second slip after a prior move. Each case asserts that the preview causes no events, that it equals the expected count, and that it equals the count after the save.
  - *The preview*: returns 404 for `MISSING_ID`. It counts an order with duplicated fulfillment orders only once. It returns only `{ notify }`, with no `ask` or `answerBy`.
  - *The preview over HTTP*: as an admin, calls `GET /delivery/fulfillment-orders/{release|restock}-date-impact`. It does this once with the stored product id and once with the id upper-cased, for a preorder and a backorder. Both calls must return 200 with `{ notify: 1 }`.

## Relationships
- `@modules/delivery/services` (`deliveryService`), `@modules/products` (`productService`), `@modules/shop` (`shopDayOf`) and `@modules/delivery/model` (`fulfillmentOrderModel`) are the code under test, and the model is also used to duplicate a fulfillment order.
- `@modules/delivery/module` supplies `subscribe()`, so the real delivery event handlers react to the product change.
- `@kernel/events` (`resetDomainEvents`, `markDomainEventsWired`) and `@kernel/outbox` (`outboxEventModel`, `settleOutboxNudges`) provide event wiring, and the outbox is where the written events are read back.
- `@modules/delivery/tests/factories` supplies `paidPreorderOrder`, `paidBackorderOrder` and `fulfillmentOrdersOf`.
- `@tests/*` supply `setupTestDb`, `api` and `authenticateAs` (HTTP), `testCallerContext` and `MISSING_ID`.

## Notes
- A count of 0 is expected for earlier dates, the same shop day, and a clear when no date was set.
- The HTTP test asserts that the product id changes when upper-cased, because a letterless id would prove nothing.
- Preorder product ids come from `productIds[0]`. Backorder ids come from `productId`.

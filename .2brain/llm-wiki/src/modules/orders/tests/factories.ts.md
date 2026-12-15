---
source: src/modules/orders/tests/factories.ts
source_sha256: 9df4714baaedb7daf6afb3affae1ca2373b38949ab5e7e842ed2b3bd729869fb
context_sha256: a2fb272fbf51a977a4d490bfa9e7bfc34675f6f21340db5d402eccb4275b04b2
generated_at: 2026-12-14T13:28:54.804511+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/factories.ts

## Purpose
Test helpers for the orders module that touch the test database. They turn real persisted product documents into order lines, build and insert orders, seed orders in a given state, and read or force order state directly. The pure order builder, imported from the `../factories` module, takes a product snapshot as plain data. This file wraps it so tests can pass real documents. Order items embed a full product snapshot, not a reference, so repricing a product later can't change what a customer was charged.

## Key elements
- `toOrderItem(product, quantity?, locale?)`: converts a `ProductDocument` into an `OrderLineInput`.
  - It copies the whole `toObject()` result minus `_id`, `__v` and `taxClass`.
  - It sets `id`, replaces `taxClass` with the resolved `taxRate`, and adds `preorder: true` when `isPreorder` is true for the release date.
- `makeOrder(user, items, extras?)`: wraps the base builder `buildOrder` with `userId` and `email` taken from the user. `extras` (type `OrderExtras`, which is `OrderOverrides` without `userId`, `email` and `items`) passes straight through, with no defaults for shipping.
- `createOrder(user, items, extras?)`: inserts a `makeOrder` result through `orderRepository.create`.
- `seedOrder(status)`: creates a fresh user and product, then a single-line order forced to `status`.
- `seedDigitalOrder(status, paidAt?)`: same as `seedOrder`, but the product has `requiresShipping: false`. If `paidAt` is given, it is written onto the order afterwards.
- `readOrder`, `findOrder`, `countOrders`: raw lookups through the repository, for a test's own assertions on stored state.
- `forceOrderStatus(orderId, status)`: sets a status through `orderRepository.updateStatusIfIn` across every `OrderStatus`, bypassing lifecycle rules. It exists only so tests can reach states the real API can't produce.
- `detachOrderUserId(userId, piiClockStartedAt)`: unsets `userId` on the user's orders and sets `piiClockStartedAt`. Returns the modified count.
- `markOrderPaidAt`, `markOrderMoneyReceivedAt`, `setConformityUntil`, `setWithdrawUntil`: write internal-only date fields directly on the order. The last two clear the field when passed `undefined`.
- `timelineAs(orderId, authContext)`: reads the order timeline through `readTimeline` (page 1, size 100), validates it with `GetOrderTimeline200Response`, and returns it oldest first.
- `timelineOf(orderId, typePrefix?)`: the same timeline read as an admin (`asAdmin()`), optionally filtered by type prefix.
- `lastOverrideOf(orderId)`: the last `status_overridden` timeline entry.
- `PurchaseHoldOverrides`: a type for the fields a test may pin on a hold record, which is every stored field except the account.
- `createPurchaseHold(userId, fields)`: stores an account's hold record directly. It is cut off in the visible source, so only its purpose is clear.
- `orderRepository`: re-exported so sibling tests can `jest.spyOn` the live repository object.

## Relationships
- It builds on the `../factories` module (`makeOrder` as `buildOrder`, plus the `OrderFixture`, `OrderLineInput` and `OrderOverrides` types).
- It uses the user and product test factories (`createUser`, `createProduct`) for `seedOrder` and `seedDigitalOrder`.
- It uses `orderRepository` and the `orderModel` and `purchaseHoldModel` Mongoose models for persistence.
- It uses `toObjectId` from `src/infrastructure/persistence/create-repository.ts` to build ids in raw updates.
- It depends on `readTimeline` from the orders timeline service and on `asAdmin` from `@tests/callers`.
- The cart, account, addresses and delivery contract and integration tests listed as neighbors consume these helpers. `src/modules/delivery/tests/factories.ts` is a sibling factory file in the dependency graph.

## Notes
- Snapshots are copied wholesale so that new product columns aren't silently missed.
- The tax rate is frozen as the resolved `taxRate`, and `preorder` is decided from the release date at call time. Both mirror `freezeOrderLines`.
- Prefer the named narrow helpers over the re-exported `orderRepository`. Use the re-export only to assert that a repository method was called or failed.
- `forceOrderStatus` and the `mark*`/`set*` helpers are test-only escape hatches. `orderService` has no unconditional status writer.
- `timelineAs` also checks that stored timeline rows match the API contract schema.

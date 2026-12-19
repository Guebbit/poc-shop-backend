---
source: src/modules/orders/tests/factories.ts
generated_at: 2026-12-19T11:47:24.278342+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/factories.ts

## Purpose
Test-database order factories and fixtures for the orders module. It wraps the pure builder in `src/modules/orders/factories.ts`, which takes product snapshots as plain data. Here, persisted product and user documents are converted into order lines and inserted through the order repository. It also holds helpers that seed, mutate and read order state and timelines directly, so tests can reach states the real API can't produce.

## Key elements
- `toOrderItem(product, quantity?, locale?)` converts a `ProductDocument` into an `OrderLineInput`. It copies the whole `toObject()` snapshot minus `_id`/`__v`/`taxClass`. It sets `id` from `_id` and replaces `taxClass` with the resolved `taxRate` (via `startingRate`). It adds `preorder: true` when `isPreorder` is true for the current date.
- `makeOrder(user, items, extras?)` builds an `OrderFixture` through the base builder. It sets `userId`, `email` and a standard tax rate. `extras` (shipping columns, status, etc.) passes through without defaults.
- `createOrder(user, items, extras?)` inserts `makeOrder(...)` via `orderRepository.create`.
- `seedOrder(status)` creates a single-line order for a fresh user and product, set to the given status.
- `seedDigitalOrder(status, paidAt?)` does the same for a product with `requiresShipping: false`, and optionally stamps `paidAt`.
- `orderRepository` is re-exported so sibling tests can `jest.spyOn` the live object.
- `readOrder`, `findOrder` and `countOrders` are raw persisted-state read helpers.
- `forceOrderStatus(orderId, status)` bypasses lifecycle rules by calling `updateStatusIfIn` with every `OrderStatus` value.
- `detachOrderUserId(userId, piiClockStartedAt)` unsets `userId` on the account's orders and sets `piiClockStartedAt`. It returns the modified count.
- `markOrderPaidAt`, `markOrderMoneyReceivedAt`, `setConformityUntil` and `setWithdrawUntil` write those internal fields directly, with timestamps left untouched where noted. The two `set*` helpers clear the field when passed `undefined`.
- `timelineAs(orderId, authContext)` reads page 1 (size 100) of the order timeline. It validates it against `GetOrderTimeline200Response` and returns it oldest-first.
- `timelineOf(orderId, typePrefix?)` reads the timeline as admin, optionally filtered by type prefix.
- `lastOverrideOf(orderId)` returns the last `status_overridden` timeline entry.
- `PurchaseHoldOverrides` is a type for the fields a test may pin on an account's purchase-hold record. The helper that stores hold records follows it in the file, but its content is cut off in the source I was given.

## Relationships
- Builds on `src/modules/orders/factories.ts` (imported as `../factories`: `makeOrder` as `buildOrder`, `OrderFixture`, `OrderLineInput`, `OrderOverrides`).
- Uses `../repository` (`orderRepository`), `../model` (`orderModel`, `purchaseHoldModel`) and `../services/timeline` (`readTimeline`).
- Reuses sibling test factories: `createUser` (users), `createProduct` (products) and `startingRate` (tax-rules). It also uses `asAdmin` from `@tests/callers`.
- Uses `toObjectId` from `src/infrastructure/persistence/create-repository.ts` to build ObjectId filters.
- The cart, account, addresses and delivery integration and contract tests listed as neighbors consume these helpers to seed orders and check persisted state. Examples are `checkout.test.ts`, `service.test.ts` and `api.contract.test.ts`.

## Notes
- Order items embed a full product snapshot rather than a reference, so later repricing can't change what a customer was charged.
- `forceOrderStatus` and the `mark*`/`set*` helpers are test-only. `orderService` exposes no unconditional status writer.
- `paidAt` and `moneyReceivedAt` are internal-only and are not `OrderOverrides` keys, so they can only be set through these direct writers.
- Use the re-exported `orderRepository` only to assert "was this repository method called/failed". Prefer the named read helpers to check what the database holds.

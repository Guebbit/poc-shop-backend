---
source: src/modules/orders/tests/integration/service-crud.test.ts
source_sha256: 043e92206c5dec18cd0dce7a0812e4319767c372e7eed676a9aa3c469c4609a8
context_sha256: 7ca42ab5fbb0a1b1004995c616e2a13a92a8969fa4eda35cab7ea4afc99484d3
generated_at: 2026-12-14T13:33:47.652834+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/service-crud.test.ts

## Purpose
Integration tests for the write half of the order service: `getById`, `create`, `update`, `updateById`, `remove` and `removeById`. The read and aggregation half (`search`) is covered by `service-search.test.ts`. The file guards two behaviours:
- `create` stores a product snapshot rather than a reference, so repricing a product later cannot change what a customer was charged.
- `getById`'s `scope` argument is an authorization boundary. A mismatched scope must return `undefined`, not the order.

## Key elements
- `setupTestDb()` sets up the test database.
- `jest.mock('@infrastructure/adapters/mailer')` replaces `enqueueEmail` with a `jest.fn()`, so tests assert on the queue and not on a sent email.
- `afterEach` calls `jest.restoreAllMocks()` and `jest.useRealTimers()`, so a failing assertion cannot leave a frozen clock behind.
- `refusedLines(caller)` orders 5 units of a 1-unit product as the given caller. It returns the `details.lines` of the resulting 409 refusal.
- `seedOrder()` creates a user (`buyer@example.com`), a Keyboard (25.00) and a Mouse (10.00). It places an order through `orderService.create` as an admin and returns `{ user, keyboard, mouse, order }`.
- `seedCanceledOrder()` takes the seeded order and forces it to `canceled` with `forceOrderStatus`. It reads the order back the way `removeById` does.
- `createWithLines(quantities)` creates an order with one fresh product per quantity, each with `onHand: 100`. It uses a random-UUID buyer email so a test can place several orders.
- `describe('create')` cases visible in this excerpt:
  - A successful create answers 201.
  - A walk-in order with no `userId` has no account on the row and starts `piiClockStartedAt`.
  - An order for an account stamps no PII clock.
  - An admin can raise an order for a customer, a peer admin or themselves.
  - Staff can sell hidden (`active: false`) or off-sale (`purchasable: false`) products by hand, and stock is held in `reserved`.
  - A soft-deleted product gives 409 `ORDER_PRODUCT_UNAVAILABLE` with nothing written and no hold taken.
  - A soft-deleted buyer, or one in the owner's deletion grace period, gives 409 `ORDER_BUYER_UNAVAILABLE`.
  - A caller without `display:Product` gets 404 for a hidden or soft-deleted product.
  - A caller without `display:Product` can still buy an off-sale product, since it is public.

## Relationships
- **`orders/services`** (`orderService`, from `services/index`) is the main subject under test. The tests also import `update` from `services/crud` and `remove` from `services/remove` directly.
- **`orders/repository`** (`orderRepository`) is imported and used to read stored rows back, such as `userId`, `email` and `piiClockStartedAt`.
- **Factories** from `orders/tests/factories` (`countOrders`, `createOrder`, `forceOrderStatus`, `toOrderItem`), `products/tests/factories` (`createProduct`, `saveProduct`, `countersOf`) and `users/tests/factories` (`createUser`) build fixtures and read state back.
- **`@modules/users`** is imported as `userService`.
- **`@tests/*` support helpers:**
  - `callers` (`asCustomer`, `asAdmin`, `callerAs`, `callerContextAs`, `testCallerContext`) supplies caller identities.
  - `environment` (`withEnvironmentOverrides`) overrides environment settings.
  - `clock` (`freezeDate`) freezes the date.
- **`@types`** supplies `OrderStatus` and `CallerContext`.

## Notes
- Tests call the service directly, not over HTTP. Failures come back as `{ success: false, status, errors }` envelopes, and tests narrow them with `asReject` or `asSuccess`.
- `callerContextAs('admin')` and `callerContextAs('customer')` select a role. The role decides whether hidden products are visible, because only `display:Product` makes them readable.
- The refusal tests check side effects as well as status. They assert that `countOrders()` is 0 and that `countersOf(...).reserved` is unchanged.

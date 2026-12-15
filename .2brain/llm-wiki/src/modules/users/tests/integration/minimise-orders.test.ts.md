---
source: src/modules/users/tests/integration/minimise-orders.test.ts
source_sha256: e33f53eb5b098031906edb331311339174d598d605a5280b2e555b519be027a7
context_sha256: b4718bb3689ae6969b05079a81ba0ddc458450ee4f01fe6bab2e2d2cfa045715
generated_at: 2026-12-14T14:44:51.268451+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/minimise-orders.test.ts

## Purpose
Integration test covering what inactivity minimisation (`accountUserService.minimiseInactiveBefore`) does to an account's orders. It checks that the orders' PII clock is started once, that the orders and their owner are kept, and that a rerun does not restart the clock. It is the orders half of the minimisation tests. The account half lives in `minimise.test.ts`. This file is tagged `requires-module: orders, products`, so it goes away with the shop modules when they are removed.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `LONG_AGO`: fixed date (2020-01-01) that is well before the cutoff.
- `daysAgo(days)`: returns the moment `days` days before now. It is used to build the cutoff.
- `inactiveCustomerWithOrder(name)`: test helper. It creates a `customer` user with email `<name>@minimise.test`, gives them an address, and creates a product and an order. It marks the order paid at `LONG_AGO`. It then backdates the user's `createdAt` with `userModel.updateOne` using `timestamps: false` and `overwriteImmutable: true`. It returns `{ user, orderId }`.
- `clockOf(orderId)`: reads `piiClockStartedAt` from the order through `orderRepository`.
- Test "starts the orders' clock and keeps the orders and their owner": minimising with a 30-day cutoff returns `{ minimised: 1, failed: 0 }`. The order's `piiClockStartedAt` is then a `Date` and `userId` still equals the user's id.
- Test "does not restart the orders' clock on a rerun": a second run returns `{ minimised: 0, failed: 0 }` and the order's clock is unchanged.

## Relationships
- `@tests/setup-test-db` supplies `setupTestDb`.
- `@tests/checkout-modules` supplies `registerCheckoutModules`. `beforeEach` calls it with `addressesModule` from `src/modules/addresses/module.ts`.
- `src/kernel/events.ts` supplies `resetDomainEvents`, which `afterEach` calls to clear the registered domain events.
- Factories: `createUser` (users), `giveAddress` (addresses), `createProduct` (products), and `createOrder`, `toOrderItem`, `markOrderPaidAt` (orders).
- `orderRepository` is exported from the orders factories file and is the repository used to read orders back. `src/modules/orders/repository.ts` is a neighbor of this file.
- `accountUserService` (from `src/modules/users/friends/account.ts`) is the code under test.
- `userModel` (from `src/modules/users/model.ts`) is used directly to backdate `createdAt`.

## Notes
- `createdAt` is immutable. The backdating therefore needs both `timestamps: false` and `overwriteImmutable: true`.
- The tests make the user inactive through the backdated `createdAt`. The order is also marked paid at `LONG_AGO`.

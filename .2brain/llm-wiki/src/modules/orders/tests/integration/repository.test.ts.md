---
source: src/modules/orders/tests/integration/repository.test.ts
source_sha256: 47e6734fee080f9298e71b182ba01a754a9b152a311d4ae39b18c88a8a7b7b0f
context_sha256: d033a08d51cb8311e59dc3c7a6cea340219ea37153dcfca49db87564484ebdc4
generated_at: 2026-12-15T06:23:15.347277+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/repository.test.ts

## Purpose
Integration tests for `orderRepository` against a real test database. They cover order creation through the fixture builder, the raw `.aggregate()` passthrough that `orderService.search` is built on, and `findByIdScoped`. The tests pin that the repository does not reshape Mongo pipeline stages, so that behavior is a deliberate design choice and not an untested assumption.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `storeOrder`: helper that stores one order with `orderNumber: 'n-a'`. The tests then query it as `N-A`, the wrong case.
- `searched(sort)`: helper that calls `orderRepository.search` with `orderNumber: 'N-A'` and the given sort. It returns `[items.length, meta.totalItems]`.
- `exported(sort)`: helper that returns `[countMatching, number of rows streamMatching yields]` for the same filter.
- `describe('create')`: checks that the returned value is a Mongoose document with `_id`, `email` and `userId`. It also checks line quantities, the embedded product snapshot (title and price, not an ObjectId reference), and orders with several products.
- `describe('aggregate')`: covers these cases:
  - A `$match: {}` match-all pipeline. The tests note that an empty pipeline throws a `MongooseError`.
  - A filtering `$match`.
  - `$count`.
  - `$addFields` with computed `totalQuantity` and `totalPrice`. The price sum stays a Decimal128 until `toMinorUnits(..., 'EUR')` reads it (4000 for 10 × 4).
  - `$sort: DEFAULT_SORT` + `$skip` + `$limit` pagination. The tiebreaker in the default sort keeps pages well defined.
- `describe('a whole-match text filter under a sort')`: an `orderNumber` filter matched whole is case-blind under a text sort (`email`) and exact under other sorts (`status`, `-createdAt`). `search` page and total, and the export's `countMatching` and `streamMatching`, must all agree.
- `describe('findByIdScoped')`: checks that scoped and unscoped reads resolve the same hydrated Mongoose document. Both have `_id` and a `toJSON` method. It also checks that an order outside the scope (`ownerScope` of another user) resolves to no document (the test asserts `toBeUndefined()`).

## Relationships
- Tests `orderRepository` from `src/modules/orders/repository.ts`. It exercises `create`, `aggregate`, `search`, `streamMatching`, `countMatching`, `findByIdScoped` and `ownerScope`.
- Uses the user, product and order test factories (`createUser`, `createProduct`, `createOrder`, `makeOrder`, `toOrderItem`), `setupTestDb`, `toMinorUnits` and `DEFAULT_SORT`, imported from other modules through path aliases.

## Notes
- `findByIdScoped` is tested separately because neither TypeScript nor a response-body assertion can catch a regression to two different result shapes. Both shapes serialize the same `id`.
- The "refuses" test creates users with distinct emails because `users.email` is unique.

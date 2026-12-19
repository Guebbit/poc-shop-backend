---
source: src/modules/orders/tests/integration/repository.test.ts
source_sha256: 47e6734fee080f9298e71b182ba01a754a9b152a311d4ae39b18c88a8a7b7b0f
context_sha256: 249f8d7ae0c9e9285fa73bc86b1efac6d5edfddbdcd72c5e481d59959cb61d9a
generated_at: 2026-12-19T11:48:29.219867+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/repository.test.ts

## Purpose
Integration tests for `orderRepository`, run against a real test database. They cover `create`, the raw `.aggregate()` passthrough that `orderService.search` is built on, text-filter behavior under different sorts, and `findByIdScoped`. The aggregate tests pin that the repository does not reshape Mongo pipeline stages. The `findByIdScoped` tests pin that it always returns the same hydrated document shape.

## Key elements
- **`storeOrder` (helper):** creates a user, a product, and one order with `orderNumber: 'n-a'`. The tests look it up as `N-A`, the wrong case.
- **`searched(sort)` (helper):** calls `orderRepository.search({ orderNumber: 'N-A', sort }, {})` and returns `[items.length, meta.totalItems]`.
- **`exported(sort)` (helper):** returns `[countMatching, rows yielded by streamMatching]` for the same filter.
- **`create` tests:**
  - An insert returns a Mongoose document with `_id`, `email` and `userId`.
  - Line quantities are stored.
  - The full product snapshot (`title`, `price`) is embedded in the order item rather than referenced.
  - Multiple products in one order are supported.
- **`aggregate` tests:**
  - A match-all `$match: {}` returns every order. Mongoose throws on an empty pipeline.
  - A `$match` on `userId` filters the results.
  - `$count` returns the total.
  - `$addFields` computes `totalQuantity` and `totalPrice`. The test reads `totalPrice` back with `toMinorUnits(..., 'EUR')` and expects 4000.
  - `$sort: DEFAULT_SORT` with `$skip: 3` and `$limit: 10` over 5 orders returns 2.
- **Whole-match text filter under a sort:**
  - `['email']` makes `orderNumber` matching case-blind: page, total, and export count and stream all give 1.
  - `['status']` and `['-createdAt']` make it exact: all give 0.
  - `search`, `countMatching` and `streamMatching` must agree.
- **`findByIdScoped` tests:**
  - With no scope and with `ownerScope(userId)`, it returns a hydrated document. Both have `_id` and a `toJSON` function.
  - It returns nothing (the test expects the result to be `toBeUndefined()`) when the scope doesn't cover the order (a stranger's scope).

## Relationships
- **`../../repository`:** the subject under test (`orderRepository`: `create`, `aggregate`, `search`, `countMatching`, `streamMatching`, `findByIdScoped`, `ownerScope`).
- **`@tests/setup-test-db` (`tests/support/setup-test-db.ts`):** `setupTestDb()` is called at module level to provide the database.
- **`orders/tests/factories`:** `createOrder`, `makeOrder`, `toOrderItem` build the orders.
- **`users/tests/factories`:** `createUser` builds users.
- **`products/tests/factories`:** `createProduct` builds products.
- **`@domain-primitives/money`:** `toMinorUnits` converts the summed Decimal128 price.
- **`@infrastructure/persistence/search`:** `DEFAULT_SORT` is the sort stage in the pagination test.
- **`@types`:** the `OrderSort` type for the helper signatures.

## Notes
- Users have unique emails, so tests that create two users pass distinct emails.
- The `$sort` before `$skip` uses `DEFAULT_SORT` because a page is only well-defined when the sort is total, i.e. it includes a tiebreaker.
- The pagination test inserts orders with `orderRepository.create(makeOrder(...))` rather than `createOrder`.

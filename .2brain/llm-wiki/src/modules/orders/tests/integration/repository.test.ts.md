---
source: src/modules/orders/tests/integration/repository.test.ts
source_sha256: 0997eb0856a1fd15852fdd2a038958c59634af83e75e818ae740319cb44da429
context_sha256: 4bbb319eef7e874832b708f68d3be2433e116e0e34e716c925d01148ffa8ce1e
generated_at: 2026-12-14T13:33:05.485336+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/repository.test.ts

## Purpose
Integration tests for `orderRepository`, run against a real test database. They cover order creation through the fixture builder, the raw `.aggregate()` passthrough that `orderService.search` is built on, text-filter matching under different sorts, and `findByIdScoped`. The aggregate tests pin that the repository does not reshape Mongo's pipeline stages. The `findByIdScoped` tests pin that it always returns the same hydrated shape.

## Key elements
- **`setupTestDb()`**: called at module level to set up the database lifecycle for the tests.
- **`storeOrder`**: helper that stores one order with `orderNumber: 'n-a'`. The filter tests then query with the wrong-case `N-A`.
- **`searched(sort)`**: helper that calls `orderRepository.search({ orderNumber: 'N-A', sort }, {})` and returns `[items.length, meta.totalItems]`.
- **`exported(sort)`**: helper that returns `[countMatching, rows yielded by streamMatching]` for the same filter.
- **`create` tests**:
  - Check that the returned value is a Mongoose document with `_id`, `email` and `userId`.
  - Check line quantity.
  - Check that the embedded product snapshot (title, price) is stored rather than referenced.
  - Check that multi-product orders work.
- **`aggregate` tests**:
  - A match-all `[{ $match: {} }]` pipeline returns every order. The test notes that an empty pipeline throws a `MongooseError`.
  - `$match` filters by `userId`.
  - `$count` returns the document count.
  - `$addFields` computes `totalQuantity` and `totalPrice`. `totalPrice` stays Decimal128 until `toMinorUnits(..., 'EUR')` reads it, which gives `4000`.
  - `$sort` with `DEFAULT_SORT`, then `$skip` and `$limit`, paginates correctly.
- **"a whole-match text filter under a sort"**:
  - An `email` sort makes the `orderNumber` filter case-blind. This holds for both the `search` page and total, and for the export's count and stream.
  - A `status` sort or a `-createdAt` sort makes the filter exact, so `N-A` finds nothing.
- **`findByIdScoped` tests**:
  - The admin (unscoped) read and the `ownerScope`-scoped read both return a hydrated document. It has `_id` and a `toJSON` function.
  - An order outside the scope returns no document (the test expects the result to be `toBeUndefined()`).

## Relationships
- `src/modules/orders/repository.ts`: the subject under test. The tests use `create`, `aggregate`, `search`, `streamMatching`, `countMatching`, `findByIdScoped` and `ownerScope`.
- `src/modules/orders/tests/factories.ts`: supplies `createOrder`, `makeOrder` and `toOrderItem`.
- `src/modules/users/tests/factories.ts`: supplies `createUser`.
- `src/modules/products/tests/factories.ts`: supplies `createProduct`.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`.
- `src/domain-primitives/money.ts`: supplies `toMinorUnits`, used to read the summed Decimal128 price.
- `src/infrastructure/persistence/search.ts`: supplies `DEFAULT_SORT`, used as the total-order sort in the pagination test.

## Notes
- The aggregate pipeline needs at least one stage, because an empty pipeline throws.
- `users.email` is unique, so the scoped-refusal test creates users with distinct emails instead of using the factory default.
- The `findByIdScoped` block exists because TypeScript and response-body assertions can't catch a regression to two different shapes. Both shapes serialize the same `id`.

---
source: src/modules/orders/tests/integration/order-number-filter.test.ts
source_sha256: 6041ca92151ae5f309fc74a450095842ef47cf44e3db9b363c80bf01f750bcca
context_sha256: 45021a9d920c3e757e3226f23475980e271762a230e7ca3697fc4529c449415f
generated_at: 2026-12-14T13:31:07.418254+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/order-number-filter.test.ts

## Purpose
Integration tests, run against a real Mongo instance, for the `orderNumber` filter of the order service. The filter is used by list, search and CSV export. The tests cover tolerant matching of how a customer types the number, an empty page for values that can't be order numbers, scoping to the caller's read access, and the unique index on order numbers.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `orderNumbered(orderNumber, email)`: helper. It creates a user (username derived from the email by stripping non-word characters) and a product. It then creates an order with the pinned `orderNumber` and returns `{ user, id }`.
- `found(orderNumber)`: helper. It calls `orderService.search({ orderNumber }, UNSCOPED)` and returns the matching item ids.
- `describe('the orderNumber filter')`:
  - **Typed variants:** `'1999-000041'`, `'#1999-000041'`, `' 1999-41 '` and `'#1999-41'` all find the one target order.
  - **Invalid values:** `'nonsense'`, `'41'`, `'1999-'` and `'#'` return an empty page rather than an error.
  - **Well-formed but unheld number:** `'1999-99'` returns an empty result.
  - **Scoping:** a customer scope from `orderService.callerScope(asCustomer(...))` finds their own order by number. It cannot find another buyer's order.
  - **CSV export:** `orderService.openOrderExport({ orderNumber: '#1999-42' }, asAdmin(), callerContextAs('admin', 'admin-1'))` produces a file that contains only `1999-000042`, not `1999-000041`.
- `describe('the unique index')`: after `orderModel.init()`, creating a second order with an already-issued number rejects with Mongo duplicate-key code `11_000`.

## Relationships
- `orderService` (`../../services`): `search`, `callerScope` and `openOrderExport` are the code under test.
- `orderModel` (`../../model`): `init()` is called to build indexes before the uniqueness assertion.
- `UNSCOPED` (`@infrastructure/persistence/create-repository`): used for staff-style, unrestricted searches.
- `@modules/orders/tests/factories`, `@modules/products/tests/factories` and `@modules/users/tests/factories`: `createOrder`, `toOrderItem`, `createProduct` and `createUser` supply the fixture data.
- `@tests/callers`: `asAdmin`, `asCustomer` and `callerContextAs` build the caller identities.
- `@tests/setup-test-db`: provides `setupTestDb`.

## Notes
- The uniqueness test calls `orderModel.init()` explicitly, which suggests the unique index isn't guaranteed to exist until then.
- Short forms such as `1999-41` and `#1999-41` match the stored zero-padded `1999-000041`. A bare `41` or a trailing-dash `1999-` matches nothing.
- The export test throws `'export refused'` if the result contains a `success` key, so it treats that as a refusal rather than a stream.
